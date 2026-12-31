[← Testplan](../index.md)

# TC-GLB-11 · Nyp för att zooma utan att globen vrids

| | |
|---|---|
| **Område** | Globen |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L128) – *nypning zoomar utan att vrida globen, även med ett finger på en etikett* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Sätt ett finger på en stadsetikett och ett bredvid, och nyp isär | Globen zoomar in rakt fram utan att vobbla eller vridas |
| 2 | Lyft ett finger i taget | Globen står still |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
