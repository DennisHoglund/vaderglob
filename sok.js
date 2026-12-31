// Sök efter en plats: förstoringsglaset uppe till höger.
//
// 1. Städerna i config.js söks direkt i telefonen – fungerar även utan nät.
// 2. Från två tecken frågas dessutom Open-Meteos platssökning, som har orter i hela världen.
//    Frågan skickas först när man har slutat skriva, och aldrig under en spärr (429).
window.GlobSok = (function () {
  const C = window.GlobConfig;
  const $ = (s) => document.querySelector(s);
  const NYCKEL = 'vaderglob-sok';
  const VANTA = 350;       // ms utan tangenttryck innan servern frågas
  const MAX_SENASTE = 5;

  let nr = 0;              // ökar för varje ny sökning så att gamla svar kastas
  let timer = null;
  let traffar = [];

  // Gemener utan accenter: "Malmö" hittas med "malmo"
  function enkel(s) {
    return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'o').replace(/æ/g, 'ae').trim();
  }

  function sokStader(text) {
    const q = enkel(text);
    if (!q) return [];
    const borjar = (s) => enkel(s.namn).startsWith(q);
    return C.STADER
      .filter((s) => borjar(s) || enkel(s.namn).split(/[\s-]+/).some((ord) => ord.startsWith(q)))
      .sort((a, b) => borjar(b) - borjar(a))
      .slice(0, 5)
      .map((s) => ({ namn: s.namn, lat: s.lat, lon: s.lon, omrade: '' }));
  }

  function land(r) {
    try { return new Intl.DisplayNames(['sv'], { type: 'region' }).of(r.country_code) || r.country || ''; }
    catch (e) { return r.country || ''; }
  }

  async function sokServer(text) {
    const res = await fetch(C.SOK_API + '?name=' + encodeURIComponent(text) + '&count=8&language=sv&format=json');
    if (res.status === 429) { await window.GlobData.lasSparr(res); return null; }
    if (!res.ok) throw new Error('Platssökningen svarade ' + res.status);
    const d = await res.json();
    return (d.results || []).map((r) => ({
      namn: r.name, lat: r.latitude, lon: r.longitude,
      omrade: [r.admin1, land(r)].filter((x, i, a) => x && a.indexOf(x) === i).join(', ')
    }));
  }

  // Samma ort från telefonen och servern visas en gång. Serverns område (län, land) följer med.
  function slaIhop(egna, server) {
    const samma = (a, b) => Math.abs(a.lat - b.lat) < 0.3 && Math.abs(a.lon - b.lon) < 0.5;
    const ut = egna.map((e) => {
      const s = server.find((x) => samma(e, x));
      return s ? Object.assign({}, e, { omrade: s.omrade }) : e;
    });
    return ut.concat(server.filter((s) => !egna.some((e) => samma(e, s))));
  }

  function lasSenaste() {
    try {
      const l = JSON.parse(localStorage.getItem(NYCKEL) || '[]');
      return Array.isArray(l) ? l.filter((o) => o && typeof o.namn === 'string' && typeof o.lat === 'number' && typeof o.lon === 'number') : [];
    } catch (e) { return []; }
  }

  function sparaSenaste(o) {
    const l = [o].concat(lasSenaste().filter((x) => x.lat !== o.lat || x.lon !== o.lon)).slice(0, MAX_SENASTE);
    try { localStorage.setItem(NYCKEL, JSON.stringify(l)); } catch (e) { /* ignorera */ }
  }

  function rita(lista, info) {
    traffar = lista;
    const ul = $('#sok-traffar');
    ul.innerHTML = '';
    for (const o of lista) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'traff';
      const namn = document.createElement('span');
      namn.textContent = o.namn;
      b.append(namn);
      if (o.omrade) {
        const omr = document.createElement('span');
        omr.className = 'liten';
        omr.textContent = o.omrade;
        b.append(omr);
      }
      b.addEventListener('click', () => valj(o));
      li.append(b);
      ul.append(li);
    }
    $('#sok-info').textContent = info;
  }

  function andrad() {
    const min = ++nr;
    clearTimeout(timer);
    const text = $('#sok-falt').value.trim();
    if (!text) {
      const senaste = lasSenaste();
      rita(senaste, senaste.length ? 'Senaste sökningar' : 'Sök på en ort var som helst i världen');
      return;
    }
    const egna = sokStader(text);
    if (text.length < 2) { rita(egna, ''); return; }
    if (window.GlobData.sparrTill()) { rita(egna, 'Väderservern är upptagen – söker bara bland globens städer'); return; }
    rita(egna, 'Söker…');
    timer = setTimeout(async () => {
      let server = null, info = '';
      try {
        server = await sokServer(text);
        if (!server) info = 'Väderservern är upptagen – söker bara bland globens städer';
      } catch (e) {
        info = 'Ingen kontakt med platssökningen – söker bara bland globens städer';
      }
      if (min !== nr) return;
      const alla = slaIhop(egna, server || []);
      rita(alla, info || (alla.length ? '' : 'Ingen ort hittades. Kontrollera stavningen.'));
    }, VANTA);
  }

  function valj(o) {
    sparaSenaste(o);
    stang();
    window.GlobPlats.oppnaOrt(o);
  }

  function oppna() {
    window.GlobPlats.stang();
    $('#sokruta').hidden = false;
    $('#sok-falt').value = '';
    andrad();
    // Måste ske direkt i trycket, annars visar iPhone inget tangentbord
    $('#sok-falt').focus();
  }

  function stang() {
    nr++;
    clearTimeout(timer);
    $('#sok-falt').blur();
    $('#sokruta').hidden = true;
  }

  function init() {
    $('#sok').addEventListener('click', oppna);
    $('#sok-stang').addEventListener('click', () => { stang(); $('#sok').focus(); });
    $('#sok-falt').addEventListener('input', andrad);
    $('#sokruta').addEventListener('keydown', (e) => { if (e.key === 'Escape') { stang(); $('#sok').focus(); } });
    // Sök-knappen på tangentbordet väljer första träffen
    $('#sok-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if ($('#sok-falt').value.trim() && traffar.length) valj(traffar[0]);
      else $('#sok-falt').blur();
    });
  }

  return { init };
})();
