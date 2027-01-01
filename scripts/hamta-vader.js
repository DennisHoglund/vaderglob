// Hämtar världens väder från Open-Meteo och skriver vader.json som appen läser.
// Körs av GitHub Actions (.github/workflows/vader.yml) varje timme, men hämtar bara när filen har
// blivit gammal (flaggan --vid-behov). GitHub hoppar över många schemalagda körningar.
//
// Open-Meteo räknar varje plats som ett anrop: högst 600/minut, 5 000/timme, 10 000/dygn.
// En körning = 648 rutnätspunkter + 142 städer = 790. Minst 170 minuter emellan → högst 6 700 per dygn.
// Mellan omgångarna väntar skriptet så att minutgränsen aldrig nås.
//
// Kör lokalt: node scripts/hamta-vader.js ut/vader.json
const fs = require('fs');
const path = require('path');

const API = 'https://api.open-meteo.com/v1/forecast';
const FORMAT = 2;             // 2 = med vindbyar. Höj när formatet ändras, tillsammans med data.js
const STEG = 10;              // grader mellan rutnätspunkterna
const BATCH = 100;            // platser per anrop
const PER_MINUT = 500;        // vår egen gräns per minut (Open-Meteo tillåter 600)
const FORSOK = 3;             // försök per omgång vid nätverksfel, 5xx eller 429
const TIMMAR_BAKAT = 1;
const TIMMAR_FRAMAT = 48;     // räcker även om GitHub eller Open-Meteo krånglar ett helt dygn
const MIN_ALDER_MIN = 170;    // --vid-behov: hämta inte igen förrän filen är så här gammal
const LARMA_EFTER_H = 24;     // --vid-behov: låt körningen bli röd först när filen är så här gammal
const VARIABLER = ['temperature_2m', 'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'precipitation'];

function stader() {
  // Samma städer som appen. config.js sätter window.GlobConfig.
  const src = fs.readFileSync(path.join(__dirname, '..', 'config.js'), 'utf8');
  const window = {};
  new Function('window', src)(window);
  return window.GlobConfig.STADER;
}

function rutnat(steg) {
  const lats = [];
  for (let lat = 90 - steg / 2; lat > -90; lat -= steg) lats.push(lat);
  const lons = [];
  for (let lon = -180; lon < 180; lon += steg) lons.push(lon);
  return { lats, lons };
}

const avrunda = (x, d) => (typeof x === 'number' ? Math.round(x * 10 ** d) / 10 ** d : null);

// fetch och vanta kan bytas ut i testerna
async function hamta({ fetch = global.fetch, vanta = (ms) => new Promise((r) => setTimeout(r, ms)), logg = console.log } = {}) {
  const { lats, lons } = rutnat(STEG);
  const punkter = [];
  for (const lat of lats) for (const lon of lons) punkter.push({ lat, lon });
  const staderna = stader();
  const alla = punkter.concat(staderna);

  const svar = [];
  let iMinuten = 0;
  let minutStart = Date.now();

  for (let i = 0; i < alla.length; i += BATCH) {
    const del = alla.slice(i, i + BATCH);
    // Körs före varje försök, så att även omförsök håller sig under minutgränsen
    const minutgrans = async () => {
      if (iMinuten + del.length <= PER_MINUT) return;
      const kvar = 61000 - (Date.now() - minutStart);
      if (kvar > 0) { logg(`Väntar ${Math.ceil(kvar / 1000)} s för Open-Meteos minutgräns…`); await vanta(kvar); }
      iMinuten = 0;
      minutStart = Date.now();
    };
    const url = API +
      '?latitude=' + del.map((p) => p.lat.toFixed(2)).join(',') +
      '&longitude=' + del.map((p) => p.lon.toFixed(2)).join(',') +
      '&hourly=' + VARIABLER.join(',') +
      '&past_hours=' + TIMMAR_BAKAT + '&forecast_hours=' + TIMMAR_FRAMAT +
      '&wind_speed_unit=ms&timezone=GMT&timeformat=unixtime';

    // Försök upp till FORSOK gånger vid nätverksfel, 5xx och minut-/timgräns.
    // Dygnsgränsen (429 "Daily") ger upp direkt – GitHubs delade IP kan ha slut på kvoten.
    let res;
    for (let forsok = 1; ; forsok++) {
      await minutgrans();
      try {
        res = await fetch(url);
      } catch (e) {
        iMinuten += del.length; // räkna anropet ändå, servern kan ha tagit emot det
        const orsak = (e.cause && (e.cause.code || e.cause.message)) || e.message;
        if (forsok === FORSOK) throw new Error(`Nätverksfel mot Open-Meteo efter ${FORSOK} försök (${orsak})`);
        logg(`Nätverksfel (${orsak}), väntar ${15 * forsok} s och försöker igen…`);
        await vanta(15000 * forsok);
        continue;
      }
      iMinuten += del.length;
      if (res.ok || forsok === FORSOK) break;
      if (res.status === 429) {
        const text = await res.text();
        if (/daily/i.test(text)) throw new Error('Open-Meteos dygnsgräns är nådd (troligen delad IP hos GitHub). Nästa körning försöker igen. ' + text.slice(0, 200));
        logg('429 från Open-Meteo, väntar en minut och försöker igen…');
        await vanta(65000);
        iMinuten = 0;
        minutStart = Date.now();
      } else if (res.status >= 500) {
        logg(`Open-Meteo svarade ${res.status}, väntar ${15 * forsok} s och försöker igen…`);
        await vanta(15000 * forsok);
      } else {
        break;
      }
    }
    if (!res.ok) throw new Error('Open-Meteo svarade ' + res.status + ': ' + (await res.text()).slice(0, 200));
    let json = await res.json();
    if (!Array.isArray(json)) json = [json];
    if (json.length !== del.length) throw new Error('Fel antal platser i svaret');
    svar.push(...json);
    logg(`Hämtat ${Math.min(i + BATCH, alla.length)}/${alla.length} platser`);
  }

  // Gemensam tidsaxel: ta den från första platsen och kontrollera att alla har samma
  const tider = svar[0].hourly.time;
  for (const s of svar) {
    if (!s.hourly || s.hourly.time.length !== tider.length || s.hourly.time[0] !== tider[0]) {
      throw new Error('Platserna har olika tidsaxlar');
    }
  }

  const serie = (s, v, d) => s.hourly[v].map((x) => avrunda(x, d));
  const grid = { temp: [], vind: [], vindr: [], byar: [], regn: [] };
  for (let h = 0; h < tider.length; h++) {
    grid.temp.push(punkter.map((_, k) => avrunda(svar[k].hourly.temperature_2m[h], 1)));
    grid.vind.push(punkter.map((_, k) => avrunda(svar[k].hourly.wind_speed_10m[h], 1)));
    grid.vindr.push(punkter.map((_, k) => avrunda(svar[k].hourly.wind_direction_10m[h], 0)));
    grid.byar.push(punkter.map((_, k) => avrunda(svar[k].hourly.wind_gusts_10m[h], 1)));
    grid.regn.push(punkter.map((_, k) => avrunda(svar[k].hourly.precipitation[h], 1)));
  }

  return {
    v: FORMAT,
    skapad: Date.now(),
    kalla: 'Open-Meteo (CC BY 4.0)',
    steg: STEG,
    timmar: tider.map((t) => t * 1000),
    lats, lons,
    grid,
    stader: staderna.map((st, k) => {
      const s = svar[punkter.length + k];
      return {
        namn: st.namn, lat: st.lat, lon: st.lon,
        temp: serie(s, 'temperature_2m', 1), vind: serie(s, 'wind_speed_10m', 1),
        vindr: serie(s, 'wind_direction_10m', 0), byar: serie(s, 'wind_gusts_10m', 1), regn: serie(s, 'precipitation', 1)
      };
    })
  };
}

// När skapades filen som ligger publicerad? null om den inte går att läsa.
async function publiceradSkapad(fetch = global.fetch) {
  try {
    const src = fs.readFileSync(path.join(__dirname, '..', 'config.js'), 'utf8');
    const window = {};
    new Function('window', src)(window);
    const res = await fetch(window.GlobConfig.DATA_URL);
    if (!res.ok) return null;
    const fil = await res.json();
    // En fil i äldre format eller med kortare prognos byts ut direkt
    if (fil.v !== FORMAT || !fil.timmar || fil.timmar.length < TIMMAR_FRAMAT) return null;
    return fil.skapad || null;
  } catch (e) { return null; }
}

const behovs = (skapad, nu) => !skapad || nu - skapad >= MIN_ALDER_MIN * 60000;

module.exports = { hamta, rutnat, behovs, publiceradSkapad, STEG, PER_MINUT, TIMMAR_FRAMAT };

async function kor() {
  const arg = process.argv.slice(2);
  const ut = arg.find((a) => !a.startsWith('--')) || 'ut/vader.json';
  const skapad = arg.includes('--vid-behov') ? await publiceradSkapad() : null;
  const alder = skapad ? Date.now() - skapad : Infinity;
  if (!behovs(skapad, Date.now())) {
    console.log(`Filen är ${Math.round(alder / 60000)} minuter gammal – ingen hämtning behövs.`);
    return;
  }
  let data;
  try {
    data = await hamta();
  } catch (e) {
    if (alder >= LARMA_EFTER_H * 3600000) throw e;
    // Filen räcker fortfarande. Nästa timme görs ett nytt försök, oftast från en annan IP-adress.
    console.log(`::warning::${e.message.replace(/\s+/g, ' ')} Filen är ${Math.round(alder / 3600000)} h gammal och räcker än.`);
    return;
  }
  fs.mkdirSync(path.dirname(ut), { recursive: true });
  fs.writeFileSync(ut, JSON.stringify(data));
  console.log(`Skrev ${ut}: ${data.lats.length * data.lons.length} punkter, ${data.stader.length} städer, ${data.timmar.length} timmar, ${Math.round(fs.statSync(ut).size / 1024)} kB`);
}

if (require.main === module) {
  kor().catch((e) => { console.error('Misslyckades: ' + e.message); process.exit(1); });
}
