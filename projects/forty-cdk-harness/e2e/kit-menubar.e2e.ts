import { el, expect, expectFocused, gotoFixture, test } from './_helpers';

test.describe('Menubar on the kit', () => {
  test('goes from menu to menu with the arrows and brings focus back on Escape', async ({
    page,
  }) => {
    await gotoFixture(page, 'kit-menubar');
    await el(page, 'trigger-file').focus();
    await page.keyboard.press('ArrowDown');
    await expectFocused(el(page, 'item-new'));

    await page.keyboard.press('ArrowRight');
    await expect(el(page, 'menu-file')).toHaveCount(0);
    await expect(el(page, 'menu-edit')).toBeVisible();
    await expectFocused(el(page, 'item-undo'));

    await page.keyboard.press('Escape');
    await expect(el(page, 'menu-edit')).toHaveCount(0);
    await expectFocused(el(page, 'trigger-edit'));
  });

  test('places the menu under its trigger, inside the bar', async ({ page }) => {
    await gotoFixture(page, 'kit-menubar');
    await el(page, 'trigger-edit').click();
    await expect(page.locator('[forMenubar] [data-testid="menu-edit"]')).toBeVisible();

    await expect
      .poll(async () => {
        const trigger = (await el(page, 'trigger-edit').boundingBox())!;
        const menu = (await el(page, 'menu-edit').boundingBox())!;
        const gap = menu.y - trigger.y - trigger.height;
        return [Math.abs(Math.round(menu.x - trigger.x)), Math.round(gap)];
      })
      .toEqual([0, 4]);
  });

  test('switches by hover with focus on the bar, and the keys go on from there', async ({
    page,
  }) => {
    await gotoFixture(page, 'kit-menubar');
    await el(page, 'trigger-edit').hover();
    await expect(el(page, 'menu-edit')).toHaveCount(0);

    await el(page, 'trigger-file').click();
    await expect(el(page, 'menu-file')).toBeVisible();
    await el(page, 'trigger-edit').hover();
    await expect(el(page, 'menu-edit')).toBeVisible();
    await expect(el(page, 'menu-file')).toHaveCount(0);
    await expectFocused(el(page, 'trigger-edit'));

    await page.keyboard.press('ArrowDown');
    await expectFocused(el(page, 'item-undo'));
  });

  test('closes the submenu and goes to the next menu from an item of the submenu', async ({
    page,
  }) => {
    await gotoFixture(page, 'kit-menubar');
    await el(page, 'trigger-file').focus();
    await page.keyboard.press('ArrowDown');
    await expectFocused(el(page, 'item-new'));
    await page.keyboard.press('ArrowDown');
    await expectFocused(el(page, 'item-recent'));
    await page.keyboard.press('ArrowRight');
    await expectFocused(el(page, 'item-notes'));

    await page.keyboard.press('ArrowRight');
    await expect(el(page, 'menu-recent')).toHaveCount(0);
    await expectFocused(el(page, 'item-undo'));
  });

  test('chooses an item, and Tab from a menu leaves the bar', async ({ page }) => {
    await gotoFixture(page, 'kit-menubar');
    await el(page, 'trigger-file').click();
    await el(page, 'item-new').click();
    await expect(el(page, 'chosen')).toHaveText('new');
    await expect(el(page, 'menu-file')).toHaveCount(0);
    await expectFocused(el(page, 'trigger-file'));

    await page.keyboard.press('ArrowDown');
    await expectFocused(el(page, 'item-new'));
    await page.keyboard.press('Tab');
    await expect(el(page, 'menu-file')).toHaveCount(0);
    await expectFocused(el(page, 'after'));
  });
});
