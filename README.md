# EV punjači u Srbiji

Web aplikacija koja na interaktivnoj mapi Srbije prikazuje punjače za električna vozila iz javnog servisa
[Open Charge Map](https://openchargemap.org) (OCM). Aplikacija se pokreće lokalno na emulatoru
[MiniStack](https://github.com/ministackorg/ministack), u okruženju sa vežbi (MiniStack, StackDeck i
Serverless Framework v3), pa pravi AWS nalog nije potreban.

![Arhitektura projekta](docs/architecture.png)

## Arhitektura

1. **Sinhronizacija:** EventBridge pravilo `rate(5 minutes)` pokreće Lambda funkciju `syncChargers`, koja preuzima punjače iz Srbije sa OCM API-ja i upisuje ih u DynamoDB tabelu
   `chargers-local` (ključ `chargerId`, ponovni upis zamenjuje postojeći zapis).
2. **API:** API Gateway HTTP API izlaže `GET /chargers`, koji obrađuje Lambda `getChargers`. Za grad koristi
   Query nad GSI-om `TownIndex`, a za celu Srbiju Scan sa paginacijom.
3. **Frontend:** statička stranica iz `web/` se objavljuje u S3 bucket `ev-chargers-web-local`. Adresu API-ja
   dobija iz parametra `?api=` u URL-u stranice.

## Korišćeni AWS servisi

- **Lambda** – `syncChargers` i `getChargers`
- **EventBridge** – zakazano pokretanje sinhronizacije na svakih 5 minuta
- **DynamoDB** – tabela `chargers-local` sa GSI-om `TownIndex`
- **API Gateway (HTTP API)** – ruta `GET /chargers` sa CORS-om
- **S3** – statički sajt `ev-chargers-web-local`
- **IAM, CloudWatch Logs, CloudFormation/STS** – dozvole, logovi i deploy stack-a

## Funkcionalnosti

- Automatsko preuzimanje punjača sa OCM-a svakih 5 minuta (i ručno pokretanje funkcije `syncChargers`).
- Pretraga po gradu otporna na velika/mala slova, višak razmaka, latinicu/ćirilicu i dijakritike
  (`Čačak` = `Чачак` = `cacak`); `Belgrade` se tretira kao `beograd`, a poštanski brojevi `11xxx` kao Beograd.
- Interaktivna mapa (Leaflet + OpenStreetMap) sa markerima i popup-om: naziv, adresa, grad, poštanski broj,
  broj priključaka, status verifikovanosti i ID; nedostajuće vrednosti su `N/A`.
- Prikaz broja pronađenih punjača, poruka o grešci za prazan unos i link ka izvoru podataka.
- **Cela Srbija:** dugme prikazuje sve punjače preko `GET /chargers?all=true`.
- **Bojenje markera:** zeleni za verifikovane, crveni za neverifikovane, sivi za nepoznat status, uz legendu.

## Preduslovi

- Docker Desktop (Windows/macOS) ili Docker Engine sa Compose v2 (Linux), pokrenut.
- Chrome ili Firefox (Safari ne otvara adrese tipa `*.localhost`).
- Besplatan OCM API ključ i internetska veza.

Node.js, npm, Python, AWS CLI i AWS nalog nisu potrebni jer sve radi u kontejnerima.

## Podešavanje OCM ključa

1. Registrujte se na https://openchargemap.org, otvorite *My Profile* → *My Apps* → *Register an application* i
   kopirajte ključ.
2. Napravite `.env` iz šablona i upišite ključ umesto `your-key-here` (Windows: `copy .env.example .env`):

   ```sh
   cp .env.example .env
   ```

   ```dotenv
   OCM_API_KEY=your-key-here
   ```

`.env` je u `.gitignore`, pa ključ nikad ne ide u git ni u kod.

## Pokretanje

**Windows** (iz korena projekta, u `cmd.exe` ili PowerShell-u):

```bat
scripts\start.cmd
```

**macOS / Linux** (iz korena projekta):

```sh
./scripts/start.sh
```

Skripta proverava `.env`, pokreće MiniStack i StackDeck, instalira npm pakete, deployuje stack, pokreće početnu
sinhronizaciju i objavljuje stranicu.

## Pristup aplikaciji i resetovanje

- **Aplikacija:** adresa koju ispiše skripta, oblika
  `http://ev-chargers-web-local.s3-website.localhost:4566/index.html?api=http%3A%2F%2F<API_ID>.execute-api.localhost%3A4566`.
- **StackDeck:** http://localhost:4577 (tabele, Lambde, bucket i logovi).
- MiniStack čuva podatke samo u memoriji. Posle `docker compose down` ili restarta kontejnera ponovo pokrenite
  start skriptu, stack se deployuje iznova, API dobija novi ID i skripta ispiše novu adresu.
