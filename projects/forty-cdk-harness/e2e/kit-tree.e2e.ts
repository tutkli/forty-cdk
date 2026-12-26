import type { Page } from '@playwright/test';
import { el, expect, expectFocused, gotoFixture, scrollTopOf, test } from './_helpers';

async function expectActive(page: Page, value: string): Promise<void> {
  await expect(el(page, value)).toBeVisible();
  const id = await el(page, value).getAttribute('id');
  await expect(el(page, 'tree')).toHaveAttribute('aria-activedescendant', id!);
}

test.describe('a Tree of the kit with only part of its nodes mounted, in a popover', () => {
  test.beforeEach(async ({ page }) => {
    await gotoFixture(page, 'kit-tree');
    await el(page, 'open').click();
    await expect(el(page, 'Branch 0')).toBeVisible();
  });

  test('takes the user to nodes that are not mounted, by arrows, ends and typing', async ({
    page,
  }) => {
    await el(page, 'tree').focus();
    await expectActive(page, 'Branch 0');
    await page.keyboard.press('End');
    await expectActive(page, 'Branch 39');
    await expect(el(page, 'Branch 0')).toHaveCount(0);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('End');
    await expectActive(page, 'Leaf 39-49');
    await expect(el(page, 'Branch 39')).toHaveCount(0);
    await page.keyboard.press('ArrowLeft');
    await expectActive(page, 'Branch 39');
    await page.keyboard.type('branch 1');
    await expectActive(page, 'Branch 1');
  });

  test('acts on the node the user is on after it is scrolled away', async ({ page }) => {
    await el(page, 'tree').focus();
    await page.keyboard.press('ArrowDown');
    await expectActive(page, 'Branch 1');
    await el(page, 'tree').evaluate((tree) => tree.scrollTo({ top: 900 }));
    await expect(el(page, 'Branch 1')).toHaveCount(0);
    await page.keyboard.press('Enter');
    await expect(el(page, 'heard')).toHaveText('Branch 1');
    await expectActive(page, 'Branch 1');
  });

  test('stays where it is scrolled when a node in view is opened and closed', async ({ page }) => {
    await el(page, 'tree').evaluate((tree) => tree.scrollTo({ top: 720 }));
    const toggle = el(page, 'Branch 22').locator('[forTreeItemToggle]');
    await toggle.click();
    await expect(el(page, 'Leaf 22-0')).toBeVisible();
    await expect.poll(() => scrollTopOf(el(page, 'tree'))).toBe(720);
    await toggle.click();
    await expect(el(page, 'Leaf 22-0')).toHaveCount(0);
    await expect.poll(() => scrollTopOf(el(page, 'tree'))).toBe(720);
    await expectFocused(el(page, 'tree'));
    await expectActive(page, 'Branch 22');
  });

  test('a menu in a node keeps its keys and its presses, and gives focus back', async ({
    page,
  }) => {
    await el(page, 'menu of Branch 1').click();
    await expectFocused(el(page, 'rename'));
    await page.keyboard.press('ArrowDown');
    await expectFocused(el(page, 'delete'));
    await page.keyboard.press('Escape');
    await expect(el(page, 'menu')).toHaveCount(0);
    await expect(el(page, 'panel')).toBeVisible();
    await expectFocused(el(page, 'menu of Branch 1'));

    await page.keyboard.press('Enter');
    await expectFocused(el(page, 'rename'));
    await el(page, 'delete').click();
    await expect(el(page, 'menu')).toHaveCount(0);
    await expectFocused(el(page, 'menu of Branch 1'));
    await expect(el(page, 'heard')).toHaveText('');
    await expect(el(page, 'Branch 1')).toHaveAttribute('aria-expanded', 'false');
  });

  test('a menu in a node closes with Tab and leaves the popover open', async ({ page }) => {
    await el(page, 'menu of Branch 1').click();
    await expectFocused(el(page, 'rename'));
    await page.keyboard.press('Tab');
    await expect(el(page, 'menu')).toHaveCount(0);
    await expect(el(page, 'panel')).toBeVisible();
    await expect(el(page, 'heard')).toHaveText('');
  });

  test('a Combobox in a node is typed into and closes on its own', async ({ page }) => {
    const owner = el(page, 'owner of Branch 1');
    await owner.click();
    await expectFocused(owner);
    await page.keyboard.type('b');
    await expect(el(page, 'owners')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(el(page, 'owners')).toHaveCount(0);
    await expect(el(page, 'panel')).toBeVisible();
    await expectFocused(owner);

    await page.keyboard.press('ArrowDown');
    await el(page, 'bea').click();
    await expect(el(page, 'chosen')).toHaveText('Bea');
    await expect(el(page, 'heard')).toHaveText('');
    await expectFocused(owner);

    await page.keyboard.press('ArrowDown');
    await expect(el(page, 'owners')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(el(page, 'owners')).toHaveCount(0);
    await expect(el(page, 'panel')).toBeVisible();
    await expect(owner).not.toBeFocused();
  });
});
