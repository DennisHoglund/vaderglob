[← Testplan](../index.md)

# TC-SOK-01 · Sök upp en ort som inte finns på globen

| | |
|---|---|
| **Område** | Sök plats |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/sok.spec.js`](../../tests/sok.spec.js#L9) – *sökning hittar orter som inte finns på globen* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Tryck på förstoringsglaset uppe till höger | Sökfältet öppnas och tangentbordet visas |
| 2 | Skriv Uppsala och tryck på träffen | Globen flyger till Uppsala och arket heter Uppsala, inte Stockholm |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
