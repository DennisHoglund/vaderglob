// Väderdata till globen.
//
// 1. I första hand läses vader.json, som GitHub Actions hämtar från Open-Meteo ungefär var tredje
//    timme (10° rutnät, två dygn framåt). Appen väljer själv timmen som gäller just nu, så globen
//    följer med timme för timme utan nya hämtningar.
// 2. Saknas filen eller är den för gammal frågas Open-Meteo direkt (20° rutnät, 197 platser).
//    Open-Meteo räknar varje plats som ett anrop: högst 600/minut, 5 000/timme, 10 000/dygn per IP.
//    Svarar servern 429 sparas en spärr så att appen inte frågar igen förrän gränsen har gått ut.
//
// Allt sparas i localStorage så att appen fungerar offline.
window.GlobData = (function () {
  const C = window.GlobConfig;
  const FIL = 'vaderglob-fil';      // { hamtad, fil }
  const DIREKT = 'vaderglob-data';  // { tid, grid, stader } från direkthämtning
  const SPARR = 'vaderglob-sparr';
  const VANTA = { minut: 65 * 1000, timme: 60 * 60 * 1000, dygn: 6 * 60 * 60 * 1000 };
  const TIMME = 3600000;
  const FORMAT = [1, 2];            // väderfilens format. 1 saknar vindbyar: då används medelvinden

  function las(nyckel) {
    try { return JSON.parse(localStorage.getItem(nyckel) || 'null'); } catch (e) { return null; }
  }
  // Väderfilen är stor (ca 700 kB): tolka den bara när den har ändrats, annars hackar tidsreglaget.
  // Går den inte att spara (fullt eller privat läge) används den som ligger i minnet.
  let filRa = null, filMinne = null;
  function lasFil() {
    let ra = null;
    try { ra = localStorage.getItem(FIL); } catch (e) { /* ignorera */ }
    if (ra != null && ra !== filRa) { filMinne = las(FIL); filRa = ra; }
    return filMinne;
  }
  function sparaFil(v) {
    spara(FIL, v);
    filMinne = v;
    try { filRa = localStorage.getItem(FIL); } catch (e) { filRa = null; }
    if (filRa && !filRa.startsWith('{"hamtad":' + v.hamtad)) { // gammal version ligger kvar: lagringen är full
      try { localStorage.removeItem(FIL); } catch (e) { /* ignorera */ }
      filRa = null;
    }
  }
  function spara(nyckel, v) {
    try { localStorage.setItem(nyckel, JSON.stringify(v)); } catch (e) { /* fullt eller privat läge */ }
  }

  // ---------- Väderfilen ----------

  // Gör om filen till det appen visar, för timmen som gäller vid tidpunkten nu.
  // Returnerar null om filen inte täcker nu (för gammal).
  function franFil(fil, nu) {
    if (!fil || !FORMAT.includes(fil.v) || !fil.timmar || !fil.timmar.length) return null;
    let h = -1;
    for (let k = 0; k < fil.timmar.length; k++) if (fil.timmar[k] <= nu) h = k;
    if (h < 0 || nu - fil.timmar[h] > TIMME) return null;
    const nLon = fil.lons.length;
    const rutnat = (falt) => {
      const rad = fil.grid[falt][h];
      return { lats: fil.lats, lons: fil.lons, v: fil.lats.map((_, i) => rad.slice(i * nLon, (i + 1) * nLon)) };
    };
    const temp = rutnat('temp');
    return {
      kalla: 'fil',
      tid: fil.timmar[h],
      grid: temp,
      byar: !!fil.grid.byar,
      // Vindlagret visar byar: det är de som avgör om det stormar
      lager: { temp, vind: rutnat(fil.grid.byar ? 'byar' : 'vind'), regn: rutnat('regn') },
      stader: fil.stader.map((s) => ({
        namn: s.namn, lat: s.lat, lon: s.lon,
        t: s.temp[h], vind: s.vind[h], vindr: s.vindr[h], by: s.byar ? s.byar[h] : s.vind[h], regn: s.regn[h]
      }))
    };
  }

  async function hamtaFil() {
    const res = await fetch(C.DATA_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error('Väderfilen svarade ' + res.status);
    const fil = await res.json();
    if (!fil || !FORMAT.includes(fil.v)) throw new Error('Okänt format på väderfilen');
    sparaFil({ hamtad: Date.now(), fil });
    return fil;
  }

  // ---------- Reserv: direkt från Open-Meteo ----------

  function rutnat() {
    const s = C.GRID_STEG;
    const lats = [];
    for (let lat = 90 - s / 2; lat > -90; lat -= s) lats.push(lat);
    const lons = [];
    for (let lon = -180; lon < 180; lon += s) lons.push(lon);
    return { lats, lons };
  }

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

  async function hamtaDirekt() {
    const sparr = las(SPARR);
    if (sparr && sparr.till > Date.now()) throw sparrFel(sparr.till);
    const { lats, lons } = rutnat();
    const punkter = [];
    for (const lat of lats) for (const lon of lons) punkter.push({ lat, lon });
    const temp = await hamtaPunkter(punkter.concat(C.STADER));
    const v = lats.map((_, i) => lons.map((_, j) => temp[i * lons.length + j]));
    const stader = C.STADER.map((s, k) => Object.assign({}, s, { t: temp[punkter.length + k] }));
    const grid = { lats, lons, v };
    // Direkthämtningen har bara temperatur – vind och nederbörd kräver väderfilen
    const data = { kalla: 'direkt', tid: Date.now(), grid, lager: { temp: grid }, stader };
    spara(DIREKT, data);
    try { localStorage.removeItem(SPARR); } catch (e) { /* ignorera */ }
    return data;
  }

  // ---------- Gemensamt ----------

  // Senaste data som finns sparad, även om den är gammal
  function sparad() {
    const f = lasFil();
    const d = las(DIREKT);
    let basta = null;
    if (f && f.fil && f.fil.timmar) {
      // Använd senaste timmen som inte ligger i framtiden (eller första om allt är framåt)
      const nu = Date.now();
      const tim = f.fil.timmar.filter((t) => t <= nu);
      const t = tim.length ? tim[tim.length - 1] : f.fil.timmar[0];
      basta = franFil(f.fil, t);
    }
    if (d && (!basta || d.tid > basta.tid)) basta = d;
    return basta;
  }

  let pagaende = null;

  async function hamtaNytt(tvinga) {
    const nu = Date.now();
    const f = lasFil();
    const filAlder = f ? nu - f.hamtad : Infinity;
    const filVy = f ? franFil(f.fil, nu) : null;

    // Sparad fil räcker: färsk nog och täcker timmen nu
    const maxFil = tvinga ? 60000 : C.FIL_MIN * 60000;
    if (filVy && filAlder < maxFil) return filVy;

    let felFil = null;
    try {
      const vy = franFil(await hamtaFil(), Date.now());
      if (vy) return vy;
      felFil = new Error('Väderfilen är för gammal');
    } catch (e) { felFil = e; }

    // Filen gick inte att hämta men den sparade täcker timmen nu: visa den (med varning),
    // ingen anledning att belasta Open-Meteo.
    if (filVy) throw felFil;

    // Sparad direktdata räcker. Filen provas alltid först (den kostar inga anrop), så att
    // vind och nederbörd kommer tillbaka så fort filen är färsk igen.
    const d = las(DIREKT);
    const maxDirekt = tvinga ? 60000 : C.CACHE_MIN * 60000;
    if (d && nu - d.tid < maxDirekt) return d;

    console.warn('Väderfilen kunde inte användas, frågar Open-Meteo direkt:', felFil.message);
    return hamtaDirekt();
  }

  // Returnerar { kalla, tid, grid: {lats, lons, v}, stader: [{namn, lat, lon, t}], gammal, sparr }
  async function hamta(tvinga) {
    if (!pagaende) pagaende = hamtaNytt(tvinga).finally(() => { pagaende = null; });
    try {
      return Object.assign({}, await pagaende, { gammal: false });
    } catch (e) {
      const s = sparad();
      if (s) return Object.assign({}, s, { gammal: true, fel: e.message, sparr: e.till });
      throw e;
    }
  }

  // För plats.js: samma spärr och samma sparade fil
  function sparrTill() {
    const s = las(SPARR);
    return s && s.till > Date.now() ? s.till : null;
  }
  function sparadFil() {
    const f = lasFil();
    return f && f.fil ? f.fil : null;
  }

  return { hamta, rutnat, franFil, sparrTill, lasSparr, sparadFil };
})();
