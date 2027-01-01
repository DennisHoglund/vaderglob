[← Testplan](../index.md)

# TC-LAG-06 · Bläddra mellan orter med samma värde

| | |
|---|---|
| **Område** | Lager |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/lager.spec.js`](../../tests/lager.spec.js#L93) – *orter med samma värde går att bläddra mellan* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Välj ett lager där flera orter delar på värdet (ofta Vind → Lugnast) | Kortet visar en ort och ”+N till” |
| 2 | Tryck på kortet | Globen flyger till orten och arket visar ”1 av N” |
| 3 | Tryck på högerpilen i arket | Globen flyger till nästa ort med samma värde |
| 4 | Tryck på en annan plats på globen | Pilarna försvinner |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
