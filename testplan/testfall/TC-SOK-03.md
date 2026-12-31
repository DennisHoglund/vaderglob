[← Testplan](../index.md)

# TC-SOK-03 · Sök utan nät

| | |
|---|---|
| **Område** | Sök plats |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/sok.spec.js`](../../tests/sok.spec.js#L42) – *utan nät går det att söka bland globens städer* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Slå på flygplansläge och sök på malmo | Malmö hittas utan ö, och det står att bara globens städer söks |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
