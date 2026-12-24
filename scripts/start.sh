#!/bin/sh
set -e

cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  echo "Nedostaje .env fajl sa OCM API kljucem."
  exit 1
fi

docker compose up -d --wait

./bin/npm ci
./bin/npm run deploy
./bin/npm run invoke -- syncChargers
./bin/npm run upload