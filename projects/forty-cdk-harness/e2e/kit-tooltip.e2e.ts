import { boxOf, el, expect, expectFocused, gotoFixture, test } from './_helpers';

const VERSIONS: readonly { version: string; query: Record<string, string> }[] = [
  { version: 'the kit', query: {} },
  { version: 'the published one', query: { published: '1' } },
];

for (const { version, query } of VERSIONS) {
  test.describe(`Tooltip, on ${version}`, () => {
    test('describes its trigger and leaves the name alone', async ({ page }) => {
      await gotoFixture(page, 'kit-tooltip', query);
      await el(page, 'save').hover();
      await expect(el(page, 'save-tip')).toBeVisible();

      await expect(el(page, 'save')).toHaveAccessibleName('Save');
      await expect(el(page, 'save')).toHaveAccessibleDescription('Writes the file');
    });

    test('is not clipped by what contains it', async ({ page }) => {
      await gotoFixture(page, 'kit-tooltip', query);
      await el(page, 'save').hover();
      await expect(el(page, 'save-tip')).toHaveAttribute('data-side', 'bottom');

      const { x, y, width, height } = await boxOf(el(page, 'save-tip'));
      const seen = await page.evaluate(
        (at) => document.elementFromPoint(at.x, at.y)?.getAttribute('data-testid'),
        { x: x + width / 2, y: y + height - 3 },
      );
      expect(seen).toBe('save-tip');
    });

    test('stays open under the pointer, and a press on it presses nothing', async ({ page }) => {
      await gotoFixture(page, 'kit-tooltip', query);
      await el(page, 'save').hover();
      await expect(el(page, 'save-tip')).toHaveAttribute('data-side', 'bottom');
      const { x, y, width, height } = await boxOf(el(page, 'save-tip'));

      await page.mouse.move(x + width / 2, y + height / 2, { steps: 12 });
      await page.mouse.down();
      await page.mouse.up();

      await expect(el(page, 'save-tip')).toBeVisible();
      await expect(el(page, 'presses')).toHaveText('0');
    });

    test('opens on a menu item without entering its name', async ({ page }) => {
      await gotoFixture(page, 'kit-tooltip', query);
      await el(page, 'more').click();
      await el(page, 'copy').hover();
      await expect(el(page, 'copy-tip')).toBeVisible();

      await expect(el(page, 'copy')).toHaveAccessibleName('Copy');
      await page.keyboard.press('Escape');
      await expect(el(page, 'copy-tip')).toHaveCount(0);
      await expect(el(page, 'menu')).toBeVisible();
    });

    test('lets a press on its trigger close the menu below', async ({ page }) => {
      await gotoFixture(page, 'kit-tooltip', query);
      await el(page, 'more').click();
      await expect(el(page, 'menu')).toBeVisible();
      await el(page, 'info').hover();
      await expect(el(page, 'info-tip')).toBeVisible();

      await el(page, 'info').click();

      await expect(el(page, 'menu')).toHaveCount(0);
      await expect(el(page, 'info-tip')).toHaveCount(0);
    });
  });
}

test('keyboard focus opens it and Escape closes it without moving focus', async ({ page }) => {
  await gotoFixture(page, 'kit-tooltip');
  await el(page, 'before').focus();
  await el(page, 'save').focus();
  await expect(el(page, 'save-tip')).toBeVisible();

  await page.keyboard.press('Escape');

  await expect(el(page, 'save-tip')).toHaveCount(0);
  await expectFocused(el(page, 'save'));
});
