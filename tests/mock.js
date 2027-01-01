// Mockar all extern trafik: Open-Meteo, CDN-bibliotek, landkonturer och typsnitt.
const fs = require('fs');
const path = require('path');

const NM = path.join(__dirname, '..', 'node_modules');
const CDN = {
  'globe.gl@2.46.2/dist/globe.gl.min.js': 'globe.gl/dist/globe.gl.min.js',
  'topojson-client@3.1.0/dist/topojson-client.min.js': 'topojson-client/dist/topojson-client.min.js',
  'world-atlas@2.0.2/countries-110m.json': 'world-atlas/countries-110m.json'
};

// Fejkad temperatur: varmast runt 20° syd (sommar på södra halvklotet), kallare mot polerna,
// och extra varmt i Australiens inland
function fejkTemp(lat, lon, forskjutning) {
  const australien = lat < -10 && lat > -40 && lon > 110 && lon < 155 ? 4 : 0;
  return Math.round((35 - 0.7 * Math.abs(lat + 20) + australien + forskjutning) * 10) / 10;
}

// Fejkad vader.json i samma format som scripts/hamta-vader.js skriver.
// Timmarna går från förra hela timmen och 8 timmar framåt. Varje timme blir 1° varmare,
// så timmen som gäller nu har exakt fejkTemp.
const STADER = (() => {
  const window = {};
  new Function('window', fs.readFileSync(path.join(__dirname, '..', 'config.js'), 'utf8'))(window);
  return window.GlobConfig.STADER;
})();

function fejkFil(forskjutning, timmarBakat) {
  const steg = 10;
  const lats = [], lons = [];
  for (let lat = 90 - steg / 2; lat > -90; lat -= steg) lats.push(lat);
  for (let lon = -180; lon < 180; lon += steg) lons.push(lon);
  const nuTimme = Math.floor(Date.now() / 3600000) * 3600000 - timmarBakat * 3600000;
  const timmar = [];
  for (let k = -1; k <= 8; k++) timmar.push(nuTimme + k * 3600000);
  const punkter = [];
  for (const lat of lats) for (const lon of lons) punkter.push({ lat, lon });
  const t = (p, k) => Math.round((fejkTemp(p.lat, p.lon, forskjutning) + k) * 10) / 10;
  // Vind ökar mot polerna (Sydpolen blåsigast, Quito lugnast).
  // Nederbörd bara mellan 0° och 40° ost, mest längst österut (Dar es-Salaam mest, 46 städer regnar).
  const vind = (p) => Math.round(Math.abs(p.lat) / 5 * 10) / 10;
  // Byar: dubbla medelvinden, men storm i Paris trots måttlig medelvind
  const byar = (p) => (p.namn === 'Paris' ? 40 : Math.round(vind(p) * 20) / 10);
  const regn = (p) => (p.lon > 0 && p.lon < 40 ? Math.round(p.lon / 20 * 10) / 10 : 0);
  const grid = { temp: [], vind: [], vindr: [], byar: [], regn: [] };
  timmar.forEach((_, i) => {
    const k = i - 1;
    grid.temp.push(punkter.map((p) => t(p, k)));
    grid.vind.push(punkter.map(vind));
    grid.vindr.push(punkter.map(() => 270));
    grid.byar.push(punkter.map(byar));
    grid.regn.push(punkter.map(regn));
  });
  return {
    v: 2, skapad: Date.now(), kalla: 'Open-Meteo (CC BY 4.0)', steg, timmar, lats, lons, grid,
    stader: STADER.map((s) => ({
      namn: s.namn, lat: s.lat, lon: s.lon,
      temp: timmar.map((_, i) => t(s, i - 1)), vind: timmar.map(() => vind(s)),
      vindr: timmar.map(() => 270), byar: timmar.map(() => byar(s)), regn: timmar.map(() => regn(s))
    }))
  };
}

const ORTER = [
  { name: 'Uppsala', latitude: 59.85882, longitude: 17.63889, country_code: 'SE', country: 'Sverige', admin1: 'Uppsala län' },
  { name: 'Paris', latitude: 48.85341, longitude: 2.3488, country_code: 'FR', country: 'Frankrike', admin1: 'Île-de-France' },
  { name: 'Paris', latitude: 33.66094, longitude: -95.55551, country_code: 'US', country: 'USA', admin1: 'Texas' }
];

