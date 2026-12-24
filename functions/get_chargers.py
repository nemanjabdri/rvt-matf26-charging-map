from boto3.dynamodb.conditions import Key

from functions.db import table
from functions.responses import json_response
from functions.towns import normalize_town


def handler(event, context):
    params = event.get("queryStringParameters") or {}
    town = normalize_town(params.get("town"))

    if not town:
        return json_response(400, {
            "error": "Unesite naziv grada."
        })

    response = table.query(
        IndexName="TownIndex",
        KeyConditionExpression=Key("town").eq(town)
    )

    chargers = response.get("Items", [])

    while response.get("LastEvaluatedKey"):
        response = table.query(
            IndexName="TownIndex",
            KeyConditionExpression=Key("town").eq(town),
            ExclusiveStartKey=response["LastEvaluatedKey"]
        )

        chargers.extend(response.get("Items", []))

    return json_response(200, {
        "town": town,
        "count": len(chargers),
        "chargers": chargers
    })