import json
import os
import urllib.parse
import urllib.request
from decimal import Decimal

from functions.db import table
from functions.towns import town_from_address

OCM_URL = "https://api.openchargemap.io/v3/poi"


def fetch_chargers():
    params = urllib.parse.urlencode({
        "countrycode": "RS",
        "maxresults": 10000,
        "compact": "true",
        "verbose": "false"
    })

    request = urllib.request.Request(
        f"{OCM_URL}?{params}",
        headers={
            "X-API-Key": os.environ["OCM_API_KEY"],
            "User-Agent": "ev-chargers-matf/1.0"
        }
    )

    with urllib.request.urlopen(request, timeout=20) as response:
        return json.load(response)


def to_item(charger):
    address = charger.get("AddressInfo") or {}

    item = {
        "chargerId": str(charger["ID"]),
        "townRaw": address.get("Town"),
        "title": address.get("Title"),
        "addressLine1": address.get("AddressLine1"),
        "postcode": address.get("Postcode"),
        "numberOfPoints": charger.get("NumberOfPoints"),
        "isRecentlyVerified": charger.get("IsRecentlyVerified")
    }

    town = town_from_address(address)

    if town:
        item["town"] = town

    latitude = address.get("Latitude")
    longitude = address.get("Longitude")

    if latitude is not None:
        item["latitude"] = Decimal(str(latitude))
    if longitude is not None:
        item["longitude"] = Decimal(str(longitude))

    return item


def handler(event, context):
    chargers = fetch_chargers()

    with table.batch_writer(overwrite_by_pkeys=["chargerId"]) as batch:
        for charger in chargers:
            batch.put_item(Item=to_item(charger))

    return {"synced": len(chargers)}
