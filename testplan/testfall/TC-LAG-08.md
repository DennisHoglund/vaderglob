[← Testplan](../index.md)

# TC-LAG-08 · Väderfil utan vindbyar visar medelvind

| | |
|---|---|
| **Område** | Lager |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/lager.spec.js`](../../tests/lager.spec.js#L140) – *väderfil utan vindbyar visar medelvinden i stället* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | (Testas automatiskt – väderfilen har gamla formatet i mocken) | Vind fungerar och visar medelvind, utan rad om byar |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
