[← Testplan](../index.md)

# TC-DAT-07 · Hämtskriptet tål nätverksfel och dygnsgränsen

| | |
|---|---|
| **Område** | Väderfilen |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L228) – *hämtskriptet försöker igen vid nätverksfel och ger upp direkt vid dygnsgränsen* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Låt två anrop i rad misslyckas med nätverksfel | Skriptet försöker igen och skriver hela vader.json |
| 2 | Låt alla anrop misslyckas med nätverksfel | Felet säger "Nätverksfel mot Open-Meteo efter 3 försök" med orsak |
| 3 | Svara 429 "Daily API request limit exceeded" | Skriptet ger upp efter ett anrop, utan väntetider |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
