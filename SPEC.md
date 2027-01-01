# Väderglob – specifikation

## 1. Syfte
En jordglob på iPhone som visar världens **aktuella temperatur** med färger: kallt är blått, milt gult och varmt rött.
Man ska snabbt se att Norden är blå samtidigt som Australien är röd, och kunna snurra globen med fingret.

## 2. Stack
- Ren HTML/CSS/JS utan byggsteg, moduler som IIFE på `window`.
- [globe.gl](https://globe.gl) 2.46.2 (three.js/WebGL) och topojson-client 3.1.0 från jsdelivr, landkonturer från world-atlas 2.0.2.
- Väderdata från [Open-Meteo](https://open-meteo.com) (gratis, ingen nyckel), hämtad av GitHub Actions till `vader.json` på grenen `data`.
- PWA på GitHub Pages via Actions. Ingen backend, ingen inloggning.

## 3. Design
- Färgprofil **Rymd**: mörk rymdbakgrund (`#05070d`), ljust läge för dagsljus. Typsnitt Space Grotesk + JetBrains Mono för siffror.
- Temaknapp Auto/Ljust/Mörkt. Alla färger via CSS-variabler i `styles.css`.
- Ikon: glob med färgskala blått → gult → rött på mörk bakgrund.
- Temperaturskala (`farg.js`): −40° lila, −30° blå, −10° ljusblå, 0° isblå, +10° gul, +25° orange, +40° röd, +48° mörkröd.

## 4. Funktioner
### 4.1 Globen (steg 1 – klar)
- 3D-glob som snurrar långsamt av sig själv och slutar när man rör den. Dra för att snurra, nyp för att zooma.
- Nypning zoomar rakt in (`zoomToCursor` av) mellan 0,08 och 5 globradiers höjd. Ett finger som ligger kvar efter en nypning vrider inte globen, och en pågående flygning avbryts när man tar i globen.
- Etiketterna har `pointer-events: none`: annars missar globen fingrar som hamnar på dem och vrids i stället för att zooma. `glob.js` avgör själv om ett tryck träffade en etikett.
- När man väljer en ort flyger globen till höjden 0,6 (eller behåller zoomen om man redan är närmare).
- Vädret kommer från väderfilen (se 4.2): rutnät var 10:e grad (18 × 36 = 648 punkter) plus 142 städer.
- Reserv om filen saknas eller är för gammal: appen frågar Open-Meteo direkt med rutnät var 20:e grad (9 × 18 = 162 punkter) + 142 städer = 304 platser, i anrop om 100 koordinater.
- Open-Meteos gratisnivå räknar **varje plats som ett anrop**: högst 600 per minut, 5 000 per timme och 10 000 per dag (per IP). Därför bara en hämtning åt gången och uppdatera-knappen hämtar bara om datan är äldre än en minut.
- Svarar servern 429 sparas en spärr (`vaderglob-sparr`) efter vilken gräns som nåddes: minut → 65 s, timme → 1 h, dygn → 6 h. Under spärren frågar appen inte servern, utan visar senaste datan och ”Nytt försök kl HH:MM”.
- Ny version av appen (service worker) laddar inte om sidan mitt i en hämtning och inte vid första installationen – annars blir det två hämtningar direkt efter varandra.
- Rutnätet interpoleras bilinjärt till en kartbild (1024 × 512) som läggs på globen.
- 142 städer över hela världen (`config.js`, ordningen är prioritet; svenska och nordiska städer först).
- Alla städer blir etiketter, men `GlobVy` visar bara de som ligger på globens framsida och inte krockar med en etikett som redan visas (högst 40). Stockholm och ytterligheterna för valt lager går först. Zoomar man in får fler plats. Uppdateras när globen rör sig (högst var 120:e ms).
- Tryck på en etikett öppnar arket för staden.
- Kort med kallast och varmast just nu. Tryck på ett kort så flyger globen dit och arket öppnas. En pil visar att kortet går att trycka på.
- Delar flera orter på värdet (avrundat, som på kortet) visas en ort och ”+N till”. Exakt värde avgör ordningen, sedan ordningen i `config.js`. I arket bläddrar man mellan orterna med pilar (”Varmast just nu · 1 av 4”), ett anrop med en plats per tryck. Gäller alla lager.
- Statusrad med tid för senaste hämtning.
- Saknas WebGL visas ett meddelande och siffrorna fungerar ändå.

### 4.2 Väderfilen från GitHub (steg 2 – klar)
- `.github/workflows/vader.yml` kör `scripts/hamta-vader.js` varje timme (`17 * * * *`, eftersom GitHub hoppar över många körningar) men hämtar bara om filen är äldre än 170 minuter (`--vid-behov`). Det kör också manuellt och vid ändring av skriptet eller `config.js`.
- Skriptet hämtar 648 rutnätspunkter + 142 städer = 790 platser, **timvis från förra timmen och 48 timmar framåt**, så att flikarna fungerar även om hämtningen krånglar ett helt dygn: temperatur, vind (m/s), vindriktning, vindbyar och nederbörd.
  Det pausar så att högst 500 platser frågas per minut (även vid omförsök). Vid nätverksfel och 5xx försöker det upp till 3 gånger (15 s, 30 s), vid 429 för minut/timme väntar det en minut och försöker igen. Vid 429 för dygnsgränsen ger det upp direkt – GitHubs runners delar IP-adresser, så kvoten kan vara förbrukad av andra. Körningen blir röd först när filen är äldre än 24 timmar. Högst 8,5 hämtningar × 790 ≈ 6 700 anrop per dygn (gräns 10 000).
- Filen pushas med `--force` till grenen `data` (bara senaste filen, ingen historik) och läses från `https://raw.githubusercontent.com/DennisHoglund/vaderglob/data/vader.json`.
- Appen väljer själv timmen som gäller nu, så globen byter timme utan nya hämtningar. Filen hämtas igen om den är äldre än 15 minuter (gratis, ingen gräns).
- Filen räknas som för gammal om den inte har någon timme inom den senaste timmen. Då används reserven.
- Format (`v: 2`, appen läser även `v: 1` som saknar `byar`): `skapad`, `steg`, `timmar` (ms), `lats`, `lons`, `grid.{temp,vind,vindr,byar,regn}[timme][lat*nLon+lon]`, `stader[{namn,lat,lon,temp[],vind[],vindr[],byar[],regn[]}]`.

### 4.3 Tryck på plats (steg 3 – klar)
- Tryck var som helst på globen (land eller hav), eller på kallast/varmast-korten → vit nål med pulserande ring på platsen och ett ark glider upp (`plats.js`, `GlobPlats`).
- Rubrik: närmaste stad om den ligger inom 150 km, annars koordinaterna (N/S, Ö/V) och ”Närmast: stad (km)”.
- Arket visar temperatur, väderbeskrivning (WMO-kod på svenska), känns som, lokal tid, vind (medelvind, byar och riktning), nederbörd senaste timmen, luftfuktighet och 6 kommande timmar i platsens lokala tid med färgstapel.
- Först visas värden ur väderfilen direkt (interpolerade, fungerar offline). Sedan hämtas detaljer för just platsen från Open-Meteo: **ett anrop med en plats per tryck** (`timezone=auto`).
- Under spärr (429) frågas inte servern. Utan nät eller under spärr står det ”Från väderfilen – …”.
- Globen har ett eget staplingslager (`z-index: 0; isolation: isolate`) så att etiketterna aldrig syns igenom arket.
- Testbart utan WebGL: `GlobPlats.oppna(lat, lon)`. `body[data-plats-klar]` sätts när hämtningen är klar.

### 4.4 Vind och nederbörd (steg 4 – klar)
- Flikarna Temperatur / Vind / Nederbörd byter vad globen färgas efter. Valt lager sparas (`vaderglob-lager`).
- Datan kommer ur väderfilen (`grid.byar`, `grid.regn`) – inga extra anrop. Direkthämtad reserv har bara temperatur: då är Vind och Nederbörd grå, och ett tryck förklarar varför. Appen provar filen igen var 5:e minut, före sparad reservdata.
- Färgskalor i `farg.js` (`SKALOR`):
  - Vind (byar i m/s, eftersom stormvarningar gäller byar): 0 mörkt blågrått, 4 blått, 8 turkos, 14 gult, 20 orange, 25 rött (stormbyar), 35 lila.
  - Nederbörd (mm senaste timmen): 0 neutralt grått, 0,1 ljusblått, 0,5 blått, 2 mörkblått, 5 lila, 10 rosa. Skalan under globen visas med jämnt fördelade stopp.
- Skalan under globen byggs från färgskalan (`GlobFarg.legend`).
- Rutorna: Vind → Lugnast just nu (medelvind, byarna under) och Blåsigast just nu (byar, medelvinden under). Nederbörd → antal städer med nederbörd (≥ 0,1 mm) och Mest nederbörd. Tryck öppnar arket för platsen. Rutan med antal städer går inte att trycka på.
- Etiketter på globen: Stockholm + ytterligheterna för valt lager.

### 4.5 Dag och natt (klar)
- `sol.js` (`GlobSol`) räknar ut var solen står rakt ovanför (subsolär punkt) från klockan – ingen nätåtkomst, fel < 0,5°.
- Kartbilden mörkas på nattsidan till 38 % ljus med en lätt blå ton. Skymningszonen är mjuk: solen 0–8° under horisonten.
- Uppdateras när globen ritas om (minst var 5:e minut), så gränsen flyttar sig med tiden.
- Månknappen uppe till höger slår av och på. Valet sparas (`vaderglob-dagnatt`), på som standard.

### 4.6 Sök plats (klar)
- Förstoringsglaset uppe till höger öppnar en sökruta (`sok.js`, `GlobSok`). Tryck på en träff så flyger globen dit och arket öppnas med ortens eget namn.
- Globens städer söks direkt i telefonen (utan hänsyn till accenter) och fungerar utan nät.
- Från två tecken frågas även Open-Meteos platssökning (`geocoding-api.open-meteo.com`, `language=sv`, högst 8 träffar), 350 ms efter senaste tangenttrycket. Under spärr frågas den inte.
- Träffarna visar område och land, så att orter med samma namn går att skilja åt. Samma ort från båda källorna visas en gång.
- Sök-knappen på tangentbordet väljer första träffen. De 5 senaste valda orterna sparas (`vaderglob-sok`) och visas när fältet är tomt.
- Rubriken krymper på smala telefoner så att de fyra knapparna får plats.

### 4.7 Tidsreglage (klar)
- Reglaget mellan globen och flikarna visar vädret timme för timme så långt väderfilen räcker (upp till 48 timmar). Inga extra anrop, och det fungerar utan nät.
- Glob, kort, etiketter, dag/natt och färger följer vald tid. Rubriken blir ”Prognos” och korten visar tiden (”Varmast lör 14:00”), i telefonens tidszon.
- Spelaknappen stegar en timme i taget (350 ms) och stannar vid slutet. Tidsknappen till höger går tillbaka till nu.
- Medan tiden ändras ritas kartbilden i 256 px, och i 1024 px en halv sekund efter sista ändringen. Etiketterna uppdateras på plats i stället för att skapas om.
- Arket hämtar timvärden för vald timme: fortfarande ett anrop med en plats per tryck.
- Reglaget göms när väderfilen saknas. Har vald tid passerat hoppar appen till nu.

## 5. Lagring och offline
- Väderfilen sparas i `localStorage` (`vaderglob-fil`), direkthämtad reservdata i `vaderglob-data` (färsk i 60 minuter).
- Appen tittar efter ny timme/ny fil var 5:e minut och när den visas igen.
- Utan nät visas senaste datan med texten ”Offline – visar väder från HH:MM”.
- Service worker: appfiler nätet först, CDN och typsnitt cache först, Open-Meteo direkt till nätet.
- Globen pausas när appen inte syns (batteri). Pixelförhållandet begränsas till 2.

## 6. Tester
- Playwright på iPhone 14 (WebKit) och Pixel 7 (Chromium), sv-SE, Europe/Stockholm. All extern trafik mockas i `tests/mock.js`.
- Fejkvädret ger kallast i Kiruna (−26°) och varmast i Alice Springs (+36°). Mocken svarar 429 över 600 platser per minut, precis som Open-Meteo.
- Mocken skapar en fejkad `vader.json` där varje timme är 1° varmare, så att timbytet kan testas.
- Hämtskriptet testas utan nät med fejkad `fetch` och `vanta` (TC-DAT-05).
- I testerna sätts `window.VADERGLOB_TEST.pausaGlob` så att globen är pausad: WebGL ritas i mjukvara i CI och tar annars hela processorn. Testerna som nyper och trycker på globen använder dessutom `latt3D` (låg upplösning, ingen egen snurr). `bild()` låter globen rita en stund före skärmdumpen.
- Testplan i `testplan/`, rapport på https://dennishoglund.github.io/vaderglob/rapport/

## 7. Beslut
- Open-Meteo i stället för färdiga väderrutor (t.ex. OpenWeatherMap), eftersom det inte kräver nyckel.
- Reserven: 20° rutnät (i dag 304 platser per hämtning med 142 städer). 10° (683 platser med 35 städer) gick över gränsen 600 per minut. 15° (323) räckte inte heller när sidan laddades om av en ny service worker mitt i hämtningen.
- Mocken i testerna har samma gräns som Open-Meteo (600 platser per minut) så att det inte händer igen.

- Väderfilen via GitHub Actions (steg 2): telefonen frågar aldrig Open-Meteo i normalfallet, så gränsen per IP (som delas på mobilnätet) spelar ingen roll, och rutnätet kan vara tätare.

## 8. Kvar att göra
- Idéer: vindpilar, tätare rutnät när man zoomar in.
