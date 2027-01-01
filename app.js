// Väderglob – startar appen och kopplar ihop data, färger och glob
(function () {
  const C = window.GlobConfig;
  const $ = (s) => document.querySelector(s);

  // ---------- Tema (Auto/Ljust/Mörkt) ----------
  const TEMAN = ['auto', 'ljust', 'mork'];
  const TEMA_TEXT = { auto: 'Tema: auto', ljust: 'Tema: ljust', mork: 'Tema: mörkt' };
  function lasTema() { try { return localStorage.getItem('vaderglob-tema') || 'auto'; } catch (e) { return 'auto'; } }
  function sattTema(t) {
    if (t === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t === 'mork' ? 'dark' : 'light');
    $('#tema').setAttribute('aria-label', TEMA_TEXT[t]);
    $('#tema').dataset.tema = t;
    try { localStorage.setItem('vaderglob-tema', t); } catch (e) { /* ignorera */ }
  }

  // ---------- Visning ----------
  function klocka(ms) {
    return new Date(ms).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
  }

  // ---------- Lager (Temperatur / Vind / Nederbörd) ----------
  const F = window.GlobFarg;
  const LAGER = ['temp', 'vind', 'regn'];
  const FALT = { temp: 't', vind: 'by', regn: 'regn' }; // vindlagret visar byar
  const ENHET = { temp: 'Temperatur i °C', vind: 'Vindbyar i m/s', regn: 'Nederbörd i mm per timme' };
  let lager = (() => { try { const l = localStorage.getItem('vaderglob-lager'); return LAGER.includes(l) ? l : 'temp'; } catch (e) { return 'temp'; } })();
  let senasteData = null;

  // ---------- Dag/natt ----------
  let dagNatt = (() => { try { return localStorage.getItem('vaderglob-dagnatt') !== 'av'; } catch (e) { return true; } })();
  function ritaDagNattKnapp() {
    const b = $('#dagnatt');
    b.setAttribute('aria-pressed', String(dagNatt));
    b.setAttribute('aria-label', dagNatt ? 'Dag och natt: på' : 'Dag och natt: av');
    document.body.dataset.dagnatt = dagNatt ? 'pa' : 'av';
  }

  // Alla orter som visar samma värde som ytterligheten (avrundat, som på kortet).
  // Exakt värde avgör ordningen, vid helt lika värden städernas ordning i config.js.
  function delar(orter, ytter, falt, l) {
    const text = F.format(ytter[falt], l);
    const skillnad = (s) => Math.abs(s[falt] - ytter[falt]);
    return orter.filter((s) => F.format(s[falt], l) === text).sort((a, b) => skillnad(a) - skillnad(b));
  }

  // orter: de som delar på värdet. Tomt = kortet går inte att trycka på.
  // under: förklaring under värdet, t.ex. medelvinden
  function sattKort(id, rubrik, varde, namn, klass, orter, under) {
    $('#' + id + '-rubrik').textContent = rubrik;
    const v = $('#' + id + '-temp');
    v.textContent = varde;
    v.className = 'stor ' + klass;
    $('#' + id + '-namn').textContent = namn;
    const u = $('#' + id + '-under');
    u.hidden = !under;
    u.textContent = under || '';
    const fler = $('#' + id + '-fler');
    fler.hidden = orter.length < 2;
    fler.textContent = orter.length < 2 ? '' : '+' + (orter.length - 1) + ' till';
    const kort = $('#' + id);
    kort.disabled = !orter.length;
    kort.onclick = orter.length ? () => window.GlobPlats.oppnaLista(orter, rubrik) : null;
  }

  function ritaLegend(l) {
    const lg = F.legend(l);
    $('#skalaband').style.background = lg.gradient;
    const txt = $('#skalatext');
    txt.innerHTML = '';
    for (const e of lg.etiketter) {
      const s = document.createElement('span');
      s.textContent = e.text;
      s.style.left = e.pos + '%';
      s.style.transform = e.pos < 3 ? 'none' : e.pos > 97 ? 'translateX(-100%)' : 'translateX(-50%)';
      txt.append(s);
    }
    $('.skala').setAttribute('aria-label', 'Färgskala: ' + ENHET[l]);
  }

  function ritaFlikar(data) {
    for (const b of document.querySelectorAll('.lager button')) {
      const finns = !!(data.lager && data.lager[b.dataset.lager]);
      // Inte disabled: ett tryck ska förklara varför lagret saknas
      b.setAttribute('aria-disabled', String(!finns));
      const vald = b.dataset.lager === lager;
      b.classList.toggle('vald', vald);
      b.setAttribute('aria-selected', String(vald));
    }
  }

  // ---------- Tidsreglaget ----------
  const TIMME = 3600000;
  const DAGAR = ['sön', 'mån', 'tis', 'ons', 'tors', 'fre', 'lör'];
  let valdTid = null;      // hel timme framåt (ms), eller null = nu
  let spelar = null;       // timer när prognosen spelas upp
  let skarpTimer = null;

  // "kl 23:00" i dag, annars "lör 14:00"
  function tidtext(ms) {
    const d = new Date(ms);
    return (d.toDateString() === new Date().toDateString() ? 'kl' : DAGAR[d.getDay()]) + ' ' + klocka(ms);
  }

  // Timmar som väderfilen räcker framåt från timmen som visas som nu. 0 = reglaget göms.
  function timmarFramat(data) {
    const fil = data.kalla === 'fil' ? window.GlobData.sparadFil() : null;
    return fil ? Math.max(0, Math.round((fil.timmar[fil.timmar.length - 1] - data.tid) / TIMME)) : 0;
  }

  // Vädret vid vald tid, eller data oförändrad om det är nu (eller om tiden har hunnit passera)
  function vidValdTid(data) {
    if (valdTid && valdTid > data.tid && valdTid <= data.tid + timmarFramat(data) * TIMME) {
      const v = window.GlobData.franFil(window.GlobData.sparadFil(), valdTid);
      if (v) return v;
    }
    valdTid = null;
    return data;
  }

  function ritaTid(data) {
    const max = timmarFramat(data);
    const r = $('#tidreglage');
    $('#tid').hidden = !max;
    r.max = max;
    r.value = valdTid ? Math.round((valdTid - data.tid) / TIMME) : 0;
    const text = valdTid ? tidtext(valdTid) : 'Nu';
    r.setAttribute('aria-valuetext', text);
    $('#tidnu').textContent = text;
    $('#tidnu').classList.toggle('framat', !!valdTid);
    $('h1').textContent = valdTid ? 'Prognos' : 'Världen just nu';
    window.GlobPlats.sattTid(valdTid, valdTid ? text : '');
  }

  // Globen ritas grovt medan man drar eller spelar upp, och skarpt strax efter
  function valjTid(timmar) {
    if (!senasteData) return;
    valdTid = timmar > 0 ? senasteData.tid + timmar * TIMME : null;
    visa(senasteData, true);
    clearTimeout(skarpTimer);
    skarpTimer = setTimeout(() => visa(senasteData), 500);
  }

  function stoppa() {
    clearTimeout(spelar);
    spelar = null;
    $('#tid').classList.remove('spelar');
    $('#spela').setAttribute('aria-label', 'Spela upp prognosen');
  }

  function spela() {
    const r = $('#tidreglage');
    if (+r.value >= +r.max) valjTid(0);
    $('#tid').classList.add('spelar');
    $('#spela').setAttribute('aria-label', 'Pausa');
    const steg = () => {
      if (+r.value >= +r.max) { stoppa(); return; }
      valjTid(+r.value + 1);
      spelar = setTimeout(steg, 350);
    };
    spelar = setTimeout(steg, 350);
  }

  // nuData = vädret just nu. snabb = grov glob medan tiden ändras.
  function visa(nuData, snabb) {
    senasteData = nuData;
    const data = vidValdTid(nuData);
    ritaTid(nuData);
    const nar = valdTid ? tidtext(valdTid) : 'just nu';
    // Saknas lagret (direkthämtning har bara temperatur) visas temperatur
    const l = data.lager && data.lager[lager] ? lager : 'temp';
    const falt = FALT[l];
    const minFalt = l === 'vind' ? 'vind' : falt; // lugnast går på medelvind, blåsigast på byar
    const med = data.stader.filter((s) => s[falt] != null && s[minFalt] != null);
    const min = med.reduce((a, b) => (b[minFalt] < a[minFalt] ? b : a), med[0]);
    const max = med.reduce((a, b) => (b[falt] > a[falt] ? b : a), med[0]);
    const sthlm = data.stader.find((s) => s.namn === 'Stockholm');

    if (min && max) {
      if (l === 'temp') {
        sattKort('kallast', 'Kallast ' + nar, F.format(min.t, l), min.namn, 'kall', delar(med, min, falt, l));
        sattKort('varmast', 'Varmast ' + nar, F.format(max.t, l), max.namn, 'varm', delar(med, max, falt, l));
      } else if (l === 'vind') {
        sattKort('kallast', 'Lugnast ' + nar, F.format(min.vind, l), min.namn, 'neutral', delar(med, min, minFalt, l),
          data.byar ? 'byar ' + F.format(min.by, l) : '');
        sattKort('varmast', 'Blåsigast ' + nar, F.format(max.by, l), max.namn, 'neutral', delar(med, max, falt, l),
          data.byar ? 'i byarna · medel ' + F.format(max.vind, l) : '');
      } else {
        const regnar = med.filter((s) => s.regn >= 0.1).length;
        sattKort('kallast', 'Nederbörd ' + nar, regnar + ' av ' + med.length, 'städer', 'neutral', []);
        sattKort('varmast', valdTid ? 'Mest ' + nar : 'Mest nederbörd', F.format(max.regn, l), max.regn >= 0.1 ? max.namn : 'Uppehåll överallt', 'neutral', max.regn >= 0.1 ? delar(med, max, falt, l) : []);
      }
    }

    // Alla städer blir etiketter. Prioritet: Stockholm och ytterligheterna först, sedan listans ordning.
    const viktiga = [sthlm].concat(l === 'regn' ? [max] : [min, max]).filter(Boolean);
    const etiketter = data.stader.map((s, i) => {
      const viktig = viktiga.includes(s);
      return {
        namn: s.namn, lat: s.lat, lon: s.lon, viktig,
        prio: viktig ? viktiga.indexOf(s) : 10 + i,
        text: F.format(s[falt], l), farg: l === 'temp' ? F.css(s[falt], l) : null
      };
    });
    window.GlobVy.visa(data, etiketter, l, dagNatt ? window.GlobSol.subsolar(valdTid || Date.now()) : null, snabb);
    ritaLegend(l);
    ritaFlikar(data);

    const st = $('#status');
    if (valdTid) {
      st.textContent = 'Prognos för ' + tidtext(valdTid) + ' · data: Open-Meteo';
      st.classList.remove('varning');
    } else if (data.gammal && data.sparr) {
      st.textContent = 'Väderservern är upptagen – visar väder från ' + klocka(data.tid) + '. Nytt försök kl ' + klocka(data.sparr) + '.';
      st.classList.add('varning');
    } else if (data.gammal) {
      st.textContent = 'Offline – visar väder från ' + klocka(data.tid);
      st.classList.add('varning');
    } else if (data.kalla === 'fil') {
      st.textContent = 'Väder kl ' + klocka(data.tid) + ' · data: Open-Meteo';
      st.classList.remove('varning');
    } else {
      st.textContent = 'Uppdaterad ' + klocka(data.tid) + ' · data: Open-Meteo';
      st.classList.remove('varning');
    }
    document.body.dataset.laddat = 'ja';
  }

  let hamtar = false;
  let laddaOmSen = false; // ny version av appen väntar tills pågående hämtning är klar
  async function uppdatera(tvinga) {
    if (hamtar) return;
    hamtar = true;
    $('#uppdatera').classList.add('snurrar');
    if (!document.body.dataset.laddat) $('#status').textContent = 'Hämtar världens väder…';
    try {
      visa(await window.GlobData.hamta(tvinga));
    } catch (e) {
      $('#status').textContent = e.typ === 'sparr'
        ? 'Väderservern tar emot för många anrop just nu. Försök igen kl ' + klocka(e.till) + '.'
        : 'Kunde inte hämta väder. Kontrollera nätet och tryck på uppdatera.';
      $('#status').classList.add('varning');
    } finally {
      hamtar = false;
      $('#uppdatera').classList.remove('snurrar');
      if (laddaOmSen) location.reload();
    }
  }

  // ---------- Start ----------
  sattTema(lasTema());
  $('#tema').addEventListener('click', () => {
    const nu = TEMAN.indexOf($('#tema').dataset.tema);
    sattTema(TEMAN[(nu + 1) % TEMAN.length]);
  });
  $('#uppdatera').addEventListener('click', () => uppdatera(true));
  ritaDagNattKnapp();
  $('#dagnatt').addEventListener('click', () => {
    dagNatt = !dagNatt;
    try { localStorage.setItem('vaderglob-dagnatt', dagNatt ? 'pa' : 'av'); } catch (e) { /* ignorera */ }
    ritaDagNattKnapp();
    if (senasteData) visa(senasteData);
  });
  for (const b of document.querySelectorAll('.lager button')) {
    b.addEventListener('click', () => {
      if (senasteData && !(senasteData.lager && senasteData.lager[b.dataset.lager])) {
        $('#status').textContent = b.textContent + ' saknas just nu, väderfilen är för gammal. Kommer tillbaka av sig själv.';
        $('#status').classList.add('varning');
        return;
      }
      if (b.dataset.lager === lager) return;
      lager = b.dataset.lager;
      try { localStorage.setItem('vaderglob-lager', lager); } catch (e) { /* ignorera */ }
      if (senasteData) visa(senasteData);
    });
  }

  $('#tidreglage').addEventListener('input', (e) => { stoppa(); valjTid(+e.target.value); });
  $('#tidnu').addEventListener('click', () => { stoppa(); valjTid(0); });
  $('#spela').addEventListener('click', () => { if (spelar) stoppa(); else spela(); });

  window.GlobVy.init($('#glob'));
  window.GlobPlats.init();
  window.GlobSok.init();
  uppdatera(false);
  setInterval(() => { if (document.visibilityState === 'visible') uppdatera(false); }, C.UPPDATERA_MIN * 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { window.GlobVy.fortsatt(); uppdatera(false); }
    else { stoppa(); window.GlobVy.pausa(); }
  });

  // ---------- Service worker ----------
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    // Ladda bara om vid en uppdatering (inte första installationen), och inte mitt i en hämtning:
    // annars hämtas vädret två gånger direkt efter varandra och Open-Meteos minutgräns nås.
    const hadeVersion = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('./sw.js').catch(() => {});
    let laddadOm = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadeVersion || laddadOm) return;
      laddadOm = true;
      if (hamtar) laddaOmSen = true;
      else location.reload();
    });
  }
})();
