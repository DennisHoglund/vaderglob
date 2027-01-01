const { test, expect, bild } = require('./hjalp');
const { fejkFil } = require('./mock');

test.describe('Lager', () => {
  test('vind-fliken färgar globen efter vind och visar lugnast och blåsigast', {
    annotation: { type: 'testfall', description: 'TC-LAG-01' }
  }, async ({ appen: page }) => {
    const flik = page.getByRole('tab', { name: 'Vind' });
    await flik.click();
    await expect(flik).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: 'Temperatur' })).toHaveAttribute('aria-selected', 'false');
    await expect(page.locator('#varmast-rubrik')).toHaveText('Blåsigast just nu');
    await expect(page.locator('#varmast-namn')).toHaveText('Paris');
    // Blåsigast går på byar: Sydpolen har högre medelvind (18) men Paris har stormbyar
    await expect(page.locator('#varmast-temp')).toHaveText('40 m/s');
    await expect(page.locator('#varmast-under')).toHaveText('i byarna · medel 10 m/s');
    await expect(page.locator('#kallast-rubrik')).toHaveText('Lugnast just nu');
    await expect(page.locator('#kallast-namn')).toHaveText('Quito');
    await expect(page.locator('#kallast-temp')).toHaveText('0 m/s');
    await expect(page.locator('#kallast-under')).toHaveText('byar 0 m/s');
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
    await expect(page.locator('#varmast-under')).toBeHidden();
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

    // Ett tryck förklarar varför (force: fliken är aria-disabled)
    await page.getByRole('tab', { name: 'Vind' }).click({ force: true });
    await expect(page.locator('#status')).toContainText('Vind saknas just nu');
    await expect(page.getByRole('tab', { name: 'Temperatur' })).toHaveAttribute('aria-selected', 'true');

    // Så fort filen finns igen går flikarna att använda, utan nya frågor till Open-Meteo
    const anrop = api.anrop;
    api.filNere = false;
    await page.reload();
    await page.getByRole('tab', { name: 'Vind' }).click();
    await expect(page.locator('#kallast-rubrik')).toHaveText('Lugnast just nu');
    expect(api.anrop).toBe(anrop);
  });

  test('färgskalorna skiljer lugnt från storm och uppehåll från skyfall', {
    annotation: { type: 'testfall', description: 'TC-LAG-05' }
  }, async ({ appen: page }) => {
    const f = await page.evaluate(() => {
      const F = window.GlobFarg;
      const ljus = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      return {
        lugnt: F.farg(0, 'vind'), storm: F.farg(25, 'vind'),
        torrt: F.farg(0, 'regn'), skyfall: F.farg(8, 'regn'),
        ljusTorrt: ljus(F.farg(0, 'regn')), ljusDugg: ljus(F.farg(0.2, 'regn'))
      };
    });
    expect(f.storm[0]).toBeGreaterThan(f.lugnt[0] + 100);           // storm är röd
    expect(Math.max(...f.torrt) - Math.min(...f.torrt)).toBeLessThan(30); // torrt är grått
    expect(f.skyfall[2]).toBeGreaterThan(150);                        // skyfall lila/rosa
    expect(f.ljusDugg).toBeGreaterThan(f.ljusTorrt + 40);             // duggregn syns mot torrt
  });

  test('orter med samma värde går att bläddra mellan', {
    annotation: { type: 'testfall', description: 'TC-LAG-06' }
  }, async ({ appen: page, api }) => {
    // Orter nära ekvatorn visar alla 0 m/s i mocken. Quito har lägst exakt värde.
    const antal = fejkFil(0, 0).stader.filter((s) => Math.round(s.vind[1]) === 0).length;
    expect(antal).toBeGreaterThan(2);
    await expect(page.locator('#varmast-fler')).toBeHidden(); // ensam varmast
    await page.getByRole('tab', { name: 'Vind' }).click();
    await expect(page.locator('#kallast-namn')).toHaveText('Quito');
    await expect(page.locator('#kallast-fler')).toHaveText('+' + (antal - 1) + ' till');
    await bild(page, 'Flera orter är lugnast');

    await page.locator('#kallast').click();
    const namn = page.locator('#plats-namn');
    const raknare = page.locator('#plats-antal');
    await expect(namn).toHaveText('Quito');
    await expect(raknare).toHaveText('Lugnast just nu · 1 av ' + antal);
    await page.getByRole('button', { name: 'Nästa ort' }).click();
    await expect(namn).not.toHaveText('Quito');
    await expect(raknare).toHaveText('Lugnast just nu · 2 av ' + antal);
    await bild(page, 'Nästa ort med samma värde');
    await page.getByRole('button', { name: 'Föregående ort' }).click();
    await expect(namn).toHaveText('Quito');
    await page.getByRole('button', { name: 'Föregående ort' }).click(); // runt till sista
    await expect(raknare).toHaveText('Lugnast just nu · ' + antal + ' av ' + antal);
    await expect.poll(() => api.platser).toBe(4); // en plats per tryck

    // Tryck på en vanlig plats: ingen bläddring
    await page.evaluate(() => window.GlobPlats.oppna(59.33, 18.07));
    await expect(page.locator('#plats-bladdra')).toBeHidden();
  });

  test('kortet med antal städer går inte att trycka på', {
    annotation: { type: 'testfall', description: 'TC-LAG-07' }
  }, async ({ appen: page }) => {
    await expect(page.locator('#kallast')).toBeEnabled();
    await expect(page.locator('#kallast .pil')).toBeVisible();
    await page.getByRole('tab', { name: 'Nederbörd' }).click();
    await expect(page.locator('#kallast')).toBeDisabled();
    await expect(page.locator('#kallast .pil')).toBeHidden();
    await expect(page.locator('#varmast .pil')).toBeVisible();
  });

  test('väderfil utan vindbyar visar medelvinden i stället', {
    annotation: { type: 'testfall', description: 'TC-LAG-08' }
  }, async ({ page, api }) => {
    api.filUtanByar = true;
    await page.goto('./');
    await expect(page.locator('body')).toHaveAttribute('data-laddat', 'ja');
    await page.getByRole('tab', { name: 'Vind' }).click();
    await expect(page.locator('#varmast-namn')).toHaveText('Sydpolen');
    await expect(page.locator('#varmast-temp')).toHaveText('18 m/s');
    await expect(page.locator('#varmast-under')).toBeHidden();
  });
});
