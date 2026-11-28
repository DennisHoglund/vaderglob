[← Testplan](../index.md)

# TC-GLB-09 · Efter för många anrop väntar appen innan den frågar igen

| | |
|---|---|
| **Område** | Globen |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L76) – *efter för många anrop frågar appen inte servern igen förrän spärren gått ut* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Om väderservern har sagt nej: tryck på uppdatera och öppna appen igen | Appen frågar inte servern igen utan visar när nästa försök görs (kl HH:MM) |
| 2 | Vänta till den tiden och tryck på uppdatera | Vädret hämtas |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
