[← Testplan](../index.md)

# TC-GLB-02 · Globen ritas med etiketter

| | |
|---|---|
| **Område** | Globen |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/glob.spec.js`](../../tests/glob.spec.js#L18) – *globen ritas med temperaturfärger eller visar ett tydligt meddelande* |

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Öppna appen | Globen syns med landkonturer och etiketter för många städer som inte krockar – Stockholm och ytterligheterna först |
| 2 | Titta på globen | Om enheten saknar WebGL visas ett tydligt meddelande i stället |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
