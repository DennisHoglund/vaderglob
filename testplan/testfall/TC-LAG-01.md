[← Testplan](../index.md)

# TC-LAG-01 · Vind-fliken visar lugnast och blåsigast

| | |
|---|---|
| **Område** | Lager |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/lager.spec.js`](../../tests/lager.spec.js#L5) – *vind-fliken färgar globen efter vind och visar lugnast och blåsigast* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Tryck på fliken Vind | Globen färgas efter vind (mörkt lugnt, gult/rött blåsigt), skalan visar m/s, rutorna visar Lugnast (medelvind) och Blåsigast (byar, med medelvinden under) |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
