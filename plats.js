// Tryck på en plats: ark med vädret där.
//
// 1. Direkt visas värden ur väderfilen (interpolerade ur rutnätet) – fungerar även utan nät.
// 2. Sedan hämtas detaljer för just den platsen från Open-Meteo: ett anrop (en plats) per tryck.
//    Under en spärr (429) frågas inte servern.
window.GlobPlats = (function () {
  const C = window.GlobConfig;
  const $ = (s) => document.querySelector(s);
  const TIMME = 3600000;

  const VADER = {
    0: 'Klart', 1: 'Mestadels klart', 2: 'Halvklart', 3: 'Mulet',
    45: 'Dimma', 48: 'Dimma med rimfrost',
    51: 'Lätt duggregn', 53: 'Duggregn', 55: 'Kraftigt duggregn', 56: 'Underkylt duggregn', 57: 'Underkylt duggregn',
    61: 'Lätt regn', 63: 'Regn', 65: 'Kraftigt regn', 66: 'Underkylt regn', 67: 'Kraftigt underkylt regn',
    71: 'Lätt snöfall', 73: 'Snöfall', 75: 'Kraftigt snöfall', 77: 'Snökorn',
    80: 'Regnskurar', 81: 'Regnskurar', 82: 'Kraftiga regnskurar', 85: 'Snöbyar', 86: 'Kraftiga snöbyar',
    95: 'Åska', 96: 'Åska med hagel', 99: 'Åska med hagel'
  };
  const RIKTNING = ['N', 'NO', 'O', 'SO', 'S', 'SV', 'V', 'NV'];

  function grader(t) {
    if (t == null || isNaN(t)) return '–';
    const r = Math.round(t);
    return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r) + '°';
  }
  const tal = (x, d) => (x == null || isNaN(x) ? '–' : x.toFixed(d).replace('.', ','));
  const riktning = (g) => (g == null ? '' : 'från ' + RIKTNING[Math.round(((g % 360) + 360) % 360 / 45) % 8]);

  function koordinater(lat, lon) {
    return Math.abs(lat).toFixed(1).replace('.', ',') + '° ' + (lat >= 0 ? 'N' : 'S') + ' · ' +
      Math.abs(lon).toFixed(1).replace('.', ',') + '° ' + (lon >= 0 ? 'Ö' : 'V');
  }

  function avstand(a, b) {
    const r = Math.PI / 180;
    const x = Math.sin((b.lat - a.lat) * r / 2) ** 2 +
      Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(x));
  }

  // Namn: närmaste stad om den ligger inom 150 km, annars koordinaterna
  function namnge(lat, lon) {
    let narmast = null, km = Infinity;
    for (const s of C.STADER) {
      const d = avstand({ lat, lon }, s);
      if (d < km) { km = d; narmast = s; }
    }
    if (km <= 150) return { namn: narmast.namn, under: koordinater(lat, lon) };
    return {
      namn: koordinater(lat, lon),
      under: km < 2500 ? 'Närmast: ' + narmast.namn + ' (' + Math.round(km / 10) * 10 + ' km)' : 'Långt från närmaste stad'
    };
  }

  // Värden ur väderfilen för en punkt: temperatur interpolerad, vind/regn interpolerat, riktning närmaste punkt
  // Tiden från tidsreglaget: { ms, text }, eller null = nu
  let tid = null;
  function sattTid(ms, text) { tid = ms ? { ms, text } : null; }

  function franFil(lat, lon) {
    const fil = window.GlobData.sparadFil();
    if (!fil) return null;
    const nu = tid ? tid.ms : Date.now();
    let h = -1;
    for (let k = 0; k < fil.timmar.length; k++) if (fil.timmar[k] <= nu) h = k;
    if (h < 0 || nu - fil.timmar[h] > TIMME) return null;
    const nLon = fil.lons.length;
    const grid = (falt, k) => ({ lats: fil.lats, lons: fil.lons, v: fil.lats.map((_, i) => fil.grid[falt][k].slice(i * nLon, (i + 1) * nLon)) });
    const varde = (falt, k) => window.GlobFarg.varde(grid(falt, k), lat, lon);
    const i = Math.max(0, Math.min(fil.lats.length - 1, Math.round((fil.lats[0] - lat) / fil.steg)));
    const j = ((Math.round((lon - fil.lons[0]) / fil.steg) % nLon) + nLon) % nLon;
    const timmar = [];
    for (let k = h + 1; k < fil.timmar.length && timmar.length < 6; k++) timmar.push({ tid: fil.timmar[k], t: varde('temp', k) });
    return {
      kalla: 'fil',
      t: varde('temp', h), vind: varde('vind', h), vindr: fil.grid.vindr[h][i * nLon + j], regn: varde('regn', h),
      byar: fil.grid.byar ? varde('byar', h) : null,
      timmar, offset: null
    };
  }

  async function hamtaDetalj(lat, lon) {
    if (window.GlobData.sparrTill()) return null;
    const vid = tid && tid.ms;
    const falt = 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m';
    // Framåt i tiden: samma uppgifter timvis, fram till vald timme och sex timmar till
    const url = C.API + '?latitude=' + lat.toFixed(2) + '&longitude=' + lon.toFixed(2) +
      (vid ? '&hourly=' + falt + '&forecast_hours=' + (Math.ceil((vid - Date.now()) / TIMME) + 8)
        : '&current=' + falt + '&hourly=temperature_2m&forecast_hours=7') +
      '&wind_speed_unit=ms&timezone=auto&timeformat=unixtime';
    const res = await fetch(url);
    if (res.status === 429) { await window.GlobData.lasSparr(res); return null; }
    if (!res.ok) throw new Error('Open-Meteo svarade ' + res.status);
    const d = await res.json();
    let c = d.current || {};
    if (vid) {
      const k = d.hourly.time.indexOf(vid / 1000);
      if (k < 0) throw new Error('Timmen saknas i svaret');
      c = {};
      for (const f of falt.split(',')) c[f] = d.hourly[f][k];
    }
    const nu = vid || Date.now();
    const timmar = (d.hourly && d.hourly.time ? d.hourly.time : [])
      .map((t, k) => ({ tid: t * 1000, t: d.hourly.temperature_2m[k] }))
      .filter((x) => x.tid > nu).slice(0, 6);
    return {
      kalla: 'direkt',
      t: c.temperature_2m, kanns: c.apparent_temperature, fukt: c.relative_humidity_2m, regn: c.precipitation,
      kod: c.weather_code, vind: c.wind_speed_10m, vindr: c.wind_direction_10m, byar: c.wind_gusts_10m,
      timmar, offset: typeof d.utc_offset_seconds === 'number' ? d.utc_offset_seconds : null
    };
  }

  // Klockslag på platsen (om tidszonen är känd), annars svensk tid
  function klocka(ms, offset) {
    if (offset == null) return new Date(ms).toLocaleTimeString('sv-SE', { hour: '2-digit' });
    const d = new Date(ms + offset * 1000);
    return String(d.getUTCHours()).padStart(2, '0');
  }

  function rita(v) {
    const nu = tid ? tid.ms : Date.now();
    $('#plats-temp').textContent = grader(v.t);
    $('#plats-beskr').textContent = v.kod != null && VADER[v.kod] ? VADER[v.kod] : (v.kalla === 'fil' ? 'Hämtar detaljer…' : '');
    $('#plats-kanns').textContent = v.kanns != null ? 'Känns som ' + grader(v.kanns) : '';
    $('#plats-vind').textContent = v.vind == null ? '–' : tal(v.vind, 0) + ' m/s';
    $('#plats-byar').textContent = v.byar == null ? '' : 'byar ' + tal(v.byar, 0) + ' m/s';
    $('#plats-vindr').textContent = riktning(v.vindr);
    $('#plats-regn').textContent = v.regn == null ? '–' : tal(v.regn, 1) + ' mm';
    $('#plats-fukt').textContent = v.fukt == null ? '–' : Math.round(v.fukt) + ' %';
    $('#plats-lokal').textContent = v.offset != null ? 'Lokal tid ' + klocka(nu, v.offset) + ':' +
      String(new Date(nu + v.offset * 1000).getUTCMinutes()).padStart(2, '0') : '';

    const rad = $('#plats-timmar');
    rad.innerHTML = '';
    for (const x of v.timmar) {
      const cell = document.createElement('div');
      cell.className = 'timme';
      const kl = document.createElement('span');
      kl.className = 'kl';
      kl.textContent = klocka(x.tid, v.offset);
      const stapel = document.createElement('div');
      stapel.className = 'stapel';
      stapel.style.background = window.GlobFarg.css(x.t);
      const t = document.createElement('span');
      t.className = 'tt';
      t.textContent = grader(x.t);
      cell.append(kl, stapel, t);
      rad.append(cell);
    }
    $('#plats-timrad').hidden = !v.timmar.length;
  }

  let senaste = 0;

  // Bläddring mellan orter med samma värde: { orter, i, rubrik }, eller null
  let lista = null;

  function ritaBladdra() {
    const flera = !!lista && lista.orter.length > 1;
    $('#plats-bladdra').hidden = !flera;
    $('#plats-antal').textContent = flera ? lista.rubrik + ' · ' + (lista.i + 1) + ' av ' + lista.orter.length : '';
  }

  function visaOrt(i) {
    const n = lista.orter.length;
    lista.i = (i + n) % n;
    const o = lista.orter[lista.i];
    window.GlobVy.flygTill(o.lat, o.lon, true);
    return visaPlats(o.lat, o.lon);
  }

  // Från korten: flyg till första orten, bläddra till de andra med pilarna
  function oppnaLista(orter, rubrik) {
    lista = { orter, i: 0, rubrik };
    return visaOrt(0);
  }

  function oppna(lat, lon) {
    lista = null;
    return visaPlats(lat, lon);
  }

  // Från sökningen: ort = { namn, omrade, lat, lon }. Ortens eget namn visas, inte närmaste stad på globen.
  function oppnaOrt(ort) {
    lista = null;
    window.GlobVy.flygTill(ort.lat, ort.lon, true);
    return visaPlats(ort.lat, ort.lon, { namn: ort.namn, under: ort.omrade || koordinater(ort.lat, ort.lon) });
  }

  async function visaPlats(lat, lon, rubrik) {
    ritaBladdra();
    const nr = ++senaste;
    const n = rubrik || namnge(lat, lon);
    $('#plats-namn').textContent = n.namn;
    $('#plats-under').textContent = (tid ? 'Prognos ' + tid.text + ' · ' : '') + n.under;
    $('#plats-kalla').textContent = '';
    window.GlobVy.markera(lat, lon);

    const ark = $('#plats');
    ark.hidden = false;
    requestAnimationFrame(() => ark.classList.add('oppen'));
    document.body.dataset.plats = 'oppen';

    const fil = franFil(lat, lon);
    if (fil) rita(fil);
    else rita({ timmar: [] });

    try {
      const detalj = await hamtaDetalj(lat, lon);
      if (nr !== senaste) return;
      if (detalj) {
        rita(detalj);
        $('#plats-kalla').textContent = 'data: Open-Meteo';
      } else {
        $('#plats-beskr').textContent = '';
        $('#plats-kalla').textContent = fil ? 'Från väderfilen – väderservern är upptagen just nu' : 'Väderservern är upptagen just nu. Försök igen om en stund.';
      }
    } catch (e) {
      if (nr !== senaste) return;
      $('#plats-beskr').textContent = '';
      $('#plats-kalla').textContent = fil ? 'Från väderfilen – detaljer kräver nät' : 'Kunde inte hämta vädret här. Kontrollera nätet.';
    }
    document.body.dataset.platsKlar = String(nr);
  }

  function stang() {
    senaste++;
    const ark = $('#plats');
    ark.classList.remove('oppen');
    delete document.body.dataset.plats;
    window.GlobVy.markera(null);
    setTimeout(() => { if (!ark.classList.contains('oppen')) ark.hidden = true; }, 250);
  }

  function init() {
    $('#plats-stang').addEventListener('click', stang);
    $('#plats-forra').addEventListener('click', () => { if (lista) visaOrt(lista.i - 1); });
    $('#plats-nasta').addEventListener('click', () => { if (lista) visaOrt(lista.i + 1); });
    window.GlobVy.vidKlick((lat, lon) => oppna(lat, lon));
  }

  return { init, sattTid, oppna, oppnaLista, oppnaOrt, stang, namnge };
})();
