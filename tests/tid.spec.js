const { test, expect, bild } = require('./hjalp');

test.describe('Tidsreglage', () => {
  test('reglaget visar prognosen för vald timme och Nu går tillbaka', {
    annotation: { type: 'testfall', description: 'TC-TID-01' }
  }, async ({ appen: page, api }) => {
    const r = page.locator('#tidreglage');
    await expect(r).toHaveAttribute('max', '8'); // mockens fil räcker 8 timmar
    await r.fill('3');
    await expect(page.locator('h1')).toHaveText('Prognos');
    await expect(page.locator('#varmast-temp')).toHaveText('+39°'); // en grad varmare per timme i mocken
    await expect(page.locator('#varmast-rubrik')).toHaveText(/^Varmast \S+ \d\d:00$/);
    await expect(page.locator('#status')).toContainText('Prognos för');
    await bild(page, 'Tre timmar framåt');
    // Lagret går att byta med tiden kvar
    await page.getByRole('tab', { name: 'Vind' }).click();
    await expect(page.locator('#varmast-rubrik')).toHaveText(/^Blåsigast \S+ \d\d:00$/);
    await page.getByRole('tab', { name: 'Temperatur' }).click();
    await page.getByRole('button', { name: 'Tillbaka till nu' }).click();
    await expect(page.locator('h1')).toHaveText('Världen just nu');
    await expect(page.locator('#varmast-temp')).toHaveText('+36°');
    await expect(page.locator('#varmast-rubrik')).toHaveText('Varmast just nu');
    await expect(r).toHaveValue('0');
    expect(api.anrop).toBe(0); // allt finns redan i väderfilen
  });

  test('arket visar prognosen för vald timme', {
    annotation: { type: 'testfall', description: 'TC-TID-02' }
  }, async ({ appen: page, api }) => {
    await page.locator('#tidreglage').fill('3');
    await page.locator('#varmast').click();
    await expect(page.locator('#plats-kalla')).toHaveText('data: Open-Meteo');
    await expect(page.locator('#plats-namn')).toHaveText('Alice Springs');
    await expect(page.locator('#plats-under')).toHaveText(/^Prognos \S+ \d\d:00 · /);
    await expect(page.locator('#plats-temp')).toHaveText('+39°');
    await expect(page.locator('#plats-beskr')).toHaveText('Mulet');
    await expect(page.locator('#plats-byar')).toHaveText('byar 14 m/s');
    await expect(page.locator('#plats-timmar .timme')).toHaveCount(6);
    await expect(page.locator('#plats-timmar .tt').first()).toHaveText('+40°');
    expect(api.platser).toBe(1);
    await bild(page, 'Prognos för en plats');
  });

  test('spelaknappen stegar framåt och går att pausa', {
    annotation: { type: 'testfall', description: 'TC-TID-03' }
  }, async ({ appen: page }) => {
    const r = page.locator('#tidreglage');
    await page.getByRole('button', { name: 'Spela upp prognosen' }).click();
    await expect.poll(async () => +(await r.inputValue())).toBeGreaterThan(1);
    await page.getByRole('button', { name: 'Pausa' }).click();
    const stopp = await r.inputValue();
    await page.waitForTimeout(900);
    await expect(r).toHaveValue(stopp);
    // Fortsätter till slutet och stannar där
    await page.getByRole('button', { name: 'Spela upp prognosen' }).click();
    await expect(r).toHaveValue('8', { timeout: 15000 });
    await expect(page.getByRole('button', { name: 'Spela upp prognosen' })).toBeVisible();
  });

  test('utan väderfil visas inget tidsreglage', {
    annotation: { type: 'testfall', description: 'TC-TID-04' }
  }, async ({ page, api }) => {
    api.filNere = true;
    await page.goto('./');
    await expect(page.locator('body')).toHaveAttribute('data-laddat', 'ja');
    await expect(page.locator('#tid')).toBeHidden();
  });
});
