// Hämtar aktuell temperatur från Open-Meteo för ett rutnät över jorden och för namngivna städer.
// Senaste lyckade hämtning sparas i localStorage så att appen fungerar offline.
window.GlobData = (function () {
  const C = window.GlobConfig;
  const NYCKEL = 'vaderglob-data';

  // Rutnät: latituder från norr till söder, longituder från -180 österut
  function rutnat() {
    const s = C.GRID_STEG;
    const lats = [];
    for (let lat = 90 - s / 2; lat > -90; lat -= s) lats.push(lat);
    const lons = [];
    for (let lon = -180; lon < 180; lon += s) lons.push(lon);
    return { lats, lons };
  }

  async function hamtaPunkter(punkter) {
    const ut = [];
    for (let i = 0; i < punkter.length; i += C.BATCH) {
      const del = punkter.slice(i, i + C.BATCH);
      const url = C.API +
        '?latitude=' + del.map((p) => p.lat.toFixed(2)).join(',') +
        '&longitude=' + del.map((p) => p.lon.toFixed(2)).join(',') +
        '&current=temperature_2m&timezone=GMT';
      const res = await fetch(url);
      if (res.status === 429) throw new Error('för många anrop');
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

  function lasCache() {
    try { return JSON.parse(localStorage.getItem(NYCKEL) || 'null'); } catch (e) { return null; }
  }
  function sparaCache(d) {
    try { localStorage.setItem(NYCKEL, JSON.stringify(d)); } catch (e) { /* fullt eller privat läge */ }
  }

  // Returnerar { tid, grid: {lats, lons, v}, stader: [{namn, lat, lon, t}], gammal }
  async function hamta(tvinga) {
    const cache = lasCache();
    const alder = cache ? Date.now() - cache.tid : Infinity;
    // Uppdatera-knappen hämtar bara om datan är äldre än en minut, så att gränsen 600 platser/minut inte nås
    const maxAlder = tvinga ? 60000 : C.CACHE_MIN * 60000;
    if (alder < maxAlder) return Object.assign(cache, { gammal: false });

    try {
      const { lats, lons } = rutnat();
      const punkter = [];
      for (const lat of lats) for (const lon of lons) punkter.push({ lat, lon });
      const alla = punkter.concat(C.STADER);
      const temp = await hamtaPunkter(alla);

      const v = lats.map((_, i) => lons.map((_, j) => temp[i * lons.length + j]));
      const stader = C.STADER.map((s, k) => Object.assign({}, s, { t: temp[punkter.length + k] }));
      const data = { tid: Date.now(), grid: { lats, lons, v }, stader };
      sparaCache(data);
      return Object.assign({}, data, { gammal: false });
    } catch (e) {
      if (cache) return Object.assign(cache, { gammal: true, fel: e.message });
      throw e;
    }
  }

  return { hamta, rutnat };
})();
