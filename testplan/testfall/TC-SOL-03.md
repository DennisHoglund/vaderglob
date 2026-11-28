[← Testplan](../index.md)

# TC-SOL-03 · Knappen för dag och natt

| | |
|---|---|
| **Område** | Dag och natt |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/sol.spec.js`](../../tests/sol.spec.js#L47) – *knappen slår av och på dag och natt och valet sparas* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Tryck på månknappen uppe till höger | Globen visar starka färger utan skugga, knappen är inte ifylld |
| 2 | Stäng och öppna appen | Valet finns kvar |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
