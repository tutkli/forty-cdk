import type { Page } from '@playwright/test';

import { boxOf, el, expect, expectFocused, gotoFixture, test } from './_helpers';

async function lift(page: Page, node: string): Promise<{ x: number; y: number }> {
  const handle = await boxOf(el(page, `handle-${node}`));
  const x = handle.x + handle.width / 2;
  const y = handle.y + handle.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 10);
  await expect(el(page, 'tree')).toHaveAttribute('data-dragging', '');
  return { x, y };
}

test.describe('dragging the nodes of a Tree of the kit', () => {
  test('reaches every place inside an open node, also the upper half of what it shows', async ({
    page,
  }) => {
    await gotoFixture(page, 'kit-tree-drag', { open: 'documents,projects' });
    const { x } = await lift(page, 'notes');

    for (const node of ['resume', 'projects', 'alpha', 'beta', 'music']) {
      const label = await boxOf(el(page, `label-${node}`));
      await page.mouse.move(x, label.y + 3);
      await expect(el(page, `item-${node}`)).toHaveAttribute('data-drop-position', 'before');
      await expect(page.locator('[data-drop-position]')).toHaveCount(1);
    }

    const resume = await boxOf(el(page, 'label-resume'));
    await page.mouse.move(x, resume.y + 3);
    await page.mouse.up();
    await expect(el(page, 'last-event')).toHaveText('notes → parent:documents idx:0');
  });

  test('keeps focus on a node moved with the keyboard under an open one', async ({ page }) => {
    await gotoFixture(page, 'kit-tree-drag', { open: 'documents' });
    await el(page, 'item-notes').focus();
    for (const key of ['Shift+Enter', 'Home', 'ArrowDown', 'Enter']) {
      await page.keyboard.press(key);
    }

    await expect(el(page, 'last-event')).toHaveText('notes → parent:documents idx:0');
    await expectFocused(el(page, 'item-notes'));
    await expect(el(page, 'item-notes')).toHaveAttribute('aria-level', '2');
    await page.keyboard.press('ArrowDown');
    await expectFocused(el(page, 'item-resume'));
  });

  test('goes to the new parent when it is closed', async ({ page }) => {
    await gotoFixture(page, 'kit-tree-drag');
    await el(page, 'item-notes').focus();
    for (const key of ['Shift+Enter', 'ArrowRight', 'Enter']) {
      await page.keyboard.press(key);
    }

    await expect(el(page, 'last-event')).toHaveText('notes → parent:music idx:0');
    await expectFocused(el(page, 'item-music'));
  });

  test('says who the parent will be and the place in it', async ({ page }) => {
    await gotoFixture(page, 'kit-tree-drag', { open: 'documents' });
    await el(page, 'item-notes').focus();
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[aria-live="polite"]')).toContainText('Documents');
    await page.keyboard.press('Escape');
    await expect(el(page, 'tree')).not.toHaveAttribute('data-dragging');
    await expect(el(page, 'last-event')).toBeEmpty();
  });

  test('cancels when the pointer presses Escape, and gives the open node back', async ({
    page,
  }) => {
    await gotoFixture(page, 'kit-tree-drag', { open: 'documents' });
    await lift(page, 'documents');
    await expect(el(page, 'item-resume')).toHaveCount(0);
    await expect(page.locator('[data-for-drag-preview]')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(el(page, 'item-resume')).toBeVisible();
    await expect(page.locator('[data-for-drag-preview]')).toHaveCount(0);
    await page.mouse.up();
    await expect(el(page, 'last-event')).toBeEmpty();
  });

  test('scrolls the page near its edge, for the pointer and for the keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 500, height: 150 });
    await gotoFixture(page, 'kit-tree-drag', { open: 'documents,projects,music' });
    const { x } = await lift(page, 'resume');
    await page.mouse.move(x, 145);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(20);
    await page.keyboard.press('Escape');
    await page.mouse.up();

    await page.evaluate(() => window.scrollTo(0, 0));
    await el(page, 'item-resume').focus();
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.press('End');
    await expect(el(page, 'item-notes')).toBeInViewport();
  });
});
