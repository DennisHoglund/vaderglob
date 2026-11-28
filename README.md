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
| `data.js` | Hämtar temperatur från Open-Meteo och sparar senaste datan |
| `farg.js` | Färgskala och kartbild till globen |
| `glob.js` | 3D-globen (globe.gl) |
| `app.js` | Startar appen, tema, uppdatering |
| `sw.js`, `manifest.webmanifest`, `icons/` | PWA |
| `tests/`, `testplan/` | Playwright-tester och testplan |

## Tester
```
npm ci
npx playwright install webkit chromium
npm test
```
