const { test, expect, bild, oppnaLatt3D, aldraData } = require('./hjalp');

test.describe('Globen', () => {
  test('hämtar världens väder och visar kallast och varmast', {
    annotation: { type: 'testfall', description: 'TC-GLB-01' }
  }, async ({ appen: page, api }) => {
    await expect(page.locator('#status')).toContainText('Väder kl');
    await expect(page.locator('#status')).toContainText('Open-Meteo');
    // Med fejkdatan är det kallast i Longyearbyen och varmast i Alice Springs
    await expect(page.locator('#kallast-namn')).toHaveText('Longyearbyen');
    await expect(page.locator('#kallast-temp')).toHaveText('−34°');
    await expect(page.locator('#varmast-namn')).toHaveText('Alice Springs');
    await expect(page.locator('#varmast-temp')).toHaveText('+36°');
    expect(api.filAnrop).toBe(1);
    await bild(page, 'Globen med temperatur');
  });

  test('globen ritas med temperaturfärger eller visar ett tydligt meddelande', {
    annotation: { type: 'testfall', description: 'TC-GLB-02' }
  }, async ({ appen: page }) => {
    const glob = page.locator('#glob');
    await expect(glob.locator('canvas').or(glob.locator('.glob-fel'))).toBeVisible();
    if (await glob.locator('canvas').count()) {
      await page.evaluate(() => window.GlobVy.fortsatt()); // etiketterna ritas när globen ritas
      // Alla städer finns som etiketter, men bara de som får plats utan att krocka syns
      await expect(glob.locator('.etikett', { hasText: 'Stockholm' })).toHaveCount(1);
      await expect(glob.locator('.etikett[data-syns="ja"]').nth(2)).toBeVisible();
      expect(await glob.locator('.etikett[data-syns="ja"]').count()).toBeLessThanOrEqual(40);
    }
  });

  test('färgskalan går från blått i kyla till rött i värme', {
    annotation: { type: 'testfall', description: 'TC-GLB-03' }
  }, async ({ appen: page }) => {
    const f = await page.evaluate(() => ({
      kall: window.GlobFarg.farg(-30), mild: window.GlobFarg.farg(10), varm: window.GlobFarg.farg(40)
    }));
    expect(f.kall[2]).toBeGreaterThan(f.kall[0]);   // blått
    expect(f.mild[0]).toBeGreaterThan(200);         // gult
    expect(f.mild[1]).toBeGreaterThan(180);
    expect(f.varm[0]).toBeGreaterThan(f.varm[2] * 3); // rött
  });

  test('uppdatera-knappen hämtar nytt väder', {
    annotation: { type: 'testfall', description: 'TC-GLB-04' }
  }, async ({ appen: page, api }) => {
    // Låtsas att två minuter har gått: datan är äldre och minutgränsen hos Open-Meteo har nollställts
    await aldraData(page, 2);
    api.forskjutning = 2;
    const fore = api.filAnrop;
    await page.getByRole('button', { name: 'Uppdatera' }).click();
    await expect(page.locator('#varmast-temp')).toHaveText('+38°');
    expect(api.filAnrop).toBeGreaterThan(fore);
  });

  test('uppdatera direkt efter hämtning frågar inte servern igen', {
    annotation: { type: 'testfall', description: 'TC-GLB-07' }
  }, async ({ appen: page, api }) => {
    const fore = api.filAnrop;
    await page.getByRole('button', { name: 'Uppdatera' }).click();
    await expect(page.locator('#status')).toContainText('Väder kl');
    expect(api.filAnrop).toBe(fore);
    expect(api.anrop).toBe(0);
  });

  test('för många anrop till väderservern ger ett tydligt meddelande', {
    annotation: { type: 'testfall', description: 'TC-GLB-08' }
  }, async ({ page, api }) => {
    api.filNere = true;  // utan väderfilen frågar appen Open-Meteo direkt
    api.platser = 600;   // minutgränsen är redan nådd
    await page.goto('./');
    await expect(page.locator('#status')).toContainText('för många anrop');
    await expect(page.locator('#status')).toContainText('Försök igen kl');
  });

  test('efter för många anrop frågar appen inte servern igen förrän spärren gått ut', {
    annotation: { type: 'testfall', description: 'TC-GLB-09' }
  }, async ({ page, api }) => {
    api.filNere = true;
    api.platser = 600;
    api.orsak429 = 'Hourly API request limit exceeded. Please try again in the next hour.';
    await page.goto('./');
    await expect(page.locator('#status')).toContainText('Försök igen kl');
    const fore = api.anrop;
    // Användaren trycker igen och öppnar appen på nytt: inga nya anrop under spärren
    await page.getByRole('button', { name: 'Uppdatera' }).click();
    await page.reload();
    await expect(page.locator('#status')).toContainText('för många anrop');
    expect(api.anrop).toBe(fore);
    // Timgräns: nästa försök är om en timme
    const sparr = await page.evaluate(() => JSON.parse(localStorage.getItem('vaderglob-sparr')));
    expect(sparr.typ).toBe('timme');
    expect(sparr.till - Date.now()).toBeGreaterThan(50 * 60000);
  });

  test('tryck på varmast-kortet flyger till platsen', {
    annotation: { type: 'testfall', description: 'TC-GLB-05' }
  }, async ({ appen: page }) => {
    await page.locator('#varmast').click();
    await bild(page, 'Varmast just nu');
    await expect(page.locator('#varmast-namn')).toHaveText('Alice Springs');
  });
});

