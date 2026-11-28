[← Testplan](../index.md)

# TC-TEM-01 · Temaknappen växlar och sparas

| | |
|---|---|
| **Område** | Tema |
| **Prioritet** | Låg |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/tema.spec.js`](../../tests/tema.spec.js#L4) – *temaknappen växlar auto → ljust → mörkt och sparas* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Tryck på temaknappen (halv cirkel) flera gånger | Läget växlar auto → ljust → mörkt |
| 2 | Stäng och öppna appen | Valt läge finns kvar efter omstart |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
