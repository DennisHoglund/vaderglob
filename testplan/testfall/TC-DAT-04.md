[← Testplan](../index.md)

# TC-DAT-04 · För gammal väderfil ger direkthämtning

| | |
|---|---|
| **Område** | Väderfilen |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L177) – *är väderfilen för gammal frågar appen Open-Meteo direkt* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | (Testas automatiskt – filen är 12 timmar gammal i mocken) | Appen frågar Open-Meteo direkt och visar aktuellt väder |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
