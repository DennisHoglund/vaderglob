[← Testplan](../index.md)

# TC-OFF-01 · Färsk data återanvänds vid omstart

| | |
|---|---|
| **Område** | Offline |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L105) – *färsk data återanvänds vid omstart utan nya anrop* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Öppna appen | Vädret visas direkt utan ny hämtning (samma tid längst ner) |
| 2 | Stäng och öppna den igen inom 30 minuter |  |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
