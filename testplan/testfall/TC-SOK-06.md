[← Testplan](../index.md)

# TC-SOK-06 · Okänd ort och stäng

| | |
|---|---|
| **Område** | Sök plats |
| **Prioritet** | Låg |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/sok.spec.js`](../../tests/sok.spec.js#L84) – *okänd ort ger ett tydligt meddelande och sökningen går att stänga* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Sök på xyzxyz | ”Ingen ort hittades. Kontrollera stavningen.” |
| 2 | Tryck på Avbryt | Globen visas igen |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
