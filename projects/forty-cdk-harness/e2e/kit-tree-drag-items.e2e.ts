import type { Page } from '@playwright/test';

import {
  boxOf,
  el,
  expect,
  expectFocused,
  gesturePointer,
  gotoFixture,
  scrollTopOf,
  test,
} from './_helpers';

async function press(page: Page, ...keys: readonly string[]): Promise<void> {
  for (const key of keys) {
    await page.keyboard.press(key);
  }
}

test.describe('dragging the nodes of a Tree of the kit with [items]', () => {
  test('scrolls near an edge, keeps the drag of the node it unmounts, and drops there @mobile', async ({
    page,
  }) => {
    await gotoFixture(page, 'kit-tree-drag-items');
    const tree = await boxOf(el(page, 'tree'));
    const handle = await boxOf(el(page, 'handle-b1'));
    const x = handle.x + handle.width / 2;
    const pointer = gesturePointer(page);
    await pointer.down(x, handle.y + handle.height / 2);
    await pointer.move(x, handle.y + 40);
    await expect(el(page, 'tree')).toHaveAttribute('data-dragging', '');
    await pointer.move(x, tree.y + tree.height - 4);

    await expect.poll(() => scrollTopOf(el(page, 'tree'))).toBeGreaterThan(900);
    await expect(el(page, 'b1')).toHaveCount(0);
    await expect(el(page, 'tree')).toHaveAttribute('data-dragging', '');
    await expect(page.locator('[data-for-drag-preview]')).toHaveText(/b1/);

    const middle = tree.y + tree.height / 2;
    await pointer.move(x, middle);
    const marked = page.locator('[data-drop-position]');
    await expect
      .poll(async () => Math.abs((await boxOf(marked)).y + 15 - middle))
      .toBeLessThanOrEqual(30);
    const anchor = await marked.evaluate((node) => ({
      at: Number((node as HTMLElement).dataset['testid']!.slice(1)),
      side: (node as HTMLElement).dataset['dropPosition'],
    }));
    await pointer.up();
    const index = anchor.side === 'before' ? anchor.at - 1 : anchor.at;
    await expect(el(page, 'last-event')).toHaveText(`b1 → root ${index}`);
    await expect(el(page, 'tree')).not.toHaveAttribute('data-dragging');
    await expect(el(page, 'b1')).toBeVisible();
  });

  test('reaches the last place while the pointer rests at the edge', async ({ page }) => {
    await gotoFixture(page, 'kit-tree-drag-items');
    const tree = await boxOf(el(page, 'tree'));
    const handle = await boxOf(el(page, 'handle-b1'));
    await page.mouse.move(handle.x + 5, handle.y + 5);
    await page.mouse.down();
    await page.mouse.move(handle.x + 5, handle.y + 40);
    await page.mouse.move(handle.x + 5, tree.y + tree.height - 2, { steps: 3 });
    await expect(el(page, 'b199')).toHaveAttribute('data-drop-position', 'after', {
      timeout: 20_000,
    });
    await page.mouse.up();
    await expect(el(page, 'last-event')).toHaveText('b1 → root 199');
  });

  test('goes past the mounted nodes with the keyboard and stays on the node', async ({ page }) => {
    await gotoFixture(page, 'kit-tree-drag-items');
    await el(page, 'tree').focus();
    await press(page, 'ArrowDown', 'Shift+Enter', 'End');
    await expect(el(page, 'b199')).toHaveAttribute('data-drop-position', 'after');
    await expect(el(page, 'b1')).toHaveCount(0);

    await press(page, 'Enter');
    await expect(el(page, 'last-event')).toHaveText('b1 → root 199');
    await expectFocused(el(page, 'tree'));
    await expect(el(page, 'b1')).toBeInViewport();
    await expect(el(page, 'b1')).toHaveAttribute('data-highlighted', '');
    await press(page, 'ArrowUp');
    await expect(el(page, 'b199')).toHaveAttribute('data-highlighted', '');
  });

  test('comes back to the node when the keyboard cancels', async ({ page }) => {
    await gotoFixture(page, 'kit-tree-drag-items');
    await el(page, 'tree').focus();
    await press(page, 'ArrowDown', 'Shift+Enter', 'End');
    await expect(el(page, 'b1')).toHaveCount(0);
    await press(page, 'Escape');
    await expect(el(page, 'b1')).toBeInViewport();
    await expect(el(page, 'b1')).toHaveAttribute('data-highlighted', '');
    await expect(el(page, 'last-event')).toBeEmpty();
  });

  test('drops a branch inside another, and opens it again', async ({ page }) => {
    await gotoFixture(page, 'kit-tree-drag-items');
    await el(page, 'tree').focus();
    await press(page, 'ArrowRight', 'End');
    await expect(el(page, 'b199')).toHaveAttribute('data-highlighted', '');
    await press(page, 'Shift+Enter', 'Home', 'ArrowDown', 'Enter');
    await expect(el(page, 'last-event')).toHaveText('b199 → b0 0');
    await expect(el(page, 'b199')).toHaveAttribute('data-highlighted', '');
    await expect(el(page, 'b199')).toHaveAttribute('aria-level', '2');
    await expect(el(page, 'b199')).toHaveAttribute('aria-posinset', '1');
    await expect(el(page, 'b199')).toHaveAttribute('aria-setsize', '51');
  });
});
