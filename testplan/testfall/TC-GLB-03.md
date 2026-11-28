[← Testplan](../index.md)

# TC-GLB-03 · Färgskalan blått–gult–rött

| | |
|---|---|
| **Område** | Globen |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L30) – *färgskalan går från blått i kyla till rött i värme* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Titta på färgskalan under flikarna | Skalan går från lila/blått (−40°) via gult till rött (+40°) |
| 2 | Jämför Norden och Australien på globen | Kalla områden är blå, varma röda |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
