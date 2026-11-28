// Hämtar aktuell temperatur från Open-Meteo för ett rutnät över jorden och för namngivna städer.
// Senaste lyckade hämtning sparas i localStorage så att appen fungerar offline.
//
// Open-Meteo räknar varje plats som ett anrop: högst 600/minut, 5 000/timme, 10 000/dygn per IP.
// Svarar servern 429 sparas en spärr så att appen inte frågar igen förrän gränsen har gått ut.
window.GlobData = (function () {
  const C = window.GlobConfig;
  const NYCKEL = 'vaderglob-data';
  const SPARR = 'vaderglob-sparr';
  const VANTA = { minut: 65 * 1000, timme: 60 * 60 * 1000, dygn: 6 * 60 * 60 * 1000 };

  // Rutnät: latituder från norr till söder, longituder från -180 österut
  function rutnat() {
    const s = C.GRID_STEG;
    const lats = [];
    for (let lat = 90 - s / 2; lat > -90; lat -= s) lats.push(lat);
    const lons = [];
    for (let lon = -180; lon < 180; lon += s) lons.push(lon);
    return { lats, lons };
  }

  function antalPlatser() {
    const { lats, lons } = rutnat();
    return lats.length * lons.length + C.STADER.length;
  }

  function las(nyckel) {
    try { return JSON.parse(localStorage.getItem(nyckel) || 'null'); } catch (e) { return null; }
  }
  function spara(nyckel, v) {
    try { localStorage.setItem(nyckel, JSON.stringify(v)); } catch (e) { /* fullt eller privat läge */ }
  }

  // Fel när väderservern säger att gränsen är nådd. till = när man kan försöka igen.
  function sparrFel(till) {
    const e = new Error('för många anrop');
    e.typ = 'sparr';
    e.till = till;
    return e;
  }

  async function lasSparr(res) {
    let orsak = '';
    try { orsak = ((await res.json()).reason || '').toLowerCase(); } catch (e) { /* inget svar */ }
    const typ = orsak.includes('daily') ? 'dygn' : orsak.includes('hourly') ? 'timme' : 'minut';
    const till = Date.now() + VANTA[typ];
    spara(SPARR, { till, typ });
    return sparrFel(till);
  }

  async function hamtaPunkter(punkter) {
    const ut = [];
    for (let i = 0; i < punkter.length; i += C.BATCH) {
      const del = punkter.slice(i, i + C.BATCH);
      const url = C.API +
        '?latitude=' + del.map((p) => p.lat.toFixed(2)).join(',') +
        '&longitude=' + del.map((p) => p.lon.toFixed(2)).join(',') +
        '&current=temperature_2m&forecast_days=1&timezone=GMT';
      const res = await fetch(url);
      if (res.status === 429) throw await lasSparr(res);
      if (!res.ok) throw new Error('Open-Meteo svarade ' + res.status);
      let json = await res.json();
      if (!Array.isArray(json)) json = [json];
      if (json.length !== del.length) throw new Error('Fel antal punkter i svaret');
      for (const r of json) {
        const t = r && r.current ? r.current.temperature_2m : null;
        ut.push(typeof t === 'number' ? t : null);
      }
    }
    return ut;
  }

  // Bara en hämtning åt gången, även om flera delar av appen ber om data samtidigt
  let pagaende = null;

  // Returnerar { tid, grid: {lats, lons, v}, stader: [{namn, lat, lon, t}], gammal, fel, sparr }
  async function hamta(tvinga) {
    const cache = las(NYCKEL);
    const alder = cache ? Date.now() - cache.tid : Infinity;
    // Uppdatera-knappen hämtar bara om datan är äldre än en minut
    const maxAlder = tvinga ? 60000 : C.CACHE_MIN * 60000;
    if (alder < maxAlder) return Object.assign(cache, { gammal: false });

    const sparr = las(SPARR);
    if (sparr && sparr.till > Date.now()) {
      if (cache) return Object.assign(cache, { gammal: true, sparr: sparr.till });
      throw sparrFel(sparr.till);
    }

    if (!pagaende) {
      pagaende = (async () => {
        const { lats, lons } = rutnat();
        const punkter = [];
        for (const lat of lats) for (const lon of lons) punkter.push({ lat, lon });
        const temp = await hamtaPunkter(punkter.concat(C.STADER));
        const v = lats.map((_, i) => lons.map((_, j) => temp[i * lons.length + j]));
        const stader = C.STADER.map((s, k) => Object.assign({}, s, { t: temp[punkter.length + k] }));
        const data = { tid: Date.now(), grid: { lats, lons, v }, stader };
        spara(NYCKEL, data);
        try { localStorage.removeItem(SPARR); } catch (e) { /* ignorera */ }
        return data;
      })().finally(() => { pagaende = null; });
    }

    try {
      return Object.assign({}, await pagaende, { gammal: false });
    } catch (e) {
      if (cache) return Object.assign(cache, { gammal: true, fel: e.message, sparr: e.till });
      throw e;
    }
  }

  return { hamta, rutnat, antalPlatser };
})();
