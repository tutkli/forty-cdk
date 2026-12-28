import type { Page } from '@playwright/test';

import { el, expect, gotoFixture, test } from './_helpers';

const activeIndex = (page: Page): Promise<string | null> =>
  el(page, 'input').evaluate((input) => {
    const id = input.getAttribute('aria-activedescendant');
    return (id && document.getElementById(id)?.getAttribute('data-index')) || null;
  });

const scrollBy = (page: Page, distance: number): Promise<number> =>
  el(page, 'content').evaluate(async (list, by) => {
    list.scrollTop += by;
    for (let frame = 0; frame < 4; frame++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    return Math.round(list.scrollTop);
  }, distance);

test.describe('a virtualized Combobox of the kit', () => {
  test.beforeEach(async ({ page }) => {
    await gotoFixture(page, 'kit-combobox-virtualized');
    await el(page, 'input').focus();
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => activeIndex(page)).toBe('0');
  });

  test('scrolls evenly back to the highlighted option', async ({ page }) => {
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => activeIndex(page)).toBe('2');

    expect(await scrollBy(page, 1800)).toBe(1800);
    await expect.poll(() => activeIndex(page)).toBeNull();

    for (let top = 1710; top >= 0; top -= 90) {
      expect(await scrollBy(page, -90)).toBe(top);
    }
    expect(await activeIndex(page)).toBe('2');
  });

  test('shows the option that the keyboard goes to', async ({ page }) => {
    await page.keyboard.press('End');
    await expect.poll(() => activeIndex(page)).toBe('999');
    await expect(page.locator('[data-index="999"]')).toBeInViewport();

    await page.keyboard.press('Home');
    await expect.poll(() => activeIndex(page)).toBe('0');
    await expect(page.locator('[data-index="0"]')).toBeInViewport();
  });
});
