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
  function grader(t) {
    if (t == null) return '–';
    const r = Math.round(t);
    return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r) + '°';
  }
  function klocka(ms) {
    return new Date(ms).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
  }

  function visa(data) {
    const med = data.stader.filter((s) => s.t != null);
    const kall = med.reduce((a, b) => (b.t < a.t ? b : a), med[0]);
    const varm = med.reduce((a, b) => (b.t > a.t ? b : a), med[0]);
    const sthlm = data.stader.find((s) => s.namn === 'Stockholm');

    if (kall) {
      $('#kallast-temp').textContent = grader(kall.t);
      $('#kallast-namn').textContent = kall.namn;
      $('#kallast').onclick = () => { window.GlobVy.flygTill(kall.lat, kall.lon, true); window.GlobPlats.oppna(kall.lat, kall.lon); };
    }
    if (varm) {
      $('#varmast-temp').textContent = grader(varm.t);
      $('#varmast-namn').textContent = varm.namn;
      $('#varmast').onclick = () => { window.GlobVy.flygTill(varm.lat, varm.lon, true); window.GlobPlats.oppna(varm.lat, varm.lon); };
    }

    const valda = [];
    for (const s of [sthlm, kall, varm]) if (s && !valda.includes(s)) valda.push(s);
    window.GlobVy.visa(data, valda.map((s) => ({ ...s, text: grader(s.t), farg: window.GlobFarg.css(s.t) })));

    const st = $('#status');
    if (data.gammal && data.sparr) {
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

  window.GlobVy.init($('#glob'));
  window.GlobPlats.init();
  uppdatera(false);
  setInterval(() => { if (document.visibilityState === 'visible') uppdatera(false); }, C.UPPDATERA_MIN * 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { window.GlobVy.fortsatt(); uppdatera(false); }
    else window.GlobVy.pausa();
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
