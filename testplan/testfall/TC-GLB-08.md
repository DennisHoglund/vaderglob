[← Testplan](../index.md)

# TC-GLB-08 · För många anrop ger tydligt meddelande

| | |
|---|---|
| **Område** | Globen |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L66) – *för många anrop till väderservern ger ett tydligt meddelande* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Tryck på uppdatera många gånger med en minuts mellanrum, eller öppna appen på flera enheter samtidigt | Om väderservern säger nej står det att den tar emot för många anrop och vilken tid man kan försöka igen |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
