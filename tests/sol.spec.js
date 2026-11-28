const { test, expect, bild } = require('./hjalp');

test.describe('Dag och natt', () => {
  test('solens position stämmer vid solstånd och dagjämning', {
    annotation: { type: 'testfall', description: 'TC-SOL-01' }
  }, async ({ appen: page }) => {
    const p = await page.evaluate(() => ({
      sommar: window.GlobSol.subsolar(Date.parse('2026-06-21T12:00:00Z')),
      vinter: window.GlobSol.subsolar(Date.parse('2026-12-21T12:00:00Z')),
      var: window.GlobSol.subsolar(Date.parse('2026-03-20T12:00:00Z')),
      kvall: window.GlobSol.subsolar(Date.parse('2026-11-28T21:00:00Z'))
    }));
    expect(p.sommar.lat).toBeCloseTo(23.44, 0);   // kräftans vändkrets
    expect(Math.abs(p.sommar.lon)).toBeLessThan(2); // kl 12 UTC står solen över Greenwich
    expect(p.vinter.lat).toBeCloseTo(-23.44, 0);  // stenbockens vändkrets
    expect(Math.abs(p.var.lat)).toBeLessThan(0.5); // ekvatorn
    // Lördag kväll 22:00 svensk tid: solen över Stilla havet söder om ekvatorn
    expect(p.kvall.lat).toBeLessThan(-20);
    expect(p.kvall.lon).toBeGreaterThan(-145);
    expect(p.kvall.lon).toBeLessThan(-130);
  });

  test('nattsidan av globen är mörkare än dagsidan', {
    annotation: { type: 'testfall', description: 'TC-SOL-02' }
  }, async ({ appen: page }) => {
    const ljus = await page.evaluate(async () => {
      // Samma temperatur överallt, solen rakt över 0°N 0°Ö
      const grid = { lats: [80, 0, -80], lons: [-180, -90, 0, 90], v: [[10, 10, 10, 10], [10, 10, 10, 10], [10, 10, 10, 10]] };
      const url = window.GlobFarg.textur(grid, 360, 'temp', { lat: 0, lon: 0 });
      const img = new Image();
      await new Promise((r) => { img.onload = r; img.src = url; });
      const cv = document.createElement('canvas');
      cv.width = 360; cv.height = 180;
      const ctx = cv.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const px = (lon, lat) => {
        const d = ctx.getImageData(Math.round((lon + 180) / 360 * 359), Math.round((90 - lat) / 180 * 179), 1, 1).data;
        return d[0] + d[1] + d[2];
      };
      return { dag: px(0, 0), skymning: px(93, 0), natt: px(179, 0) };
    });
    expect(ljus.natt).toBeLessThan(ljus.dag * 0.6);
    expect(ljus.skymning).toBeGreaterThan(ljus.natt);
    expect(ljus.skymning).toBeLessThan(ljus.dag);
  });

  test('knappen slår av och på dag och natt och valet sparas', {
    annotation: { type: 'testfall', description: 'TC-SOL-03' }
  }, async ({ appen: page }) => {
    const knapp = page.locator('#dagnatt');
    await expect(knapp).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('body')).toHaveAttribute('data-dagnatt', 'pa');
    await bild(page, 'Dag och natt');
    await knapp.click();
    await expect(knapp).toHaveAttribute('aria-pressed', 'false');
    await expect(knapp).toHaveAttribute('aria-label', 'Dag och natt: av');
    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-dagnatt', 'av');
  });
});
