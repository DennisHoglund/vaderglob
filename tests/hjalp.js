// Gemensamma hjälpfunktioner och fixturer för testerna.
const base = require('@playwright/test');
const { mocka } = require('./mock');

const test = base.test.extend({
  // Mockar allt externt innan varje test. api styr det fejkade väder-API:t.
  api: async ({ page }, use) => {
    await page.addInitScript(() => { window.VADERGLOB_TEST = { pausaGlob: true }; });
    const api = await mocka(page);
    await use(api);
  },

  // Appen öppnad och vädret hämtat
  appen: async ({ page, api }, use) => {
    await page.goto('./');
    await base.expect(page.locator('body')).toHaveAttribute('data-laddat', 'ja', { timeout: 15000 });
    await use(page);
  }
});

// Bifogar en skärmdump till rapporten. Globen är pausad i testerna (WebGL ritas i mjukvara
// och tar hela processorn), så den får rita en stund och pausas igen innan bilden tas.
async function bild(page, namn) {
  await page.evaluate(() => window.GlobVy && window.GlobVy.fortsatt());
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.GlobVy && window.GlobVy.pausa());
  await test.info().attach(namn, { body: await page.screenshot({ timeout: 20000 }), contentType: 'image/png' });
}

// Gör sparad väderdata äldre, som om tid har gått sedan senaste hämtningen
async function aldraData(page, minuter) {
  await page.evaluate((ms) => {
    const d = JSON.parse(localStorage.getItem('vaderglob-data') || 'null');
    if (d) { d.tid -= ms; localStorage.setItem('vaderglob-data', JSON.stringify(d)); }
    const f = JSON.parse(localStorage.getItem('vaderglob-fil') || 'null');
    if (f) { f.hamtad -= ms; localStorage.setItem('vaderglob-fil', JSON.stringify(f)); }
  }, minuter * 60000);
}

// Öppnar appen med lätt 3D (låg upplösning, ingen egen snurr) för tester där globen måste ritas:
// WebGL ritas i mjukvara i CI och hinner annars inte med. Använd fixturen api, inte appen.
async function oppnaLatt3D(page) {
  await page.addInitScript(() => { window.VADERGLOB_TEST = { pausaGlob: true, latt3D: true }; });
  await page.goto('./');
  await base.expect(page.locator('body')).toHaveAttribute('data-laddat', 'ja', { timeout: 15000 });
}

module.exports = { test, expect: base.expect, oppnaLatt3D, bild, aldraData };
