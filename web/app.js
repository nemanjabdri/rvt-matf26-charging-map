// The page doesn't know where the API is: it comes from the address, ?api=http://...
const API_URL = new URLSearchParams(location.search).get("api");
const SERBIA_CENTER = [44.0165, 21.0059];

const status = document.querySelector("#status");

// The map of Serbia, with OpenStreetMap tiles. The markers go into one group, so they are easy to clear.
const map = L.map("map").setView(SERBIA_CENTER, 7);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors",
}).addTo(map);
const markers = L.layerGroup().addTo(map);

const popupFor = (charger) => {
  const popup = document.createElement("div");

  const fields = {
    "Naziv": charger.title,
    "Adresa": charger.addressLine1,
    "Grad": charger.townRaw || charger.town,
    "Postanski broj": charger.postcode,
    "Broj prikljucaka": charger.numberOfPoints,
    "Verifikovan": charger.isRecentlyVerified == null 
      ? "N/A"
      : charger.isRecentlyVerified ? "Da" : "Ne",
    "ID": charger.chargerId
  };

  for (const [label, value] of Object.entries(fields)){
    const row = document.createElement("div");
    row.textContent = `${label}: ${value == null || String(value).trim() === "" ? "N/A" : value}`;
    popup.appendChild(row);
  }

  return popup;
};

const markerColor = (charger) => {
  if (charger.isRecentlyVerified === true) {
    return "#16a34a";
  }

  if (charger.isRecentlyVerified === false) {
    return "#dc2626";
  }

  return "#6b7280";
};

const showChargers = (data) => {
  markers.clearLayers();

  const positions = [];

  for (const charger of data.chargers) {
    const lat = charger.latitude;
    const lon = charger.longitude;

    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      continue;
    }

    L.circleMarker([lat, lon], {
      radius: 8,
      color: "#ffffff",
      weight: 2,
      fillColor: markerColor(charger),
      fillOpacity: 0.8
    }).bindPopup(popupFor(charger)).addTo(markers);

    positions.push([lat, lon]);
  }

  if (positions.length > 0) {
    map.fitBounds(positions, {
      padding: [30, 30],
      maxZoom: 15
    });
  }
  status.textContent = `Prikazano ${positions.length} punjaca`;
};

const loadChargers = async (town, all = false) => {
  if (!API_URL) {
    throw new Error("API adresa nije podesena.");
  }

  status.textContent = "Ucitavanje...";

  const query = all ? "all=true" : `town=${encodeURIComponent(town)}`;

  const response = await fetch(`${API_URL}/chargers?${query}`);

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `HTTP ${response.status}`);
  }

  showChargers(data);
};

document.querySelector("#search").addEventListener("submit", (event) => {
  event.preventDefault();
  loadChargers(document.querySelector("#town").value).catch((error) => {
    status.textContent = `Greška: ${error.message}. Detalji su u konzoli browsera.`;
  });
});

document.querySelector("#show-all").addEventListener("click", () => {
  loadChargers("", true).catch((error) => {
    status.textContent = `Greska: ${error.message}`;
  });
});

if (!API_URL) {
  status.textContent = "Dodaj ?api=<URL iz npm run url> na kraj adrese stranice.";
}