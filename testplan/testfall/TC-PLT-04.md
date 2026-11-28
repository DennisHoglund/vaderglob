[← Testplan](../index.md)

# TC-PLT-04 · Under spärr frågar arket inte väderservern

| | |
|---|---|
| **Område** | Tryck på plats |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/plats.spec.js`](../../tests/plats.spec.js#L58) – *under spärr frågar arket inte väderservern* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | (Testas automatiskt – spärr satt i localStorage) | Inget anrop görs, arket visar värden ur väderfilen |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
