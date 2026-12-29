import { el, expect, expectFocused, gotoFixture, test } from './_helpers';

test.describe('Tabs of the kit with one list hidden at each width', () => {
  for (const [shown, width] of [
    ['wide', 900],
    ['narrow', 400],
  ] as const) {
    test(`Tab enters the ${shown} list at the selected tab and leaves it`, async ({ page }) => {
      await page.setViewportSize({ width, height: 600 });
      await gotoFixture(page, 'kit-tabs-two-lists');
      await el(page, 'before').focus();
      await page.keyboard.press('Tab');
      await expectFocused(el(page, `${shown}-b`));
      await page.keyboard.press('ArrowLeft');
      await expectFocused(el(page, `${shown}-a`));
      await expect(el(page, 'panel-a')).toBeVisible();
      await page.keyboard.press('Tab');
      await expectFocused(el(page, 'panel-a'));
      await page.keyboard.press('Shift+Tab');
      await expectFocused(el(page, `${shown}-a`));
    });
  }

  test('Tab reaches the other list after the window changes', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 600 });
    await gotoFixture(page, 'kit-tabs-two-lists');
    await el(page, 'wide-c').click();
    await page.setViewportSize({ width: 400, height: 600 });
    await expect(el(page, 'narrow-c')).toBeVisible();
    await expect(el(page, 'narrow-c')).toHaveAttribute('tabindex', '0');
    await el(page, 'before').focus();
    await page.keyboard.press('Tab');
    await expectFocused(el(page, 'narrow-c'));
  });
});
