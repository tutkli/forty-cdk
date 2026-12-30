import { type Page } from '@playwright/test';

import { boxOf, clickOutside, el, expect, expectFocused, gotoFixture, test } from './_helpers';

const VERSIONS: readonly { version: string; query: Record<string, string> }[] = [
  { version: 'the kit', query: {} },
  { version: 'the published one', query: { published: '1' } },
];

async function openAt(page: Page, query: Record<string, string>): Promise<void> {
  await gotoFixture(page, 'kit-popover', query);
  await el(page, 'trigger').click();
  await expect(el(page, 'arrow')).toHaveAttribute('data-side', /.+/);
}

async function middleOf(page: Page, testId: string): Promise<{ x: number; y: number }> {
  const { x, y, width, height } = await boxOf(el(page, testId));
  return { x: x + width / 2, y: y + height / 2 };
}

for (const { version, query } of VERSIONS) {
  test.describe(`Popover, on ${version}`, () => {
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      test(`the arrow points at the trigger from its ${side}`, async ({ page }) => {
        await openAt(page, { ...query, side });
        await expect(el(page, 'content')).toHaveAttribute('data-side', side);

        const across = side === 'top' || side === 'bottom' ? 'x' : 'y';
        const along = across === 'x' ? 'y' : 'x';
        await expect
          .poll(async () => {
            const [arrow, trigger] = [
              await middleOf(page, 'arrow'),
              await middleOf(page, 'trigger'),
            ];
            return Math.abs(arrow[across] - trigger[across]);
          })
          .toBeLessThanOrEqual(1);

        const card = await boxOf(el(page, 'content'));
        const edge = {
          top: card.y + card.height,
          bottom: card.y,
          left: card.x + card.width,
          right: card.x,
        }[side];
        expect(Math.abs((await middleOf(page, 'arrow'))[along] - edge)).toBeLessThanOrEqual(1.5);
      });
    }

    test('nothing clips the half of the arrow that comes out', async ({ page }) => {
      await openAt(page, query);
      const { x, y } = await boxOf(el(page, 'arrow'));
      const seen = await page.evaluate(
        (at) => document.elementFromPoint(at.x + 6, at.y + 2)?.getAttribute('data-testid'),
        { x, y },
      );
      expect(seen).toBe('arrow');
    });

    test('at the edge of the page the arrow keeps its padding to the corner', async ({ page }) => {
      await openAt(page, { ...query, atEdge: '1' });
      await expect
        .poll(async () => {
          const [arrow, card] = [await boxOf(el(page, 'arrow')), await boxOf(el(page, 'content'))];
          return Math.round(arrow.x - card.x);
        })
        .toBeGreaterThanOrEqual(12);
    });

    test('goes to its anchor and not to its trigger', async ({ page }) => {
      await openAt(page, { ...query, anchored: '1' });
      await expect
        .poll(async () => {
          const [arrow, phrase] = [await middleOf(page, 'arrow'), await middleOf(page, 'phrase')];
          return Math.abs(arrow.x - phrase.x);
        })
        .toBeLessThanOrEqual(1);
    });

    test('in a right-to-left region it aligns its start to the right', async ({ page }) => {
      await openAt(page, { ...query, rtl: '1' });
      await expect(el(page, 'content')).toHaveCSS('direction', 'rtl');
      await expect
        .poll(async () => {
          const [card, trigger] = [
            await boxOf(el(page, 'content')),
            await boxOf(el(page, 'trigger')),
          ];
          return Math.abs(Math.round(card.x + card.width - (trigger.x + trigger.width)));
        })
        .toBe(0);
      const origin = await el(page, 'content').evaluate((node) =>
        node.style.getPropertyValue('--for-floating-content-transform-origin'),
      );
      expect(origin).toBe('right top');
    });

    test('takes focus where it is told, and Tab goes on after the trigger', async ({ page }) => {
      await openAt(page, query);
      await expectFocused(el(page, 'apply'));

      await page.keyboard.press('Tab');
      await expectFocused(el(page, 'after'));
      await expect(el(page, 'content')).toHaveCount(0);
    });
  });
}

for (const within of ['dialog', 'drawer']) {
  test.describe(`Popover on the kit inside a published ${within}`, () => {
    test.beforeEach(async ({ page }) => {
      await gotoFixture(page, 'kit-popover', { within });
      await el(page, 'help').click();
      await expectFocused(el(page, 'ok'));
    });

    test('is not clipped by it, and can be pressed', async ({ page }) => {
      const outer = await boxOf(el(page, 'outer'));
      const inner = await boxOf(el(page, 'inner'));
      expect(inner.y + inner.height).toBeGreaterThan(outer.y + outer.height);

      const at = { x: inner.x + inner.width - 4, y: inner.y + inner.height - 4 };
      await page.mouse.click(at.x, at.y);
      await expect(el(page, 'inner')).toBeVisible();
      await expect(el(page, 'outer')).toBeVisible();
    });

    test('closes alone with Escape, and gives focus back to its trigger', async ({ page }) => {
      await page.keyboard.press('Escape');
      await expect(el(page, 'inner')).toHaveCount(0);
      await expect(el(page, 'outer')).toBeVisible();
      await expectFocused(el(page, 'help'));

      await page.keyboard.press('Escape');
      await expect(el(page, 'outer')).toHaveCount(0);
    });

    test('closes alone with a press outside both', async ({ page }) => {
      await clickOutside(page);
      await expect(el(page, 'inner')).toHaveCount(0);
      await expect(el(page, 'outer')).toBeVisible();
    });
  });
}
