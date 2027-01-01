# Testplan · Väderglob

Testfall för Väderglob som docs-as-code. Varje testfall har steg-för-steg-instruktioner så att det kan köras manuellt på telefonen.
Automatiserade testfall körs dessutom av Playwright vid varje commit och är kopplade via sitt ID.

| | |
|---|---|
| **Testfall** | 56 |
| **Automatiserade** | 50 (körs på iPhone/WebKit och Android/Chromium) |
| **Manuella** | 6 (kräver riktig iPhone) |
| **Senaste testrapport** | [dennishoglund.github.io/vaderglob/rapport/](https://dennishoglund.github.io/vaderglob/rapport/) |
| **Krav** | [SPEC.md](../SPEC.md) |

**Typ:** 🤖 automatiserad · 🖐️ manuell  **Prioritet:** Hög = måste fungera, Medel = viktig, Låg = bekvämlighet

## Globen

| ID | Testfall | Prio | Typ |
|---|---|---|---|
| [TC-GLB-01](testfall/TC-GLB-01.md) | [Världens väder hämtas och kallast/varmast visas](testfall/TC-GLB-01.md) | Hög | 🤖 |
| [TC-GLB-02](testfall/TC-GLB-02.md) | [Globen ritas med etiketter](testfall/TC-GLB-02.md) | Hög | 🤖 |
| [TC-GLB-03](testfall/TC-GLB-03.md) | [Färgskalan blått–gult–rött](testfall/TC-GLB-03.md) | Medel | 🤖 |
| [TC-GLB-04](testfall/TC-GLB-04.md) | [Uppdatera hämtar nytt väder](testfall/TC-GLB-04.md) | Hög | 🤖 |
| [TC-GLB-05](testfall/TC-GLB-05.md) | [Tryck på kort flyger till platsen](testfall/TC-GLB-05.md) | Låg | 🤖 |
| [TC-GLB-06](testfall/TC-GLB-06.md) | [Snurra och zooma globen med fingret](testfall/TC-GLB-06.md) | Hög | 🖐️ |
| [TC-GLB-07](testfall/TC-GLB-07.md) | [Uppdatera direkt efter hämtning frågar inte servern igen](testfall/TC-GLB-07.md) | Medel | 🤖 |
| [TC-GLB-08](testfall/TC-GLB-08.md) | [För många anrop ger tydligt meddelande](testfall/TC-GLB-08.md) | Medel | 🤖 |
| [TC-GLB-09](testfall/TC-GLB-09.md) | [Efter för många anrop väntar appen innan den frågar igen](testfall/TC-GLB-09.md) | Hög | 🤖 |
| [TC-GLB-10](testfall/TC-GLB-10.md) | [Fler städer syns när man zoomar in](testfall/TC-GLB-10.md) | Medel | 🖐️ |
| [TC-GLB-11](testfall/TC-GLB-11.md) | [Nyp för att zooma utan att globen vrids](testfall/TC-GLB-11.md) | Hög | 🤖 |
| [TC-GLB-12](testfall/TC-GLB-12.md) | [Tryck på etikett och flyg nära](testfall/TC-GLB-12.md) | Hög | 🤖 |

## Offline

| ID | Testfall | Prio | Typ |
|---|---|---|---|
| [TC-OFF-01](testfall/TC-OFF-01.md) | [Färsk data återanvänds vid omstart](testfall/TC-OFF-01.md) | Medel | 🤖 |
| [TC-OFF-02](testfall/TC-OFF-02.md) | [Utan nät visas senaste vädret](testfall/TC-OFF-02.md) | Hög | 🤖 |
| [TC-OFF-03](testfall/TC-OFF-03.md) | [Första start utan nät ger felmeddelande](testfall/TC-OFF-03.md) | Medel | 🤖 |
| [TC-OFF-04](testfall/TC-OFF-04.md) | [Appen startar från hemskärmen utan nät](testfall/TC-OFF-04.md) | Medel | 🖐️ |

## Tema

| ID | Testfall | Prio | Typ |
|---|---|---|---|
| [TC-TEM-01](testfall/TC-TEM-01.md) | [Temaknappen växlar och sparas](testfall/TC-TEM-01.md) | Låg | 🤖 |

## Väderfilen

| ID | Testfall | Prio | Typ |
|---|---|---|---|
| [TC-DAT-01](testfall/TC-DAT-01.md) | [Appen läser väderfilen och frågar inte Open-Meteo](testfall/TC-DAT-01.md) | Hög | 🤖 |
| [TC-DAT-02](testfall/TC-DAT-02.md) | [Globen följer med när en ny timme börjar](testfall/TC-DAT-02.md) | Medel | 🤖 |
| [TC-DAT-03](testfall/TC-DAT-03.md) | [Saknas väderfilen frågas Open-Meteo direkt](testfall/TC-DAT-03.md) | Hög | 🤖 |
| [TC-DAT-04](testfall/TC-DAT-04.md) | [För gammal väderfil ger direkthämtning](testfall/TC-DAT-04.md) | Medel | 🤖 |
| [TC-DAT-05](testfall/TC-DAT-05.md) | [Hämtskriptet håller sig under minutgränsen](testfall/TC-DAT-05.md) | Hög | 🤖 |
| [TC-DAT-06](testfall/TC-DAT-06.md) | [GitHub hämtar väderdata var tredje timme](testfall/TC-DAT-06.md) | Hög | 🖐️ |
| [TC-DAT-07](testfall/TC-DAT-07.md) | [Hämtskriptet tål nätverksfel och dygnsgränsen](testfall/TC-DAT-07.md) | Hög | 🤖 |
| [TC-DAT-08](testfall/TC-DAT-08.md) | [Väderfilen räcker två dygn och hämtas bara vid behov](testfall/TC-DAT-08.md) | Hög | 🤖 |

## Tryck på plats

| ID | Testfall | Prio | Typ |
|---|---|---|---|
| [TC-PLT-01](testfall/TC-PLT-01.md) | [Tryck på varmast-kortet öppnar arket med vädret där](testfall/TC-PLT-01.md) | Hög | 🤖 |
| [TC-PLT-02](testfall/TC-PLT-02.md) | [Kommande timmar i platsens lokala tid](testfall/TC-PLT-02.md) | Medel | 🤖 |
| [TC-PLT-03](testfall/TC-PLT-03.md) | [Utan nät visas vädret ur väderfilen](testfall/TC-PLT-03.md) | Hög | 🤖 |
| [TC-PLT-04](testfall/TC-PLT-04.md) | [Under spärr frågar arket inte väderservern](testfall/TC-PLT-04.md) | Medel | 🤖 |
| [TC-PLT-05](testfall/TC-PLT-05.md) | [Plats långt från städer visas med koordinater](testfall/TC-PLT-05.md) | Låg | 🤖 |
| [TC-PLT-06](testfall/TC-PLT-06.md) | [Stäng-knappen stänger arket](testfall/TC-PLT-06.md) | Medel | 🤖 |
| [TC-PLT-07](testfall/TC-PLT-07.md) | [Tryck var som helst på globen](testfall/TC-PLT-07.md) | Hög | 🖐️ |
| [TC-PLT-08](testfall/TC-PLT-08.md) | [Globens etiketter syns inte igenom arket](testfall/TC-PLT-08.md) | Hög | 🤖 |

## Sök plats

| ID | Testfall | Prio | Typ |
|---|---|---|---|
| [TC-SOK-01](testfall/TC-SOK-01.md) | [Sök upp en ort som inte finns på globen](testfall/TC-SOK-01.md) | Hög | 🤖 |
| [TC-SOK-02](testfall/TC-SOK-02.md) | [Orter med samma namn går att skilja åt](testfall/TC-SOK-02.md) | Medel | 🤖 |
| [TC-SOK-03](testfall/TC-SOK-03.md) | [Sök utan nät](testfall/TC-SOK-03.md) | Hög | 🤖 |
| [TC-SOK-04](testfall/TC-SOK-04.md) | [Senaste sökningar](testfall/TC-SOK-04.md) | Medel | 🤖 |
| [TC-SOK-05](testfall/TC-SOK-05.md) | [Sökningen frågar servern sparsamt](testfall/TC-SOK-05.md) | Medel | 🤖 |
| [TC-SOK-06](testfall/TC-SOK-06.md) | [Okänd ort och stäng](testfall/TC-SOK-06.md) | Låg | 🤖 |
| [TC-SOK-07](testfall/TC-SOK-07.md) | [Toppen får plats på små telefoner](testfall/TC-SOK-07.md) | Medel | 🤖 |

## Tidsreglage

| ID | Testfall | Prio | Typ |
|---|---|---|---|
| [TC-TID-01](testfall/TC-TID-01.md) | [Dra i tidsreglaget för att se prognosen](testfall/TC-TID-01.md) | Hög | 🤖 |
| [TC-TID-02](testfall/TC-TID-02.md) | [Väderrutan följer vald tid](testfall/TC-TID-02.md) | Hög | 🤖 |
| [TC-TID-03](testfall/TC-TID-03.md) | [Spela upp prognosen](testfall/TC-TID-03.md) | Medel | 🤖 |
| [TC-TID-04](testfall/TC-TID-04.md) | [Utan väderfil göms reglaget](testfall/TC-TID-04.md) | Medel | 🤖 |

## Lager

| ID | Testfall | Prio | Typ |
|---|---|---|---|
| [TC-LAG-01](testfall/TC-LAG-01.md) | [Vind-fliken visar lugnast och blåsigast](testfall/TC-LAG-01.md) | Hög | 🤖 |
| [TC-LAG-02](testfall/TC-LAG-02.md) | [Nederbörd-fliken visar var det regnar mest](testfall/TC-LAG-02.md) | Hög | 🤖 |
| [TC-LAG-03](testfall/TC-LAG-03.md) | [Valt lager finns kvar efter omstart](testfall/TC-LAG-03.md) | Låg | 🤖 |
| [TC-LAG-04](testfall/TC-LAG-04.md) | [Utan väderfilen går bara temperatur att välja](testfall/TC-LAG-04.md) | Medel | 🤖 |
| [TC-LAG-05](testfall/TC-LAG-05.md) | [Färgskalorna för vind och nederbörd](testfall/TC-LAG-05.md) | Medel | 🤖 |
| [TC-LAG-06](testfall/TC-LAG-06.md) | [Bläddra mellan orter med samma värde](testfall/TC-LAG-06.md) | Hög | 🤖 |
| [TC-LAG-07](testfall/TC-LAG-07.md) | [Kort utan ort går inte att trycka på](testfall/TC-LAG-07.md) | Låg | 🤖 |
| [TC-LAG-08](testfall/TC-LAG-08.md) | [Väderfil utan vindbyar visar medelvind](testfall/TC-LAG-08.md) | Medel | 🤖 |

## Dag och natt

| ID | Testfall | Prio | Typ |
|---|---|---|---|
| [TC-SOL-01](testfall/TC-SOL-01.md) | [Solens position stämmer](testfall/TC-SOL-01.md) | Hög | 🤖 |
| [TC-SOL-02](testfall/TC-SOL-02.md) | [Nattsidan är mörkare än dagsidan](testfall/TC-SOL-02.md) | Hög | 🤖 |
| [TC-SOL-03](testfall/TC-SOL-03.md) | [Knappen för dag och natt](testfall/TC-SOL-03.md) | Medel | 🤖 |
| [TC-SOL-04](testfall/TC-SOL-04.md) | [Natten ligger rätt på telefonen](testfall/TC-SOL-04.md) | Hög | 🖐️ |
