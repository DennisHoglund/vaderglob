[← Testplan](../index.md)

# TC-DAT-01 · Appen läser väderfilen och frågar inte Open-Meteo

| | |
|---|---|
| **Område** | Väderfilen |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L136) – *appen läser väderfilen från GitHub och frågar inte Open-Meteo* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Öppna appen med nät | Det står ”Väder kl HH:00 · data: Open-Meteo” med timmen som gäller nu |
| 2 | Titta längst ner |  |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
