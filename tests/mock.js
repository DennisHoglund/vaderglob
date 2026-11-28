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

async function mocka(page) {
  const api = {
    anrop: 0,          // antal anrop till Open-Meteo
    nere: false,       // true = API:t svarar med fel
    forskjutning: 0,   // ändra för att se att ny data visas
    platser: 0,        // antal platser som efterfrågats (Open-Meteo räknar varje plats som ett anrop)
    orsak429: 'Minutely API request limit exceeded. Please try again in one minute.'
  };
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
    const svar = lats.map((lat, i) => ({
      latitude: lat, longitude: lons[i],
      current: { time: '2026-11-28T17:00', temperature_2m: fejkTemp(lat, lons[i], api.forskjutning) }
    }));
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

module.exports = { mocka, fejkTemp };
