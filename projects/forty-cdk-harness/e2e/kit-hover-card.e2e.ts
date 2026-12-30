import { type Page } from '@playwright/test';

import { boxOf, el, expect, expectFocused, gotoFixture, test } from './_helpers';

const VERSIONS: readonly { version: string; query: Record<string, string> }[] = [
  { version: 'the kit', query: {} },
  { version: 'the published one', query: { published: '1' } },
];

async function open(page: Page, query: Record<string, string>): Promise<void> {
  await gotoFixture(page, 'kit-hover-card', query);
  await el(page, 'ada').hover();
  await expect(el(page, 'card')).toHaveAttribute('data-side', 'bottom');
}

async function goInto(page: Page, testId: string): Promise<void> {
  const { x, y, width, height } = await boxOf(el(page, testId));
  await page.mouse.move(x + width / 2, y + height / 2, { steps: 12 });
}

for (const { version, query } of VERSIONS) {
  test.describe(`HoverCard, on ${version}`, () => {
    test('lets the pointer in, and stays while its menu is open', async ({ page }) => {
      await open(page, query);
      await goInto(page, 'more');
      await el(page, 'more').click();
      await expect(el(page, 'menu')).toBeVisible();

      await goInto(page, 'share');
      await goInto(page, 'elsewhere');
      await expect(el(page, 'card')).toBeVisible();
      await expect(el(page, 'menu')).toBeVisible();
    });

    test('takes no focus, and gives it back when Escape closes it from inside', async ({
      page,
    }) => {
      await gotoFixture(page, 'kit-hover-card', query);
      await el(page, 'ada').focus();
      await expect(el(page, 'card')).toBeVisible();
      await expectFocused(el(page, 'ada'));

      await el(page, 'follow').focus();
      await page.keyboard.press('Escape');

      await expect(el(page, 'card')).toHaveCount(0);
      await expectFocused(el(page, 'ada'));
    });
  });
}

test('is not clipped by what contains it', async ({ page }) => {
  await open(page, {});
  const { x, y } = await boxOf(el(page, 'card'));
  const seen = await page.evaluate(
    (at) => document.elementFromPoint(at.x, at.y)?.getAttribute('data-testid'),
    { x: x + 6, y: y + 6 },
  );
  expect(seen).toBe('card');
});

test('Escape closes its menu first, and then the card', async ({ page }) => {
  await gotoFixture(page, 'kit-hover-card');
  await el(page, 'ada').focus();
  await expect(el(page, 'card')).toBeVisible();
  await el(page, 'more').focus();
  await page.keyboard.press('Enter');
  await expectFocused(el(page, 'share'));

  await page.keyboard.press('Escape');
  await expect(el(page, 'menu')).toHaveCount(0);
  await expect(el(page, 'card')).toBeVisible();
  await expectFocused(el(page, 'more'));

  await page.keyboard.press('Escape');
  await expect(el(page, 'card')).toHaveCount(0);
  await expectFocused(el(page, 'ada'));
});
