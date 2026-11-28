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

module.exports = { test, expect: base.expect, bild };
