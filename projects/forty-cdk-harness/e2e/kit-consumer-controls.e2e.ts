import type { Page } from '@playwright/test';
import { el, expect, expectFocused, gotoFixture, test } from './_helpers';

async function openMenu(page: Page): Promise<void> {
  await el(page, 'menu-trigger').click();
  await expect(el(page, 'menu')).toBeVisible();
  await expectFocused(el(page, 'apple'));
}

test.describe('controls of the application in a kit surface', () => {
  test.beforeEach(({ page }) => gotoFixture(page, 'kit-consumer-controls'));

  test('the user types in a field of a menu, and Tab goes on in the menu', async ({ page }) => {
    await openMenu(page);
    await el(page, 'menu-field').click();
    await page.keyboard.type('a b');
    await expect(el(page, 'menu-field')).toHaveValue('a b');
    await page.keyboard.press('Home');
    await page.keyboard.type('x');
    await expect(el(page, 'menu-field')).toHaveValue('xa b');
    await expectFocused(el(page, 'menu-field'));

    await page.keyboard.press('Tab');
    await expect(el(page, 'menu-field')).not.toBeFocused();
    await expect(el(page, 'menu')).toBeVisible();
  });

  test('Tab leaves a menu from its last control', async ({ page }) => {
    await openMenu(page);
    await el(page, 'apply').focus();
    await page.keyboard.press('Tab');
    await expect(el(page, 'menu')).toHaveCount(0);
  });

  test('Tab goes from a field of a submenu to its next control, and then leaves', async ({
    page,
  }) => {
    await openMenu(page);
    await el(page, 'more-trigger').click();
    await expect(el(page, 'more')).toBeVisible();
    await el(page, 'more-field').click();
    await page.keyboard.type('ch');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.type('x');
    await expect(el(page, 'more-field')).toHaveValue('cxh');

    await page.keyboard.press('Tab');
    await expectFocused(el(page, 'more-clear'));
    await page.keyboard.press('Tab');
    await expect(el(page, 'more')).toHaveCount(0);
    await expect(el(page, 'menu')).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement?.localName)).not.toBe('body');
  });

  test('the user types in a field of a Select', async ({ page }) => {
    await el(page, 'size-trigger').click();
    await el(page, 'size-field').click();
    await page.keyboard.type('x l');
    await expect(el(page, 'size-field')).toHaveValue('x l');
    await expect(el(page, 'size')).toBeVisible();
  });

  test('a press in a web component of the menu leaves it open', async ({ page }) => {
    await openMenu(page);
    await el(page, 'shadow').locator('button').click();
    await expect(el(page, 'pressed')).toHaveText('true');
    await expect(el(page, 'menu')).toBeVisible();
  });

  test('a press in a frame of the menu leaves it open', async ({ page }) => {
    await openMenu(page);
    await page.frameLocator('[data-testid=inner-frame]').locator('#in').click();
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.getAttribute('data-testid')))
      .toBe('inner-frame');
    await expect(el(page, 'menu')).toBeVisible();
  });

  test('a press in a frame of the page closes the menu', async ({ page }) => {
    await openMenu(page);
    await page.frameLocator('[data-testid=frame]').locator('#in').click();
    await expect(el(page, 'menu')).toHaveCount(0);
  });

  test('each press closes one of two unrelated surfaces', async ({ page }) => {
    await el(page, 'open-both').click();
    await expect(el(page, 'menu')).toBeVisible();
    await expect(el(page, 'size')).toBeVisible();

    await el(page, 'outside').click();
    await expect(el(page, 'size')).toHaveCount(0);
    await expect(el(page, 'menu')).toBeVisible();
    await el(page, 'outside').click();
    await expect(el(page, 'menu')).toHaveCount(0);
  });

  for (const key of ['Escape', 'Tab'] as const) {
    test(`${key} in a submenu leaves the surface under the menu open`, async ({ page }) => {
      await el(page, 'open-menu-last').click();
      await expect(el(page, 'size')).toBeVisible();
      await expectFocused(el(page, 'apple'));
      await el(page, 'more-trigger').focus();
      await page.keyboard.press('ArrowRight');
      await expectFocused(el(page, 'cherry'));

      await page.keyboard.press(key);
      await expect(el(page, 'more')).toHaveCount(0);
      await expect(el(page, 'menu')).toHaveCount(key === 'Tab' ? 0 : 1);
      await expectFocused(el(page, key === 'Tab' ? 'after-menu' : 'more-trigger'));
      await expect(el(page, 'size')).toBeVisible();
    });
  }

  test('the user types in a field in the shadow root of an item', async ({ page }) => {
    await openMenu(page);
    const field = el(page, 'quantity').locator('input');
    await field.focus();
    await page.keyboard.type('1 2');
    await page.keyboard.press('Enter');
    await expect(field).toHaveValue('1 2');
    await expect(el(page, 'menu')).toBeVisible();
  });

  test('Enter follows a link in the shadow root of an item', async ({ page }) => {
    await openMenu(page);
    await el(page, 'quantity').locator('a').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#there$/);
    await expect(el(page, 'menu')).toHaveCount(0);
  });

  test('focus stays in the tabs when the one that has it leaves a shadow root', async ({
    page,
  }) => {
    const tabs = el(page, 'tabs').locator('button');
    await tabs.nth(0).focus();
    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(1)).toBeFocused();
    await page.keyboard.press('x');
    await expect(tabs).toHaveCount(2);
    await expect(tabs.nth(0)).toBeFocused();
  });
});
