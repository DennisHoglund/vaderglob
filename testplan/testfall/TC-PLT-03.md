[← Testplan](../index.md)

# TC-PLT-03 · Utan nät visas vädret ur väderfilen

| | |
|---|---|
| **Område** | Tryck på plats |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/plats.spec.js`](../../tests/plats.spec.js#L45) – *utan nät visas vädret ur väderfilen* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Slå på flygplansläge | Temperatur, vind och kommande timmar visas ändå, med texten ”Från väderfilen – detaljer kräver nät” |
| 2 | Tryck på en plats på globen |  |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
