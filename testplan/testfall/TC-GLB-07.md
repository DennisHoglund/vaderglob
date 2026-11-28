[← Testplan](../index.md)

# TC-GLB-07 · Uppdatera direkt efter hämtning frågar inte servern igen

| | |
|---|---|
| **Område** | Globen |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L56) – *uppdatera direkt efter hämtning frågar inte servern igen* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Öppna appen | Tiden längst ner ändras inte – vädret hämtas högst en gång per minut med knappen |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
