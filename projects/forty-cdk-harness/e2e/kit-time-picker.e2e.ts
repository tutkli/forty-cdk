import { type Locator, type Page } from '@playwright/test';

import { boxOf, clickOutside, el, expect, expectFocused, gotoFixture, test } from './_helpers';

const VERSIONS: readonly { version: string; query: Record<string, string> }[] = [
  { version: 'the kit', query: {} },
  { version: 'the published one', query: { published: '1' } },
];

const NINE = 'slot-32400';
const HALF_PAST_TWO = 'slot-52200';

async function open(page: Page, query: Record<string, string>): Promise<void> {
  await gotoFixture(page, 'kit-time-picker', query);
  await el(page, 'trigger').click();
  await expect(el(page, 'content')).toBeVisible();
}

async function expectShownIn(option: Locator, list: Locator): Promise<void> {
  await expect
    .poll(async () => {
      const [inner, outer] = [await boxOf(option), await boxOf(list)];
      return inner.y >= outer.y - 1 && inner.y + inner.height <= outer.y + outer.height + 1;
    })
    .toBe(true);
}

for (const { version, query } of VERSIONS) {
  test.describe(`TimePicker, on ${version}`, () => {
    test('opens under its anchor, with its width, at the selected time', async ({ page }) => {
      await open(page, query);
      await expectFocused(el(page, HALF_PAST_TWO));
      await expectShownIn(el(page, HALF_PAST_TWO), el(page, 'content'));

      const [box, list] = [await boxOf(el(page, 'box')), await boxOf(el(page, 'content'))];
      expect(Math.abs(list.x - box.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(list.width - box.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(list.y - (box.y + box.height + 4))).toBeLessThanOrEqual(1);
    });

    test('Space selects the time, and does not open the list again', async ({ page }) => {
      await open(page, query);
      await el(page, NINE).focus();
      await page.keyboard.press('Space');
      await expect(el(page, 'content')).toHaveCount(0);
      await expect(el(page, 'value')).toHaveText('09:00');
      await expectFocused(el(page, 'trigger'));
    });

    for (const typed of ['6:3', '06:3']) {
      test(`typing ${typed} finds 06:30 with the list open and closed`, async ({ page }) => {
        await open(page, query);
        await page.keyboard.type(typed);
        await expectFocused(el(page, 'slot-23400'));

        await gotoFixture(page, 'kit-time-picker', query);
        await el(page, 'trigger').focus();
        await page.keyboard.type(typed);
        await expect(el(page, 'value')).toHaveText('06:30');
        await expect(el(page, 'content')).toHaveCount(0);
      });
    }

    test('with the field as the control, it types there and picks in the list', async ({
      page,
    }) => {
      await gotoFixture(page, 'kit-time-picker', { ...query, field: '1' });
      await expect(el(page, 'trigger')).not.toHaveAttribute('role');
      await el(page, 'hour').focus();
      await page.keyboard.type('09');
      await expect(el(page, 'value')).toHaveText('09:30');

      await el(page, 'trigger').click();
      await expectFocused(el(page, 'slot-34200'));
      await el(page, NINE).click();
      await expect(el(page, 'minute')).toHaveText('00');
    });

    test('while modal, its styles place it and the page cannot be used', async ({ page }) => {
      await open(page, { ...query, modal: '1' });
      await expectFocused(el(page, HALF_PAST_TWO));
      await expectShownIn(el(page, HALF_PAST_TWO), el(page, 'content'));

      const { x, width } = await boxOf(el(page, 'content'));
      const viewport = await page.evaluate(() => document.documentElement.clientWidth);
      expect(Math.abs(x + width / 2 - viewport / 2)).toBeLessThanOrEqual(1);
      expect(await el(page, 'before').evaluate((node) => !!node.closest('[inert]'))).toBe(true);

      await page.keyboard.press('Tab');
      await expect(el(page, 'content')).toBeVisible();
      await expect(el(page, 'content').locator(':focus')).toHaveCount(1);

      await clickOutside(page);
      await expect(el(page, 'content')).toHaveCount(0);
    });
  });
}

test('TimePicker on the kit, while modal, gives focus back after a press outside', async ({
  page,
}) => {
  await open(page, { modal: '1' });
  await clickOutside(page);
  await expect(el(page, 'content')).toHaveCount(0);
  await expectFocused(el(page, 'trigger'));
});

for (const within of ['dialog', 'drawer', 'date-picker']) {
  test.describe(`TimePicker on the kit inside a published ${within}`, () => {
    test.beforeEach(async ({ page }) => {
      await gotoFixture(page, 'kit-time-picker', { within });
      await el(page, 'time').click();
      await expect(el(page, 'inner')).toBeVisible();
    });

    test('is not clipped by it, and a time can be pressed', async ({ page }) => {
      const [outer, inner] = [await boxOf(el(page, 'outer')), await boxOf(el(page, 'inner'))];
      expect(inner.y + inner.height).toBeGreaterThan(outer.y + outer.height);

      await el(page, NINE).click();
      await expect(el(page, 'value')).toHaveText('09:00');
      await expect(el(page, 'inner')).toHaveCount(0);
      await expect(el(page, 'outer')).toBeVisible();
      await expectFocused(el(page, 'time'));
      if (within === 'date-picker') {
        await expect(el(page, 'day')).toHaveText('15 9');
      }
    });

    test('closes alone with Escape, and then the outer one closes', async ({ page }) => {
      await page.keyboard.press('Escape');
      await expect(el(page, 'inner')).toHaveCount(0);
      await expect(el(page, 'outer')).toBeVisible();
      await expectFocused(el(page, 'time'));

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
