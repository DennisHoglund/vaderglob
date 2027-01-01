# Väderglob – instruktioner för AI-assistenter

Läs `SPEC.md` för hela specifikationen. Det här är reglerna som gäller vid varje ändring.

## Projektet
- Privat PWA för Dennis: jordglob färgad efter världens aktuella temperatur. Används på iPhone.
- Ren HTML/CSS/JS **utan byggsteg**. Inga ramverk, ingen bundler. Bibliotek via CDN med låst version.
- globe.gl, Open-Meteo, GitHub Pages via Actions. Ingen backend.

## Språk och ton
- All UI-text, felmeddelanden, kommentarer, commit-meddelanden och testnamn på **svenska**.
- Kort och praktiskt. Felmeddelanden säger vad som hände och vad man kan göra.

## Får aldrig brytas
- Inga hemligheter i koden. Open-Meteo kräver ingen nyckel.
- Håll nere antalet anrop till Open-Meteo. Varje plats räknas som ett anrop: högst **600 per minut**, 5 000 per timme, 10 000 per dag.
  - Väderfilen (`scripts/hamta-vader.js`, schema varje timme men hämtar bara om filen är äldre än 170 minuter): 790 platser per hämtning, högst 6 700 per dygn, högst 500 per minut.
  - Tryck på plats: en plats per tryck (detaljer). Respektera spärren.
  - Appens reserv (direkt): 304 platser (162 rutnät + 142 städer). Vid 429 sparas en spärr – appen får inte fråga servern igen under spärren.
  - Ändra inte schemat, `STEG`, `GRID_STEG`, `CACHE_MIN` eller antalet städer utan att räkna på det. Fler än ~280 städer gör reserven för stor för minutgränsen.
- Grenen `data` skrivs bara av arbetsflödet Väderdata. Ändra formatet i `vader.json` bara tillsammans med `data.js` och höj `v`.
- Appen ska fungera utan WebGL (siffrorna visas ändå) och utan nät (senaste datan).

## Vid varje ändring
1. Höj `CACHE`-versionen i `sw.js` (`vaderglob-vN`) när appfiler ändras, och lägg nya filer i `SHELL`.
2. Nya JS-filer: lägg till `<script>` i `index.html` och i `SHELL`.
3. Kör testerna: `npx playwright test` (lokalt räcker `--project="Android (Chromium)"` om WebKit saknas).
4. Lägg till eller uppdatera tester i `tests/`. All extern trafik mockas i `tests/mock.js`.
   Använd `bild(page, 'Namn')` för skärmdumpar som ska synas i rapporten.
5. Lägg till eller uppdatera testfall i `testplan/` (fil i `testfall/` + rad i `index.md`) och koppla automatiserade tester med
   `{ annotation: { type: 'testfall', description: 'TC-…' } }`. Kör `npm run testplan`.
6. Uppdatera `SPEC.md` (och `README.md` vid behov) så att den stämmer med koden.
7. Committa med beskrivande svenskt meddelande och pusha till `main`. CI testar och publicerar.

## Design
- Färgprofil **Rymd** med ljust och mörkt läge via CSS-variabler i `styles.css` (`:root`, `prefers-color-scheme`, `[data-theme]`).
  Använd alltid variablerna, aldrig hårdkodade färger (undantag: temperaturskalan i `farg.js` och skalbandet).
- Stora tryckytor (≥ 44 px), `env(safe-area-inset-*)` för iPhone.

## Kod
- Moduler som IIFE på `window` (`GlobConfig`, `GlobFarg`, `GlobData`, `GlobVy`, `GlobPlats`, `GlobSok`, `GlobSol`).
- `scripts/` är Node-skript för GitHub Actions (CommonJS), inte en del av appen.
- `localStorage` alltid i try/catch. Nycklar börjar med `vaderglob-`.
- Escapa all text som hamnar i HTML (`esc()`).

## Tester och rapport
- Playwright på iPhone 14 (WebKit) och Pixel 7 (Chromium).
- Globen är pausad i testerna (`window.VADERGLOB_TEST.pausaGlob`) eftersom WebGL ritas i mjukvara i CI.
- Egen rapport: `tests/rapport-reporter.js` → https://dennishoglund.github.io/vaderglob/rapport/
- Ett rött test i WebKit men grönt i Chromium betyder oftast ett riktigt Safari-problem – fixa appen, inte testet.