test.describe('Fingrar på globen', () => {
  // Kräver 3D (WebGL). Utan det visas ingen glob att nypa på.
  // latt3D: låg upplösning och ingen egen snurr, eftersom WebGL ritas i mjukvara i CI.
  async function startaGlob(page) {
    test.slow();
    await oppnaLatt3D(page);
    await page.evaluate(() => window.GlobVy.fortsatt());
    test.skip(!(await page.evaluate(() => window.GlobVy.finns())), 'WebGL saknas');
    await expect(page.locator('.etikett[data-syns="ja"]').first()).toBeVisible({ timeout: 30000 });
    await page.waitForTimeout(1500); // globen har växt fram
  }
  const vy = (page) => page.evaluate(() => window.GlobVy.vy());

  // Mitten av en synlig etikett nära globens mitt
  const etikett = (page) => page.evaluate(() => {
    const g = document.querySelector('#glob').getBoundingClientRect();
    const cx = g.x + g.width / 2, cy = g.y + g.height / 2;
    return [...document.querySelectorAll('.etikett[data-syns="ja"]')].map((e) => {
      const r = e.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, namn: e.querySelector('.namn').textContent };
    }).sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0];
  });

  test('nypning zoomar utan att vrida globen, även med ett finger på en etikett', {
    annotation: { type: 'testfall', description: 'TC-GLB-11' }
  }, async ({ page, api, browserName }) => {
    test.skip(browserName !== 'chromium', 'Flera fingrar kan bara simuleras i Chromium');
    await startaGlob(page);
    const cdp = await page.context().newCDPSession(page);
    const ror = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const e = await etikett(page);
    const fingrar = (d) => [{ x: e.x, y: e.y, id: 1 }, { x: e.x + 30 + d, y: e.y + 30 + d, id: 2 }];
    await ror('touchStart', [fingrar(0)[0]]);
    await ror('touchStart', fingrar(0));
    const fore = await vy(page);
    for (let i = 1; i <= 6; i++) { await ror('touchMove', fingrar(i * 10)); await page.waitForTimeout(50); }
    await ror('touchEnd', []);
    await page.waitForTimeout(1500);
    const efter = await vy(page);
    expect(efter.altitude).toBeLessThan(fore.altitude * 0.7);
    expect(Math.abs(efter.lat - fore.lat)).toBeLessThan(2);
    expect(Math.abs(efter.lng - fore.lng)).toBeLessThan(2);
    await expect(page.locator('#plats')).toBeHidden(); // en nypning är inget tryck
  });

  test('tryck på en etikett flyger nära och öppnar staden', {
    annotation: { type: 'testfall', description: 'TC-GLB-12' }
  }, async ({ page, api }) => {
    await startaGlob(page);
    const e = await etikett(page);
    await page.touchscreen.tap(e.x, e.y);
    await expect(page.locator('#plats-namn')).toHaveText(e.namn);
    await page.getByRole('button', { name: 'Stäng' }).click();
    // Tryck på själva globen, mellan etiketterna
    const fri = await page.evaluate(() => {
      const g = document.querySelector('#glob').getBoundingClientRect();
      const rutor = [...document.querySelectorAll('.etikett[data-syns="ja"]')].map((x) => x.getBoundingClientRect());
      for (let dy = 0; dy < 90; dy += 5) for (let dx = -60; dx <= 60; dx += 5) {
        const x = g.x + g.width / 2 + dx, y = g.y + g.height / 2 + dy;
        if (!rutor.some((r) => x > r.left - 10 && x < r.right + 10 && y > r.top - 14 && y < r.bottom + 14)) return { x, y };
      }
      return null;
    });
    await expect(page.locator('#plats')).toBeHidden();
    await page.touchscreen.tap(fri.x, fri.y);
    await expect(page.locator('#plats')).toBeVisible({ timeout: 20000 });
    await page.getByRole('button', { name: 'Stäng' }).click();
    await page.locator('#varmast').click();
    await expect.poll(async () => (await vy(page)).altitude, { timeout: 40000 }).toBeLessThan(0.7);
  });
});

