[← Testplan](../index.md)

# TC-OFF-03 · Första start utan nät ger felmeddelande

| | |
|---|---|
| **Område** | Offline |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L128) – *första start utan nät ger ett tydligt felmeddelande* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Rensa webbplatsdata i Safari | Texten säger att vädret inte kunde hämtas och att man kan trycka på uppdatera |
| 2 | Slå på flygplansläge och öppna appen |  |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
