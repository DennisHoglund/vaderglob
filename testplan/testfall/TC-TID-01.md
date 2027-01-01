[← Testplan](../index.md)

# TC-TID-01 · Dra i tidsreglaget för att se prognosen

| | |
|---|---|
| **Område** | Tidsreglage |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/tid.spec.js`](../../tests/tid.spec.js#L4) – *reglaget visar prognosen för vald timme och Nu går tillbaka* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Dra reglaget åt höger | Globen, korten och etiketterna visar vald timme, rubriken är Prognos |
| 2 | Tryck på tidsknappen till höger | Allt visar nu igen |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
