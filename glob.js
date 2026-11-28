// 3D-globen (globe.gl). Går det inte att visa WebGL fortsätter appen ändå med siffrorna.
window.GlobVy = (function () {
  const C = window.GlobConfig;
  const LAND = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json';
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
          // Tryck på en etikett öppnar vädret där
          e.addEventListener('click', (ev) => { ev.stopPropagation(); if (vidKlick) vidKlick(d.lat, d.lon); });
          d.el = e;
          schemalagRensa();
          return e;
        })
        .onGlobeClick((p) => klick(p))
        .onPolygonClick((_, __, p) => klick(p))
        .pointOfView(startVy(), 0);

      const ctl = glob.controls();
      ctl.addEventListener('change', schemalagRensa);
      ctl.autoRotate = true;
      ctl.autoRotateSpeed = 0.35;
      ctl.enableDamping = true;
      // Sluta snurra av sig själv när man rör globen
      el.addEventListener('pointerdown', () => { ctl.autoRotate = false; }, { passive: true });

      // Begränsa upplösningen så att globen inte drar onödigt mycket batteri
      glob.renderer().setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      storlek();
      window.addEventListener('resize', storlek);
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

  function klick(p) {
    if (p && typeof p.lat === 'number' && vidKlick) vidKlick(p.lat, p.lng);
  }

  function ritaElement() {
    if (!glob) return;
    glob.htmlElementsData(nal ? etiketter.concat([{ nal: true, lat: nal.lat, lon: nal.lon }]) : etiketter);
  }

  // sol: subsolär punkt för dag/natt, eller null
  function visa(data, nyaEtiketter, lager, sol) {
    if (!glob) return;
    const grid = (data.lager && data.lager[lager]) || data.grid;
    glob.globeImageUrl(window.GlobFarg.textur(grid, 1024, data.lager && data.lager[lager] ? lager : 'temp', sol || null));
    etiketter = nyaEtiketter;
    ritaElement();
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
    glob.pointOfView({ lat: Math.max(-85, lat - (forskjut ? 18 : 0)), lng: lon, altitude: 1.8 }, 1200);
    setTimeout(schemalagRensa, 1250);
  }

  // Pausa ritandet när appen inte syns (sparar batteri)
  function pausa() { if (glob) glob.pauseAnimation(); }
  function fortsatt() { if (glob) { glob.resumeAnimation(); schemalagRensa(); } }

  return { init, visa, flygTill, markera, pausa, fortsatt, finns: () => !!glob, vidKlick: (fn) => { vidKlick = fn; } };
})();
