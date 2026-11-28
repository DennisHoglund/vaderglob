[← Testplan](../index.md)

# TC-LAG-05 · Färgskalorna för vind och nederbörd

| | |
|---|---|
| **Område** | Lager |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/lager.spec.js`](../../tests/lager.spec.js#L61) – *färgskalorna skiljer lugnt från storm och uppehåll från skyfall* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Jämför ett stormigt och ett lugnt område, och regn mot uppehåll | Storm är röd, lugnt mörkt; uppehåll grått, duggregn syns tydligt ljusblått |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
