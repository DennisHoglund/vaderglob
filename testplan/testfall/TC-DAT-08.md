[← Testplan](../index.md)

# TC-DAT-08 · Väderfilen räcker två dygn och hämtas bara vid behov

| | |
|---|---|
| **Område** | Väderfilen |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L337) – *hämtskriptet hämtar två dygn framåt och bara när filen har blivit gammal* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Titta på körningarna av Väderdata på GitHub | Filen hämtas ungefär var tredje timme, övriga körningar säger att ingen hämtning behövs |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
