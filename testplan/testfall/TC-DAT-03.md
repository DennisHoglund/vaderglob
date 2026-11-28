[← Testplan](../index.md)

# TC-DAT-03 · Saknas väderfilen frågas Open-Meteo direkt

| | |
|---|---|
| **Område** | Väderfilen |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L165) – *saknas väderfilen frågar appen Open-Meteo direkt* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | (Testas automatiskt – filen tas bort i mocken) | Appen visar vädret ändå med ”Uppdaterad HH:MM” |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
