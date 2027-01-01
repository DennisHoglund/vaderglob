const { test, expect, bild, oppnaLatt3D } = require('./hjalp');

// Väntar tills arket har försökt hämta detaljer (lyckat eller inte)
async function arketKlart(page) {
  await expect(page.locator('body')).toHaveAttribute('data-plats-klar', /\d+/);
}

test.describe('Tryck på plats', () => {
  test('tryck på varmast-kortet öppnar arket med vädret där', {
    annotation: { type: 'testfall', description: 'TC-PLT-01' }
  }, async ({ appen: page, api }) => {
    await page.locator('#varmast').click();
    const ark = page.getByRole('dialog');
    await expect(ark).toBeVisible();
    await arketKlart(page);
    await expect(ark.locator('#plats-namn')).toHaveText('Alice Springs');
    await expect(ark.locator('#plats-temp')).toHaveText('+36°');
    await expect(ark.locator('#plats-beskr')).toHaveText('Mulet');
    await expect(ark.locator('#plats-kanns')).toHaveText('Känns som +33°');
    await expect(ark.locator('#plats-vind')).toHaveText('6 m/s');
    await expect(ark.locator('#plats-byar')).toHaveText('byar 14 m/s');
    await expect(ark.locator('#plats-vindr')).toHaveText('från NV');
    await expect(ark.locator('#plats-regn')).toHaveText('0,2 mm');
    await expect(ark.locator('#plats-fukt')).toHaveText('64 %');
    await expect(ark.locator('#plats-lokal')).toContainText('Lokal tid');
    await expect(ark.locator('#plats-kalla')).toHaveText('data: Open-Meteo');
    expect(api.anrop).toBe(1); // ett anrop med en plats
    expect(api.platser).toBe(1);
    await bild(page, 'Vädret i Alice Springs');
  });

  test('kommande timmar visas i platsens lokala tid', {
    annotation: { type: 'testfall', description: 'TC-PLT-02' }
  }, async ({ appen: page }) => {
    await page.locator('#varmast').click();
    await arketKlart(page);
    const timmar = page.locator('#plats-timmar .timme');
    await expect(timmar).toHaveCount(6);
    // Mocken ger Alice Springs (lon 133.88) UTC+9
    const forsta = Math.floor(Date.now() / 3600000) * 3600000 + 3600000;
    const kl = String(new Date(forsta + 9 * 3600000).getUTCHours()).padStart(2, '0');
    await expect(timmar.first().locator('.kl')).toHaveText(kl);
    await expect(timmar.first().locator('.tt')).toHaveText('+37°');
  });

  test('utan nät visas vädret ur väderfilen', {
    annotation: { type: 'testfall', description: 'TC-PLT-03' }
  }, async ({ appen: page, api }) => {
    api.nere = true;
    await page.evaluate(() => window.GlobPlats.oppna(59.5, 18.4));
    await arketKlart(page);
    await expect(page.locator('#plats-namn')).toHaveText('Stockholm');
    await expect(page.locator('#plats-temp')).toHaveText(/^[−+]?\d+°$/);
    await expect(page.locator('#plats-vind')).toHaveText(/^\d+ m\/s$/);
    await expect(page.locator('#plats-byar')).toHaveText(/^byar \d+ m\/s$/);
    await expect(page.locator('#plats-kalla')).toContainText('Från väderfilen');
    await expect(page.locator('#plats-timmar .timme')).toHaveCount(6);
  });

  test('under spärr frågar arket inte väderservern', {
    annotation: { type: 'testfall', description: 'TC-PLT-04' }
  }, async ({ appen: page, api }) => {
    await page.evaluate(() => localStorage.setItem('vaderglob-sparr', JSON.stringify({ till: Date.now() + 3600000, typ: 'timme' })));
    await page.evaluate(() => window.GlobPlats.oppna(-23.7, 133.9));
    await arketKlart(page);
    expect(api.anrop).toBe(0);
    await expect(page.locator('#plats-kalla')).toContainText('väderservern är upptagen');
    await expect(page.locator('#plats-temp')).toHaveText(/^[−+]?\d+°$/);
  });

  test('plats ute på havet visas med koordinater och närmaste stad', {
    annotation: { type: 'testfall', description: 'TC-PLT-05' }
  }, async ({ appen: page }) => {
    await page.evaluate(() => window.GlobPlats.oppna(45.0, -30.0));
    await expect(page.locator('#plats-namn')).toHaveText('45,0° N · 30,0° V');
    await expect(page.locator('#plats-under')).toContainText('Närmast:');
  });

  test('globens etiketter syns inte igenom arket', {
    annotation: { type: 'testfall', description: 'TC-PLT-08' }
  }, async ({ page, api }) => {
    test.slow();
    await oppnaLatt3D(page);
    // Etiketterna släpper igenom tryck. Slå på det här, annars hittar elementFromPoint dem aldrig.
    await page.addStyleTag({ content: '.etikett { pointer-events: auto !important; }' });
    await page.evaluate(() => window.GlobVy.fortsatt()); // etiketterna ritas när globen ritas
    await page.locator('#varmast').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.waitForTimeout(1600); // globen har flugit klart och etiketterna har placerats om
    // För varje synlig etikett som ligger under arket: det som syns i den punkten ska vara arket
    const iGenom = await page.evaluate(() => {
      const ark = document.querySelector('#plats').getBoundingClientRect();
      const fel = [];
      for (const e of document.querySelectorAll('.etikett[data-syns="ja"]')) {
        const r = e.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (x < ark.left || x > ark.right || y < ark.top + 30 || y > ark.bottom) continue;
        const overst = document.elementFromPoint(x, y);
        if (!overst || !overst.closest('#plats')) fel.push(e.textContent);
      }
      return fel;
    });
    expect(iGenom).toEqual([]);
  });

  test('stäng-knappen stänger arket', {
    annotation: { type: 'testfall', description: 'TC-PLT-06' }
  }, async ({ appen: page }) => {
    await page.locator('#kallast').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Stäng' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
  });
});