test.describe('Offline och cache', () => {
  test('färsk data återanvänds vid omstart utan nya anrop', {
    annotation: { type: 'testfall', description: 'TC-OFF-01' }
  }, async ({ appen: page, api }) => {
    const fore = api.filAnrop;
    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-laddat', 'ja');
    await expect(page.locator('#varmast-namn')).toHaveText('Alice Springs');
    expect(api.filAnrop).toBe(fore);
    expect(api.anrop).toBe(0);
  });

  test('utan nät visas senaste vädret med en varning', {
    annotation: { type: 'testfall', description: 'TC-OFF-02' }
  }, async ({ appen: page, api }) => {
    await aldraData(page, 2);
    api.nere = true;
    await page.getByRole('button', { name: 'Uppdatera' }).click();
    await expect(page.locator('#status')).toContainText('Offline – visar väder från');
    await expect(page.locator('#kallast-namn')).toHaveText('Longyearbyen');
    await bild(page, 'Offline');
  });

  test('första start utan nät ger ett tydligt felmeddelande', {
    annotation: { type: 'testfall', description: 'TC-OFF-03' }
  }, async ({ page, api }) => {
    api.nere = true;
    await page.goto('./');
    await expect(page.locator('#status')).toContainText('Kunde inte hämta väder');
  });
});

