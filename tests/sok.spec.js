const { test, expect, bild } = require('./hjalp');

async function oppnaSok(page) {
  await page.getByRole('button', { name: 'Sök plats' }).click();
  return page.locator('#sok-falt');
}

test.describe('Sök plats', () => {
  test('sökning hittar orter som inte finns på globen', {
    annotation: { type: 'testfall', description: 'TC-SOK-01' }
  }, async ({ appen: page, api }) => {
    const falt = await oppnaSok(page);
    await expect(falt).toBeFocused();
    await falt.fill('Uppsala');
    const traff = page.locator('.traff');
    await expect(traff).toHaveCount(1);
    await expect(traff).toContainText('Uppsala län, Sverige');
    await traff.click();
    await expect(page.locator('#sokruta')).toBeHidden();
    await expect(page.locator('#plats-namn')).toHaveText('Uppsala');
    await expect(page.locator('#plats-under')).toHaveText('Uppsala län, Sverige');
    await expect(page.locator('#plats-kalla')).toHaveText('data: Open-Meteo');
    expect(api.platser).toBe(1);
    await bild(page, 'Uppsala från sökningen');
  });

  test('orter med samma namn skiljs åt med område och land', {
    annotation: { type: 'testfall', description: 'TC-SOK-02' }
  }, async ({ appen: page }) => {
    const falt = await oppnaSok(page);
    await falt.fill('paris');
    const traff = page.locator('.traff');
    await expect(traff).toHaveCount(2);
    await expect(traff.nth(0)).toContainText('Frankrike');
    await expect(traff.nth(1)).toContainText('Texas');
    await bild(page, 'Sökträffar');
    await falt.press('Enter'); // första träffen
    await expect(page.locator('#plats-namn')).toHaveText('Paris');
    await expect(page.locator('#plats-under')).toContainText('Frankrike');
  });

  test('utan nät går det att söka bland globens städer', {
    annotation: { type: 'testfall', description: 'TC-SOK-03' }
  }, async ({ appen: page, api }) => {
    api.nere = true;
    const falt = await oppnaSok(page);
    await falt.fill('malmo');
    await expect(page.locator('#sok-info')).toContainText('söker bara bland globens städer');
    await page.locator('.traff', { hasText: 'Malmö' }).click();
    await expect(page.locator('#plats-namn')).toHaveText('Malmö');
    await expect(page.locator('#plats-kalla')).toContainText('Från väderfilen');
  });

  test('senaste sökningar visas när fältet är tomt', {
    annotation: { type: 'testfall', description: 'TC-SOK-04' }
  }, async ({ appen: page }) => {
    let falt = await oppnaSok(page);
    await expect(page.locator('.traff')).toHaveCount(0);
    await falt.fill('Uppsala');
    await page.locator('.traff').click();
    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-laddat', 'ja');
    falt = await oppnaSok(page);
    await expect(page.locator('#sok-info')).toHaveText('Senaste sökningar');
    await page.locator('.traff', { hasText: 'Uppsala' }).click();
    await expect(page.locator('#plats-namn')).toHaveText('Uppsala');
  });

  test('servern frågas en gång när man skrivit klart och inte under spärr', {
    annotation: { type: 'testfall', description: 'TC-SOK-05' }
  }, async ({ appen: page, api }) => {
    const falt = await oppnaSok(page);
    await falt.pressSequentially('Uppsala', { delay: 20 });
    await expect(page.locator('.traff')).toHaveCount(1);
    expect(api.sokningar).toEqual(['uppsala']);
    await page.evaluate(() => localStorage.setItem('vaderglob-sparr', JSON.stringify({ till: Date.now() + 3600000, typ: 'timme' })));
    await falt.fill('Oslo');
    await expect(page.locator('#sok-info')).toContainText('upptagen');
    await expect(page.locator('.traff')).toHaveText(['Oslo']);
    await page.waitForTimeout(600);
    expect(api.sokningar).toEqual(['uppsala']);
  });

  test('okänd ort ger ett tydligt meddelande och sökningen går att stänga', {
    annotation: { type: 'testfall', description: 'TC-SOK-06' }
  }, async ({ appen: page }) => {
    const falt = await oppnaSok(page);
    await falt.fill('xyzxyz');
    await expect(page.locator('#sok-info')).toHaveText('Ingen ort hittades. Kontrollera stavningen.');
    await page.getByRole('button', { name: 'Avbryt' }).click();
    await expect(page.locator('#sokruta')).toBeHidden();
  });

  test('rubriken och knapparna får plats på en smal skärm', {
    annotation: { type: 'testfall', description: 'TC-SOK-07' }
  }, async ({ appen: page }) => {
    // Både med ett smalt typsnitt och ett brett (som reservtypsnittet i CI)
    for (const [width, typsnitt] of [[360, 'monospace'], [360, 'sans-serif'], [375, 'monospace'], [390, 'sans-serif'], [440, 'monospace']]) {
      await page.locator('h1').evaluate((e, t) => { e.style.fontFamily = t; }, typsnitt);
      await page.setViewportSize({ width, height: 800 });
      const h = await page.locator('h1').evaluate((e) => {
        const r = document.createRange();
        r.selectNodeContents(e);
        return r.getBoundingClientRect().right;
      });
      const forsta = await page.locator('#sok').boundingBox();
      const sista = await page.locator('#uppdatera').boundingBox();
      expect(forsta.x, 'bredd ' + width).toBeGreaterThan(h);
      expect(forsta.width).toBeGreaterThanOrEqual(44);
      expect(sista.x + sista.width).toBeLessThanOrEqual(width - 19);
    }
  });
});
