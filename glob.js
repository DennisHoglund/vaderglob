// 3D-globen (globe.gl). Går det inte att visa WebGL fortsätter appen ändå med siffrorna.
window.GlobVy = (function () {
  const C = window.GlobConfig;
  const LAND = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json';
  // Kamerans höjd över ytan, i globradier
  const MIN_HOJD = 0.08;
  const MAX_HOJD = 5;
  const ORT_HOJD = 0.6;    // så nära flyger globen när man väljer en ort
  let glob = null;
  let el = null;
  let etiketter = [];
  let nal = null;          // vald plats { lat, lon }
  let vidKlick = null;     // anropas med (lat, lon) när man trycker på globen

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function storlek() {
    if (!glob || !el) return;
    glob.width(el.clientWidth).height(el.clientHeight);
  }

  // Backa kameran på smala, höga ytor så att hela globen får plats
  function startVy() {
    const w = el.clientWidth || 1, h = el.clientHeight || 1;
    return Object.assign({}, C.START_VY, { altitude: C.START_VY.altitude * Math.max(1, Math.sqrt(h / w)) });
  }

  function init(container) {
    el = container;
    try {
      if (typeof window.Globe !== 'function') throw new Error('globe.gl laddades inte');
      glob = window.Globe({ animateIn: true })(el)
        .backgroundColor('rgba(0,0,0,0)')
        .showAtmosphere(true)
        .atmosphereColor('#4aa3ff')
        .atmosphereAltitude(0.18)
        .showGraticules(true)
        .polygonCapColor(() => 'rgba(0,0,0,0)')
        .polygonSideColor(() => 'rgba(0,0,0,0)')
        .polygonStrokeColor(() => 'rgba(8,12,22,0.6)')
        .polygonAltitude(0.004)
        .htmlLat((d) => d.lat)
        .htmlLng((d) => d.lon)
        .htmlAltitude(0.01)
        .htmlElement((d) => {
          const e = document.createElement('div');
          if (d.nal) {
            e.className = 'nal';
            e.innerHTML = '<span></span>';
            return e;
          }
          e.className = 'etikett' + (d.viktig ? ' viktig' : '');
          e.innerHTML = '<span class="prick"></span><span class="namn">' + esc(d.namn) + '</span>' +
            '<span class="temp"' + (d.farg ? ' style="color:' + d.farg + '"' : '') + '>' + esc(d.text) + '</span>';
          e.style.visibility = 'hidden'; // rensa() bestämmer vilka som syns
          d.el = e;
          schemalagRensa();
          return e;
        })
        .onGlobeClick((p) => klick(p))
        .onPolygonClick((_, __, p) => klick(p))
        .pointOfView(startVy(), 0);

      const ctl = glob.controls();
      ctl.addEventListener('change', schemalagRensa);
      const test = window.VADERGLOB_TEST || {};
      ctl.autoRotate = !test.latt3D;
      ctl.autoRotateSpeed = 0.35;
      ctl.enableDamping = true;
      ctl.zoomToCursor = false;   // zooma rakt in, annars glider globen i sidled när man nyper
      ctl.minDistance = glob.getGlobeRadius() * (1 + MIN_HOJD);
      ctl.maxDistance = glob.getGlobeRadius() * (1 + MAX_HOJD);
      kopplaFingrar(ctl);
      // Sluta snurra av sig själv när man rör globen
      el.addEventListener('pointerdown', () => { ctl.autoRotate = false; }, { passive: true });

      // Begränsa upplösningen så att globen inte drar onödigt mycket batteri
      glob.renderer().setPixelRatio(test.latt3D ? 0.25 : Math.min(window.devicePixelRatio || 1, 2));
      storlek();
      window.addEventListener('resize', storlek);
      // Korten är en rad högre i vindlagret, så globens yta kan ändras utan att fönstret gör det
      if (window.ResizeObserver) new ResizeObserver(storlek).observe(el);
      laddaLand();
      // I testerna ritas WebGL i mjukvara och tar hela processorn: där pausas globen
      // och ritas bara när en skärmdump tas.
      if (window.VADERGLOB_TEST && window.VADERGLOB_TEST.pausaGlob) glob.pauseAnimation();
      return true;
    } catch (e) {
      console.warn('Globen kunde inte visas:', e);
      glob = null;
      el.classList.add('ingen-glob');
      el.innerHTML = '<p class="glob-fel">3D-globen kunde inte visas på den här enheten.</p>';
      return false;
    }
  }

  async function laddaLand() {
    try {
      if (!window.topojson) return;
      const res = await fetch(LAND);
      const world = await res.json();
      glob.polygonsData(window.topojson.feature(world, world.objects.countries).features);
    } catch (e) { /* landkonturer är bara pynt */ }
  }

  // ---------- Etiketter som inte krockar ----------
  // Etiketterna går igenom i prioritetsordning. En etikett visas om platsen är på globens framsida
  // och rutan inte överlappar en etikett som redan visas. Zoomar man in får fler plats.
  const MAX_SYNLIGA = 40;
  let rensaVantar = false;
  let senastRensad = 0;

  function schemalagRensa() {
    if (rensaVantar) return;
    rensaVantar = true;
    const vanta = Math.max(0, 120 - (Date.now() - senastRensad));
    setTimeout(() => requestAnimationFrame(() => { rensaVantar = false; senastRensad = Date.now(); rensa(); }), vanta);
  }

  function vinkel(lat1, lon1, lat2, lon2) {
    const r = Math.PI / 180;
    const c = Math.sin(lat1 * r) * Math.sin(lat2 * r) + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lon2 - lon1) * r);
    return Math.acos(Math.max(-1, Math.min(1, c))) / r;
  }

  function rensa() {
    if (!glob) return;
    const pov = glob.pointOfView();
    // Horisonten sett från kameran (globens radie = 1, höjd i radier), med lite marginal
    const horisont = Math.acos(1 / (1 + pov.altitude)) * 180 / Math.PI - 4;
    const placerade = [];
    let antal = 0;
    for (const d of etiketter.slice().sort((a, b) => a.prio - b.prio)) {
      if (!d.el) continue;
      let syns = antal < MAX_SYNLIGA && vinkel(pov.lat, pov.lng, d.lat, d.lon) < horisont;
      if (syns) {
        const p = glob.getScreenCoords(d.lat, d.lon, 0.01);
        const w = d.el.offsetWidth || 90, h = d.el.offsetHeight || 22;
        const ruta = { x1: p.x - 8, y1: p.y - h / 2 - 2, x2: p.x - 8 + w + 4, y2: p.y + h / 2 + 2 };
        syns = !placerade.some((r) => ruta.x1 < r.x2 && ruta.x2 > r.x1 && ruta.y1 < r.y2 && ruta.y2 > r.y1);
        if (syns) placerade.push(ruta);
      }
      d.el.style.visibility = syns ? 'visible' : 'hidden';
      d.el.dataset.syns = syns ? 'ja' : 'nej';
      if (syns) antal++;
    }
  }

  // ---------- Fingrar ----------
  // Etiketterna tar inte emot tryck själva (pointer-events: none). Annars missar globen fingrar som
  // hamnar på en etikett, och en nypning tolkas som ett drag med ett finger: globen vrids i stället för att zooma.
  const fingrar = new Set();
  let nyper = false;            // sant från andra fingret tills alla har lyfts
  let tryck = null;             // { x, y, tid } för ett möjligt tryck med ett finger
  let tryckPaGlob = false;      // senaste gesten var ett rent tryck, och inte på en etikett
  let flygerTill = 0;           // klockslag när pågående flygning är framme

  function etikettVid(x, y) {
    return etiketter.find((d) => {
      if (!d.el || d.el.dataset.syns !== 'ja') return false;
      const r = d.el.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top - 6 && y <= r.bottom + 6;
    });
  }

  function kopplaFingrar(ctl) {
    // globe.gl räknar om farten vid varje rörelse. Efter en nypning ska ett kvarvarande finger inte vrida globen.
    const stoppaVridning = () => { if (nyper) ctl.rotateSpeed = 0; };
    ctl.addEventListener('change', stoppaVridning);

    el.addEventListener('pointerdown', (e) => {
      fingrar.add(e.pointerId);
      tryckPaGlob = false;
      // Avbryt en pågående flygning, annars drar den och fingrarna åt olika håll
      if (Date.now() < flygerTill) { flygerTill = 0; glob.pointOfView(glob.pointOfView(), 0); }
      if (fingrar.size === 1) {
        tryck = { x: e.clientX, y: e.clientY, tid: e.timeStamp };
      } else {
        tryck = null;
        nyper = true;
        stoppaVridning();
      }
    }, { capture: true, passive: true });

    const upp = (e) => {
      if (!fingrar.delete(e.pointerId)) return;
      const t = tryck;
      tryck = null;
      if (!fingrar.size && nyper) {
        nyper = false;
        ctl.rotateSpeed = glob.pointOfView().altitude * 0.3; // samma som globe.gl
      }
      if (!t || e.type !== 'pointerup' || e.timeStamp - t.tid > 600 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 10) return;
      const d = etikettVid(e.clientX, e.clientY);
      if (!d) tryckPaGlob = true;
      else if (vidKlick) vidKlick(d.lat, d.lon);
    };
    window.addEventListener('pointerup', upp, true);
    window.addEventListener('pointercancel', upp, true);
  }

  function klick(p) {
    // globe.gl kan räkna en nypning eller ett drag som ett tryck när telefonen går långsamt
    if (!tryckPaGlob) return;
    tryckPaGlob = false;
    if (p && typeof p.lat === 'number' && vidKlick) vidKlick(p.lat, p.lng);
  }

  function ritaElement() {
    if (!glob) return;
    glob.htmlElementsData(nal ? etiketter.concat([{ nal: true, lat: nal.lat, lon: nal.lon }]) : etiketter);
  }

  // Samma orter som förut: uppdatera texten i stället för att skapa om alla etiketter (annars blinkar de)
  function uppdateraEtiketter(nya) {
    if (nya.length !== etiketter.length || !nya.every((n, i) => n.namn === etiketter[i].namn && etiketter[i].el)) return false;
    nya.forEach((n, i) => {
      const d = Object.assign(etiketter[i], n);
      d.el.classList.toggle('viktig', d.viktig);
      const t = d.el.querySelector('.temp');
      t.textContent = d.text;
      t.style.color = d.farg || '';
    });
    return true;
  }

  // sol: subsolär punkt för dag/natt, eller null. snabb: låg upplösning medan tidsreglaget rör sig.
  function visa(data, nyaEtiketter, lager, sol, snabb) {
    if (!glob) return;
    const grid = (data.lager && data.lager[lager]) || data.grid;
    const forra = glob.globeMaterial().map;
    glob.globeImageUrl(window.GlobFarg.textur(grid, snabb ? 256 : 1024, data.lager && data.lager[lager] ? lager : 'temp', sol || null));
    // Släpp den gamla kartbilden ur grafikminnet när den nya har laddats
    if (forra) setTimeout(() => { if (glob.globeMaterial().map !== forra) forra.dispose(); }, 2000);
    if (!uppdateraEtiketter(nyaEtiketter)) {
      etiketter = nyaEtiketter;
      ritaElement();
    }
    schemalagRensa();
  }

  function markera(lat, lon) {
    nal = lat == null ? null : { lat, lon };
    ritaElement();
  }

  // forskjut: titta lite söder om platsen så att den hamnar ovanför arket som täcker nedre halvan
  function flygTill(lat, lon, forskjut) {
    if (!glob) return;
    glob.controls().autoRotate = false;
    // Är man redan närmare behålls zoomen
    const hojd = Math.min(ORT_HOJD, Math.max(0.15, glob.pointOfView().altitude));
    glob.pointOfView({ lat: Math.max(-85, lat - (forskjut ? 10 * hojd : 0)), lng: lon, altitude: hojd }, 1200);
    flygerTill = Date.now() + 1200;
    setTimeout(schemalagRensa, 1250);
  }

  // Pausa ritandet när appen inte syns (sparar batteri)
  function pausa() { if (glob) glob.pauseAnimation(); }
  function fortsatt() { if (glob) { glob.resumeAnimation(); schemalagRensa(); } }

  return { init, visa, flygTill, markera, pausa, fortsatt, finns: () => !!glob, vy: () => (glob ? glob.pointOfView() : null), vidKlick: (fn) => { vidKlick = fn; } };
})();
