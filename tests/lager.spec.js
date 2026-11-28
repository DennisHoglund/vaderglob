const { test, expect, bild } = require('./hjalp');

test.describe('Lager', () => {
  test('vind-fliken färgar globen efter vind och visar lugnast och blåsigast', {
    annotation: { type: 'testfall', description: 'TC-LAG-01' }
  }, async ({ appen: page }) => {
    const flik = page.getByRole('tab', { name: 'Vind' });
    await flik.click();
    await expect(flik).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: 'Temperatur' })).toHaveAttribute('aria-selected', 'false');
    await expect(page.locator('#varmast-rubrik')).toHaveText('Blåsigast just nu');
    await expect(page.locator('#varmast-namn')).toHaveText('Sydpolen');
    await expect(page.locator('#varmast-temp')).toHaveText('18 m/s');
    await expect(page.locator('#kallast-rubrik')).toHaveText('Lugnast just nu');
    await expect(page.locator('#kallast-namn')).toHaveText('Quito');
    await expect(page.locator('#kallast-temp')).toHaveText('0 m/s');
    await expect(page.locator('#skalatext span').first()).toHaveText('0');
    await expect(page.locator('.skala')).toHaveAttribute('aria-label', /m\/s/);
    await bild(page, 'Vind');
  });

  test('nederbörd-fliken visar var det regnar och var det regnar mest', {
    annotation: { type: 'testfall', description: 'TC-LAG-02' }
  }, async ({ appen: page }) => {
    await page.getByRole('tab', { name: 'Nederbörd' }).click();
    await expect(page.locator('#kallast-rubrik')).toHaveText('Nederbörd just nu');
    await expect(page.locator('#kallast-temp')).toHaveText('46 av 142');
    await expect(page.locator('#varmast-rubrik')).toHaveText('Mest nederbörd');
    await expect(page.locator('#varmast-namn')).toHaveText('Dar es-Salaam');
    await expect(page.locator('#varmast-temp')).toHaveText('2 mm');
    await bild(page, 'Nederbörd');
    // Tryck på kortet öppnar vädret i Dar es-Salaam
    await page.locator('#varmast').click();
    await expect(page.locator('#plats-namn')).toHaveText('Dar es-Salaam');
  });

  test('valt lager finns kvar efter omstart', {
    annotation: { type: 'testfall', description: 'TC-LAG-03' }
  }, async ({ appen: page }) => {
    await page.getByRole('tab', { name: 'Vind' }).click();
    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-laddat', 'ja');
    await expect(page.getByRole('tab', { name: 'Vind' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#varmast-rubrik')).toHaveText('Blåsigast just nu');
    await page.getByRole('tab', { name: 'Temperatur' }).click();
    await expect(page.locator('#varmast-rubrik')).toHaveText('Varmast just nu');
    await expect(page.locator('#varmast-temp')).toHaveText('+36°');
  });

  test('utan väderfilen går bara temperatur att välja', {
    annotation: { type: 'testfall', description: 'TC-LAG-04' }
  }, async ({ page, api }) => {
    api.filNere = true;
    await page.goto('./');
    await expect(page.locator('body')).toHaveAttribute('data-laddat', 'ja');
    await expect(page.getByRole('tab', { name: 'Vind' })).toBeDisabled();
    await expect(page.getByRole('tab', { name: 'Nederbörd' })).toBeDisabled();
    await expect(page.getByRole('tab', { name: 'Temperatur' })).toHaveAttribute('aria-selected', 'true');
  });

  test('färgskalorna skiljer lugnt från storm och uppehåll från skyfall', {
    annotation: { type: 'testfall', description: 'TC-LAG-05' }
  }, async ({ appen: page }) => {
    const f = await page.evaluate(() => {
      const F = window.GlobFarg;
      const ljus = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      return {
        lugnt: F.farg(0, 'vind'), storm: F.farg(22, 'vind'),
        torrt: F.farg(0, 'regn'), skyfall: F.farg(8, 'regn'),
        ljusTorrt: ljus(F.farg(0, 'regn')), ljusDugg: ljus(F.farg(0.2, 'regn'))
      };
    });
    expect(f.storm[0]).toBeGreaterThan(f.lugnt[0] + 100);           // storm är röd
    expect(Math.max(...f.torrt) - Math.min(...f.torrt)).toBeLessThan(30); // torrt är grått
    expect(f.skyfall[2]).toBeGreaterThan(150);                        // skyfall lila/rosa
    expect(f.ljusDugg).toBeGreaterThan(f.ljusTorrt + 40);             // duggregn syns mot torrt
  });
});