test.describe('Väderfilen', () => {
  test('appen läser väderfilen från GitHub och frågar inte Open-Meteo', {
    annotation: { type: 'testfall', description: 'TC-DAT-01' }
  }, async ({ appen: page, api }) => {
    expect(api.filAnrop).toBe(1);
    expect(api.anrop).toBe(0);
    const timme = new Date(Math.floor(Date.now() / 3600000) * 3600000)
      .toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Stockholm' });
    await expect(page.locator('#status')).toContainText('Väder kl ' + timme);
  });

  test('globen följer med när en ny timme börjar, utan ny hämtning', {
    annotation: { type: 'testfall', description: 'TC-DAT-02' }
  }, async ({ appen: page, api }) => {
    await expect(page.locator('#varmast-temp')).toHaveText('+36°');
    // Flytta den sparade filens timmar en timme bakåt: då är det "nästa timme" nu, som är 1° varmare
    await page.evaluate(() => {
      const f = JSON.parse(localStorage.getItem('vaderglob-fil'));
      f.fil.timmar = f.fil.timmar.map((t) => t - 3600000);
      f.hamtad = Date.now();
      localStorage.setItem('vaderglob-fil', JSON.stringify(f));
    });
    const fore = api.filAnrop;
    await page.reload();
    await expect(page.locator('#varmast-temp')).toHaveText('+37°');
    expect(api.filAnrop).toBe(fore);
  });

  test('saknas väderfilen frågar appen Open-Meteo direkt', {
    annotation: { type: 'testfall', description: 'TC-DAT-03' }
  }, async ({ page, api }) => {
    api.filNere = true;
    await page.goto('./');
    await expect(page.locator('#status')).toContainText('Uppdaterad');
    await expect(page.locator('#varmast-namn')).toHaveText('Alice Springs');
    // 9 × 18 rutnätspunkter + 142 städer = 304 platser i omgångar om 100, under gränsen 600/minut
    expect(api.anrop).toBe(4);
    expect(api.platser).toBe(304);
  });

  test('är väderfilen för gammal frågar appen Open-Meteo direkt', {
    annotation: { type: 'testfall', description: 'TC-DAT-04' }
  }, async ({ page, api }) => {
    api.filTimmarBakat = 12; // GitHub har inte hämtat på 12 timmar
    await page.goto('./');
    await expect(page.locator('#status')).toContainText('Uppdaterad');
    expect(api.filAnrop).toBe(1);
    expect(api.anrop).toBe(4);
  });

  test('hämtskriptet håller sig under Open-Meteos minutgräns och skriver rätt format', {
    annotation: { type: 'testfall', description: 'TC-DAT-05' }
  }, async () => {
    const { hamta, PER_MINUT } = require('../scripts/hamta-vader.js');
    const handelser = [];
    const t0 = Math.floor(Date.now() / 3600000) * 3600 - 3600;
    const fejkFetch = async (url) => {
      const u = new URL(url);
      const lats = u.searchParams.get('latitude').split(',');
      handelser.push({ typ: 'anrop', platser: lats.length });
      const tid = Array.from({ length: 9 }, (_, i) => t0 + i * 3600);
      const svar = lats.map(() => ({
        hourly: { time: tid, temperature_2m: tid.map(() => 1.23), wind_speed_10m: tid.map(() => 3.45),
          wind_direction_10m: tid.map(() => 181.6), wind_gusts_10m: tid.map(() => 24.68), precipitation: tid.map(() => 0.04) }
      }));
      return { ok: true, status: 200, json: async () => svar, text: async () => '' };
    };
    const data = await hamta({ fetch: fejkFetch, vanta: async (ms) => handelser.push({ typ: 'vanta', ms }), logg: () => {} });

    // Platser mellan varje paus får aldrig överstiga vår gräns (Open-Meteo tillåter 600/minut)
    let iMinuten = 0;
    for (const h of handelser) {
      if (h.typ === 'vanta') { expect(h.ms).toBeGreaterThan(55000); iMinuten = 0; continue; }
      iMinuten += h.platser;
      expect(iMinuten).toBeLessThanOrEqual(PER_MINUT);
    }
    expect(handelser.filter((h) => h.typ === 'vanta').length).toBeGreaterThan(0);

    // Format: 18 × 36 rutnät, 9 timmar, alla städer, avrundat
    expect(data.v).toBe(2);
    expect(data.grid.byar[0][0]).toBe(24.7);
    expect(data.stader[0].byar).toHaveLength(9);
    expect(data.lats.length * data.lons.length).toBe(648);
    expect(data.timmar).toHaveLength(9);
    expect(data.timmar[0]).toBe(t0 * 1000);
    expect(data.grid.temp).toHaveLength(9);
    expect(data.grid.temp[0]).toHaveLength(648);
    expect(data.grid.temp[0][0]).toBe(1.2);
    expect(data.grid.vindr[0][0]).toBe(182);
    expect(data.stader).toHaveLength(142);
    expect(data.stader[0]).toMatchObject({ namn: 'Stockholm', temp: expect.any(Array) });
  });

  test('hämtskriptet försöker igen vid nätverksfel och ger upp direkt vid dygnsgränsen', {
    annotation: { type: 'testfall', description: 'TC-DAT-07' }
  }, async () => {
    const { hamta } = require('../scripts/hamta-vader.js');
    const t0 = Math.floor(Date.now() / 3600000) * 3600;
    const okSvar = (url) => {
      const lats = new URL(url).searchParams.get('latitude').split(',');
      const tid = Array.from({ length: 9 }, (_, i) => t0 + i * 3600);
      const svar = lats.map(() => ({ hourly: { time: tid, temperature_2m: tid.map(() => 1), wind_speed_10m: tid.map(() => 1),
        wind_direction_10m: tid.map(() => 1), wind_gusts_10m: tid.map(() => 1), precipitation: tid.map(() => 0) } }));
      return { ok: true, status: 200, json: async () => svar, text: async () => '' };
    };
    const tyst = { vanta: async () => {}, logg: () => {} };

    // Två nätverksfel i rad på tredje omgången – skriptet ska klara sig
    let anrop = 0;
    const data = await hamta({ ...tyst, fetch: async (url) => {
      anrop++;
      if (anrop === 3 || anrop === 4) throw new TypeError('fetch failed', { cause: { code: 'ECONNRESET' } });
      return okSvar(url);
    } });
    expect(data.stader).toHaveLength(142);
    expect(anrop).toBe(10); // 8 omgångar + 2 omförsök

    // Tre nätverksfel i rad ger ett begripligt fel
    await expect(hamta({ ...tyst, fetch: async () => { throw new TypeError('fetch failed', { cause: { code: 'ETIMEDOUT' } }); } }))
      .rejects.toThrow('Nätverksfel mot Open-Meteo efter 3 försök (ETIMEDOUT)');

    // Dygnsgränsen: ett enda anrop, inga onödiga väntetider
    let dygnAnrop = 0;
    await expect(hamta({ ...tyst, fetch: async () => {
      dygnAnrop++;
      return { ok: false, status: 429, text: async () => '{"reason":"Daily API request limit exceeded. Please try again tomorrow.","error":true}' };
    } })).rejects.toThrow('dygnsgräns');
    expect(dygnAnrop).toBe(1);
  });

  test('hämtskriptet hämtar två dygn framåt och bara när filen har blivit gammal', {
    annotation: { type: 'testfall', description: 'TC-DAT-08' }
  }, async () => {
    const { behovs, publiceradSkapad, TIMMAR_FRAMAT } = require('../scripts/hamta-vader.js');
    const nu = Date.now();
    const MIN = 60000;
    expect(TIMMAR_FRAMAT).toBeGreaterThanOrEqual(48);
    expect(behovs(null, nu)).toBe(true);
    expect(behovs(nu - 60 * MIN, nu)).toBe(false);
    expect(behovs(nu - 180 * MIN, nu)).toBe(true);

    // Schemat går varje timme: räkna att dygnet ändå håller sig under 10 000 platser
    let senast = null, hamtningar = 0;
    for (let t = 0; t < 24 * 60; t += 60) if (behovs(senast && senast * MIN, t * MIN + 1)) { senast = t + 1; hamtningar++; }
    expect(hamtningar * 790).toBeLessThan(10000);

    const svar = (timmar, v = 2) => async () => ({ ok: true, json: async () => ({ v, skapad: nu, timmar: Array(timmar).fill(0) }) });
    expect(await publiceradSkapad(svar(49))).toBe(nu);
    expect(await publiceradSkapad(svar(9))).toBe(null);    // kort prognos byts ut
    expect(await publiceradSkapad(svar(49, 1))).toBe(null); // gammalt format byts ut
    expect(await publiceradSkapad(async () => { throw new Error('nere'); })).toBe(null);
  });
});
