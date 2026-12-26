import { el, expect, expectFocused, gotoFixture, test } from './_helpers';

test.describe('a kit surface written in something that listens', () => {
  test.beforeEach(({ page }) => gotoFixture(page, 'kit-in-place'));

  test('Escape gives focus back to the button of the cell', async ({ page }) => {
    await el(page, 'menu-trigger').focus();
    await page.keyboard.press('Enter');
    await expectFocused(el(page, 'menu-item'));
    await page.keyboard.press('Escape');
    await expect(el(page, 'menu')).toHaveCount(0);
    await expectFocused(el(page, 'menu-trigger'));
  });

  test('Tab closes the menu of a cell', async ({ page }) => {
    await el(page, 'menu-trigger').focus();
    await page.keyboard.press('Enter');
    await expectFocused(el(page, 'menu-item'));
    await page.keyboard.press('Tab');
    await expect(el(page, 'menu')).toHaveCount(0);
  });

  for (const [trigger, surface] of [
    ['menu-trigger', 'menu'],
    ['column-trigger', 'column'],
    ['size-trigger', 'size'],
    ['kind-trigger', 'kind'],
  ] as const) {
    test(`a press between the items of ${surface} is not for what is around it`, async ({
      page,
    }) => {
      await el(page, trigger).click();
      await expect(el(page, surface)).toBeVisible();
      await el(page, surface).click({ position: { x: 4, y: 4 } });
      await expect(el(page, surface)).toBeVisible();
      await expect(el(page, 'heard')).toHaveText('');
      await expect(el(page, 'row')).toHaveAttribute('aria-selected', 'false');
    });
  }

  test('a drag from the menu of a column does not move the column', async ({ page }) => {
    await el(page, 'column-trigger').click();
    const box = (await el(page, 'column-item').boundingBox())!;
    await page.mouse.move(box.x + 5, box.y + 5);
    await page.mouse.down();
    await page.mouse.move(box.x + 60, box.y + 5, { steps: 5 });
    await expect(el(page, 'header')).not.toHaveAttribute('data-dragging');
    await page.mouse.up();
  });

  test('a right click on a menu does not open the one of the area around it', async ({ page }) => {
    await el(page, 'inner-trigger').click();
    await el(page, 'inner-item').click({ button: 'right' });
    await expect(el(page, 'area-menu')).toHaveCount(0);
  });

  for (const [name, option, value] of [
    ['size', 'size-large', 'large'],
    ['kind', 'kind-folder', 'folder'],
  ] as const) {
    test(`the option pressed in ${name} is selected, and focus goes back`, async ({ page }) => {
      const trigger = el(page, `${name}-trigger`);
      await trigger.click();
      await el(page, option).click();
      await expect(el(page, name)).toHaveCount(0);
      await expect(trigger).toHaveText(value);
      await expectFocused(trigger);
      await expect(el(page, 'heard')).toHaveText('');
    });

    test(`the arrows stay in ${name}, and Escape closes only it`, async ({ page }) => {
      const trigger = el(page, `${name}-trigger`);
      await trigger.focus();
      await page.keyboard.press('ArrowDown');
      await expect(el(page, name)).toBeVisible();
      await expect(el(page, name).getByRole('option').first()).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await expectFocused(el(page, option));
      await page.keyboard.press('Escape');
      await expect(el(page, name)).toHaveCount(0);
      await expectFocused(trigger);
      await expect(trigger).toHaveText('none');
    });
  }
});
