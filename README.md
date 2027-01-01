# Väderglob

Jordglob för iPhone med världens aktuella temperatur: blått där det är kallt, gult där det är milt och rött där det är varmt.

**App:** https://dennishoglund.github.io/vaderglob/
**Testrapport:** https://dennishoglund.github.io/vaderglob/rapport/

## Kom igång
1. Öppna appen i Safari på iPhone.
2. Dela → Lägg till på hemskärmen.

Lokalt: `npx http-server . -p 4173` och öppna http://127.0.0.1:4173/

## Filer
| Fil | Innehåll |
|---|---|
| `index.html`, `styles.css` | Sidan och färgprofilen Rymd (ljust/mörkt) |
| `config.js` | Inställningar och städer |
| `data.js` | Läser väderfilen (reserv: Open-Meteo direkt) och sparar senaste datan |
| `scripts/hamta-vader.js` | Hämtar världens väder till `vader.json` (körs av GitHub ungefär var tredje timme) |
| `sol.js` | Var solen står – dag och natt på globen |
| `farg.js` | Färgskala och kartbild till globen |
| `glob.js` | 3D-globen (globe.gl) |
| `plats.js` | Tryck på plats: arket med vädret där |
| `sok.js` | Sök efter en plats |
| `app.js` | Startar appen, tema, uppdatering |
| `sw.js`, `manifest.webmanifest`, `icons/` | PWA |
| `tests/`, `testplan/` | Playwright-tester och testplan |

## Väderdata
GitHub Actions (**Väderdata**) hämtar vädret ungefär var tredje timme (två dygn framåt) och lägger `vader.json` på grenen `data`.
Kör manuellt: Actions → Väderdata → Run workflow. Lokalt: `node scripts/hamta-vader.js ut/vader.json`.

## Tester
```
npm ci
npx playwright install webkit chromium
npm test
```
