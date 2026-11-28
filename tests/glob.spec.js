const { test, expect, bild, aldraData } = require('./hjalp');

test.describe('Globen', () => {
  test('hämtar världens väder och visar kallast och varmast', {
    annotation: { type: 'testfall', description: 'TC-GLB-01' }
  }, async ({ appen: page, api }) => {
    await expect(page.locator('#status')).toContainText('Uppdaterad');
    await expect(page.locator('#status')).toContainText('Open-Meteo');
    // Med fejkdatan är det kallast i Kiruna och varmast i Alice Springs
    await expect(page.locator('#kallast-namn')).toHaveText('Kiruna');
    await expect(page.locator('#kallast-temp')).toHaveText('−26°');
    await expect(page.locator('#varmast-namn')).toHaveText('Alice Springs');
    await expect(page.locator('#varmast-temp')).toHaveText('+36°');
    // 9 × 18 rutnätspunkter + 35 städer = 197 platser i omgångar om 100
    expect(api.anrop).toBe(2);
    expect(api.platser).toBe(197);
    expect(api.platser).toBeLessThanOrEqual(600); // Open-Meteos gräns per minut
    await bild(page, 'Globen med temperatur');
  });

  test('globen ritas med temperaturfärger eller visar ett tydligt meddelande', {
    annotation: { type: 'testfall', description: 'TC-GLB-02' }
  }, async ({ appen: page }) => {
    const glob = page.locator('#glob');
    await expect(glob.locator('canvas').or(glob.locator('.glob-fel'))).toBeVisible();
    if (await glob.locator('canvas').count()) {
      await page.evaluate(() => window.GlobVy.fortsatt()); // etiketterna ritas när globen ritas
      await expect(glob.locator('.etikett')).toHaveCount(3);
      await expect(glob.locator('.etikett', { hasText: 'Stockholm' })).toHaveCount(1);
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
    api.platser = 0;
    api.forskjutning = 2;
    const fore = api.anrop;
    await page.getByRole('button', { name: 'Uppdatera' }).click();
    await expect(page.locator('#varmast-temp')).toHaveText('+38°');
    expect(api.anrop).toBeGreaterThan(fore);
  });

  test('uppdatera direkt efter hämtning frågar inte servern igen', {
    annotation: { type: 'testfall', description: 'TC-GLB-07' }
  }, async ({ appen: page, api }) => {
    const fore = api.anrop;
    await page.getByRole('button', { name: 'Uppdatera' }).click();
    await expect(page.locator('#status')).toContainText('Uppdaterad');
    expect(api.anrop).toBe(fore);
  });

  test('för många anrop till väderservern ger ett tydligt meddelande', {
    annotation: { type: 'testfall', description: 'TC-GLB-08' }
  }, async ({ page, api }) => {
    api.platser = 600; // minutgränsen är redan nådd
    await page.goto('./');
    await expect(page.locator('#status')).toContainText('för många anrop');
    await expect(page.locator('#status')).toContainText('Försök igen kl');
  });

  test('efter för många anrop frågar appen inte servern igen förrän spärren gått ut', {
    annotation: { type: 'testfall', description: 'TC-GLB-09' }
  }, async ({ page, api }) => {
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

test.describe('Offline och cache', () => {
  test('färsk data återanvänds vid omstart utan nya anrop', {
    annotation: { type: 'testfall', description: 'TC-OFF-01' }
  }, async ({ appen: page, api }) => {
    const fore = api.anrop;
    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-laddat', 'ja');
    await expect(page.locator('#varmast-namn')).toHaveText('Alice Springs');
    expect(api.anrop).toBe(fore);
  });

  test('utan nät visas senaste vädret med en varning', {
    annotation: { type: 'testfall', description: 'TC-OFF-02' }
  }, async ({ appen: page, api }) => {
    await aldraData(page, 2);
    api.nere = true;
    await page.getByRole('button', { name: 'Uppdatera' }).click();
    await expect(page.locator('#status')).toContainText('Offline – visar väder från');
    await expect(page.locator('#kallast-namn')).toHaveText('Kiruna');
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
