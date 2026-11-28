[← Testplan](../index.md)

# TC-GLB-01 · Världens väder hämtas och kallast/varmast visas

| | |
|---|---|
| **Område** | Globen |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L4) – *hämtar världens väder och visar kallast och varmast* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Öppna appen med nät | Globen visas och färgas efter temperatur |
| 2 | Titta på rutorna under globen | Kallast och Varmast just nu visar temperatur och stad |
| 3 | Titta längst ner | Texten säger ”Uppdaterad HH:MM · data: Open-Meteo” |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
