[← Testplan](../index.md)

# TC-LAG-07 · Kort utan ort går inte att trycka på

| | |
|---|---|
| **Område** | Lager |
| **Prioritet** | Låg |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/lager.spec.js`](../../tests/lager.spec.js#L112) – *kortet med antal städer går inte att trycka på* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Titta på korten under Temperatur | Båda har en pil till höger |
| 2 | Tryck på fliken Nederbörd | Kortet med antal städer saknar pil och går inte att trycka på |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
