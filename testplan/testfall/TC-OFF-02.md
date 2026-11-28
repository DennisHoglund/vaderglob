[← Testplan](../index.md)

# TC-OFF-02 · Utan nät visas senaste vädret

| | |
|---|---|
| **Område** | Offline |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L115) – *utan nät visas senaste vädret med en varning* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Öppna appen med nät | Senaste vädret visas kvar |
| 2 | Slå på flygplansläge | Texten längst ner säger ”Offline – visar väder från HH:MM” |
| 3 | Tryck på uppdatera |  |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
