[← Testplan](../index.md)

# TC-LAG-04 · Utan väderfilen går bara temperatur att välja

| | |
|---|---|
| **Område** | Lager |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/lager.spec.js`](../../tests/lager.spec.js#L55) – *utan väderfilen går bara temperatur att välja* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | (Testas automatiskt – väderfilen saknas i mocken) | Vind och Nederbörd är grå, och ett tryck förklarar varför |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
