[← Testplan](../index.md)

# TC-DAT-02 · Globen följer med när en ny timme börjar

| | |
|---|---|
| **Område** | Väderfilen |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L146) – *globen följer med när en ny timme börjar, utan ny hämtning* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Ha appen öppen över ett heltimmesskifte (eller öppna den igen efter en timme) | Texten längst ner byter till nästa timme och temperaturerna ändras, utan att något laddas |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
