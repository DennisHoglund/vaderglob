[← Testplan](../index.md)

# TC-DAT-05 · Hämtskriptet håller sig under minutgränsen

| | |
|---|---|
| **Område** | Väderfilen |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L187) – *hämtskriptet håller sig under Open-Meteos minutgräns och skriver rätt format* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | (Testas automatiskt – skriptet körs mot en fejkad Open-Meteo) | Högst 500 platser per minut, rätt format på vader.json |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