async function mocka(page) {
  const api = {
    anrop: 0,          // antal anrop till Open-Meteo
    nere: false,       // true = API:t svarar med fel
    forskjutning: 0,   // ändra för att se att ny data visas
    platser: 0,        // antal platser som efterfrågats (Open-Meteo räknar varje plats som ett anrop)
    orsak429: 'Minutely API request limit exceeded. Please try again in one minute.',
    sokningar: [],     // söktexter som skickats till platssökningen
    filAnrop: 0,       // antal hämtningar av vader.json
    filNere: false,    // true = väderfilen går inte att hämta
    filUtanByar: false, // true = väderfilen har gamla formatet utan vindbyar
    filTimmarBakat: 0  // flytta filens timmar bakåt, t.ex. 12 = filen är för gammal
  };

  await page.route('https://raw.githubusercontent.com/**', async (route) => {
    api.filAnrop++;
    if (api.filNere || api.nere) return route.fulfill({ status: 404, body: '404: Not Found' });
    const fil = fejkFil(api.forskjutning, api.filTimmarBakat);
    if (api.filUtanByar) { fil.v = 1; delete fil.grid.byar; fil.stader.forEach((s) => delete s.byar); }
    await route.fulfill({ json: fil });
  });
  // Platssökningen. Precis som riktiga tjänsten saknas "results" när inget hittas.
  await page.route('https://geocoding-api.open-meteo.com/**', async (route) => {
    const namn = new URL(route.request().url()).searchParams.get('name').toLowerCase();
    api.sokningar.push(namn);
    if (api.nere) return route.fulfill({ status: 503, body: 'nere' });
    const results = ORTER.filter((o) => o.name.toLowerCase().startsWith(namn));
    await route.fulfill({ json: results.length ? { results, generationtime_ms: 0.5 } : { generationtime_ms: 0.5 } });
  });

  const GRANS_PER_MINUT = 600;

  await page.route('https://api.open-meteo.com/**', async (route) => {
    api.anrop++;
    if (api.nere) return route.fulfill({ status: 503, body: 'nere' });
    const u = new URL(route.request().url());
    const lats = u.searchParams.get('latitude').split(',').map(Number);
    const lons = u.searchParams.get('longitude').split(',').map(Number);
    api.platser += lats.length;
    // Samma gräns som riktiga gratisnivån: 600 platser per minut
    if (api.platser > GRANS_PER_MINUT) {
      return route.fulfill({ status: 429, json: { error: true, reason: api.orsak429 } });
    }
    const current = (u.searchParams.get('current') || '').split(',');
    const hourly = u.searchParams.get('hourly');
    const timmar = Number(u.searchParams.get('forecast_hours') || 0);
    const auto = u.searchParams.get('timezone') === 'auto';
    const svar = lats.map((lat, i) => {
      const t = fejkTemp(lat, lons[i], api.forskjutning);
      const fejk = { temperature_2m: t, apparent_temperature: t - 3, relative_humidity_2m: 64, precipitation: 0.2,
        weather_code: 3, wind_speed_10m: 5.5, wind_gusts_10m: 13.8, wind_direction_10m: 315 };
      const c = { time: Math.floor(Date.now() / 1000) };
      for (const v of current) if (v in fejk) c[v] = fejk[v];
      const r = { latitude: lat, longitude: lons[i], current: c,
        utc_offset_seconds: auto ? Math.round(lons[i] / 15) * 3600 : 0 };
      if (hourly) {
        const start = Math.floor(Date.now() / 3600000) * 3600;
        const tid = Array.from({ length: timmar || 24 }, (_, k) => start + k * 3600);
        r.hourly = { time: tid };
        for (const v of hourly.split(',')) {
          r.hourly[v] = tid.map((_, k) => (v === 'temperature_2m' ? Math.round((t + k) * 10) / 10 : fejk[v]));
        }
      }
      return r;
    });
    await route.fulfill({ json: svar.length === 1 ? svar[0] : svar });
  });

  await page.route('https://cdn.jsdelivr.net/npm/**', async (route) => {
    const nyckel = route.request().url().split('/npm/')[1];
    const fil = CDN[nyckel];
    if (!fil) return route.fulfill({ status: 404, body: 'saknas i mock: ' + nyckel });
    const typ = fil.endsWith('.json') ? 'application/json' : 'application/javascript';
    await route.fulfill({ body: fs.readFileSync(path.join(NM, fil)), contentType: typ });
  });

  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ body: '', contentType: 'text/css' }));

  return api;
}

module.exports = { mocka, fejkTemp, fejkFil };
