# Väderglob – specifikation

## 1. Syfte
En jordglob på iPhone som visar världens **aktuella temperatur** med färger: kallt är blått, milt gult och varmt rött.
Man ska snabbt se att Norden är blå samtidigt som Australien är röd, och kunna snurra globen med fingret.

## 2. Stack
- Ren HTML/CSS/JS utan byggsteg, moduler som IIFE på `window`.
- [globe.gl](https://globe.gl) 2.46.2 (three.js/WebGL) och topojson-client 3.1.0 från jsdelivr, landkonturer från world-atlas 2.0.2.
- Väderdata från [Open-Meteo](https://open-meteo.com) (gratis, ingen nyckel).
- PWA på GitHub Pages via Actions. Ingen backend, ingen inloggning.

## 3. Design
- Färgprofil **Rymd**: mörk rymdbakgrund (`#05070d`), ljust läge för dagsljus. Typsnitt Space Grotesk + JetBrains Mono för siffror.
- Temaknapp Auto/Ljust/Mörkt. Alla färger via CSS-variabler i `styles.css`.
- Ikon: glob med färgskala blått → gult → rött på mörk bakgrund.
- Färgskala (`farg.js`): −40° lila, −30° blå, −10° ljusblå, 0° isblå, +10° gul, +25° orange, +40° röd, +48° mörkröd.

## 4. Funktioner
### 4.1 Globen (steg 1 – klar)
- 3D-glob som snurrar långsamt av sig själv och slutar när man rör den. Dra för att snurra, nyp för att zooma.
- Temperaturen hämtas för ett rutnät var 20:e grad (9 × 18 = 162 punkter) plus 35 namngivna städer = 197 platser, i anrop om 100 koordinater.
- Open-Meteos gratisnivå räknar **varje plats som ett anrop**: högst 600 per minut, 5 000 per timme och 10 000 per dag. Därför 20° rutnät, bara en hämtning åt gången och uppdatera-knappen hämtar bara om datan är äldre än en minut.
- Svarar servern 429 sparas en spärr (`vaderglob-sparr`) efter vilken gräns som nåddes: minut → 65 s, timme → 1 h, dygn → 6 h. Under spärren frågar appen inte servern, utan visar senaste datan och ”Nytt försök kl HH:MM”.
- Ny version av appen (service worker) laddar inte om sidan mitt i en hämtning och inte vid första installationen – annars blir det två hämtningar direkt efter varandra.
- Rutnätet interpoleras bilinjärt till en kartbild (1024 × 512) som läggs på globen.
- Etiketter för Stockholm samt kallaste och varmaste staden.
- Kort med kallast och varmast just nu. Tryck på ett kort så vrids globen dit.
- Statusrad med tid för senaste hämtning.
- Saknas WebGL visas ett meddelande och siffrorna fungerar ändå.

### 4.2 Tryck på plats (steg 2 – kvar)
Tryck var som helst på globen → ark med temperatur, känns som, vind, nederbörd, luftfuktighet och kommande timmar.

### 4.3 Vind och nederbörd (steg 3 – kvar)
Flikarna Vind och Nederbörd byter vad globen färgas efter. Nu inaktiva.

## 5. Lagring och offline
- Senaste hämtningen sparas i `localStorage` (`vaderglob-data`). Färsk i 60 minuter, annars hämtas nytt.
- Automatisk uppdatering var 60:e minut och när appen visas igen.
- Utan nät visas senaste datan med texten ”Offline – visar väder från HH:MM”.
- Service worker: appfiler nätet först, CDN och typsnitt cache först, Open-Meteo direkt till nätet.
- Globen pausas när appen inte syns (batteri). Pixelförhållandet begränsas till 2.

## 6. Tester
- Playwright på iPhone 14 (WebKit) och Pixel 7 (Chromium), sv-SE, Europe/Stockholm. All extern trafik mockas i `tests/mock.js`.
- Fejkvädret ger kallast i Kiruna (−26°) och varmast i Alice Springs (+36°). Mocken svarar 429 över 600 platser per minut, precis som Open-Meteo.
- I testerna sätts `window.VADERGLOB_TEST.pausaGlob` så att globen är pausad: WebGL ritas i mjukvara i CI och tar annars hela processorn. `bild()` låter globen rita en stund före skärmdumpen.
- Testplan i `testplan/`, rapport på https://dennishoglund.github.io/vaderglob/rapport/

## 7. Beslut
- Open-Meteo i stället för färdiga väderrutor (t.ex. OpenWeatherMap), eftersom det inte kräver nyckel.
- 20° rutnät (197 platser per hämtning). 10° (683 platser) gick över gränsen 600 per minut. 15° (323) räckte inte heller när sidan laddades om av en ny service worker mitt i hämtningen.
- Mocken i testerna har samma gräns som Open-Meteo (600 platser per minut) så att det inte händer igen.

## 8. Kvar att göra
- Steg 2: tryck på plats.
- Steg 3: vind och nederbörd.
- Idéer: dag/natt-skuggning, tätare rutnät när man zoomar in.
