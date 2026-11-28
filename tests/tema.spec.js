const { test, expect, bild } = require('./hjalp');

test.describe('Tema', () => {
  test('temaknappen växlar auto → ljust → mörkt och sparas', {
    annotation: { type: 'testfall', description: 'TC-TEM-01' }
  }, async ({ appen: page }) => {
    const knapp = page.locator('#tema');
    await expect(knapp).toHaveAttribute('aria-label', 'Tema: auto');
    await knapp.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await bild(page, 'Ljust läge');
    await knapp.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await bild(page, 'Mörkt läge');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});
