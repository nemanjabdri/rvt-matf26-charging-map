@echo off
setlocal

cd /d "%~dp0.."

if not exist .env (
    echo Nedostaje .env fajl sa OCM API kljucem.
    exit /b 1
)

docker compose up -d --wait || exit /b 1

call bin\npm.cmd ci || exit /b 1
call bin\npm.cmd run deploy || exit /b 1
call bin\npm.cmd run invoke -- syncChargers || exit /b 1
call bin\npm.cmd run upload || exit /b 1