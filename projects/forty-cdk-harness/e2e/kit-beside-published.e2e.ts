import type { Page } from '@playwright/test';
import { el, expect, expectFocused, gotoFixture, test } from './_helpers';

/** The test id of what the user sees at the centre of `testid`, or of what is around it. */
function seenAt(page: Page, testid: string): Promise<string | null> {
  return el(page, testid).evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const seen = document.elementFromPoint(left + width / 2, top + height / 2);
    return seen && element.contains(seen)
      ? element.getAttribute('data-testid')
      : (seen?.closest('[data-testid]')?.getAttribute('data-testid') ?? null);
  });
}

async function expectInFront(page: Page, testid: string): Promise<void> {
  await expect(el(page, testid)).toBeVisible();
  await expect.poll(() => seenAt(page, testid)).toBe(testid);
}

test.describe('kit surfaces beside the published overlays', () => {
  test.beforeEach(({ page }) => gotoFixture(page, 'kit-beside-published'));

  test('a tooltip shows in front of the surface it is in', async ({ page }) => {
    await el(page, 'panel-trigger').click();
    await el(page, 'tip-trigger').hover();
    await expectInFront(page, 'tip');
  });

  test('a toast shown from a surface is in front of it and can be used', async ({ page }) => {
    await el(page, 'panel-trigger').click();
    await el(page, 'panel-toast').click();
    await expectInFront(page, 'toasts');
    await el(page, 'toasts').getByRole('button').click();
    await expect(el(page, 'toasts').locator('[forToast]')).toHaveCount(0);
  });

  test('a toast already there stays in front of a surface that opens', async ({ page }) => {
    await el(page, 'show-toast').click();
    await expectInFront(page, 'toasts');
    await el(page, 'panel-trigger').click();
    await expect(el(page, 'panel')).toBeVisible();
    await expectInFront(page, 'toasts');
    await page.keyboard.press('Escape');
    await expect(el(page, 'panel')).toHaveCount(0);
    await expectInFront(page, 'toasts');
  });

  test('a popover opened from a surface is in front of it', async ({ page }) => {
    await el(page, 'panel-trigger').click();
    await el(page, 'more-trigger').click();
    await expectInFront(page, 'more');
    await el(page, 'in-more').click();
    await expect(el(page, 'panel')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(el(page, 'more')).toHaveCount(0);
    await expect(el(page, 'panel')).toBeVisible();
  });

  test('a published list opened from a surface selects', async ({ page }) => {
    await el(page, 'panel-trigger').click();
    await el(page, 'old-trigger').click();
    await expectInFront(page, 'old');
    await el(page, 'old-option').click();
    await expect(el(page, 'old-value')).toHaveText('x');
    await expect(el(page, 'panel')).toBeVisible();
  });

  test('a dialog opened from a surface is in front, with its backdrop behind', async ({ page }) => {
    await el(page, 'panel-trigger').click();
    await el(page, 'panel-dialog').click();
    await expectInFront(page, 'dialog');
    await expect
      .poll(() =>
        page.evaluate(() => document.elementFromPoint(600, 500)?.getAttribute('data-testid')),
      )
      .toBe('backdrop');
    await page.keyboard.press('Escape');
    await expect(el(page, 'dialog')).toHaveCount(0);
  });

  test('a surface opened from a dialog is in front of it, and its tooltip in front of both', async ({
    page,
  }) => {
    await el(page, 'show-dialog').click();
    await el(page, 'inner-trigger').click();
    await expectInFront(page, 'inner');
    await expectFocused(el(page, 'inner-input'));
    await el(page, 'inner-tip-trigger').hover();
    await expectInFront(page, 'inner-tip');
    await page.mouse.move(700, 600);
    await expect(el(page, 'inner-tip')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(el(page, 'inner')).toHaveCount(0);
    await expect(el(page, 'dialog')).toBeVisible();
  });
});

test.describe('what is outside a kit surface beside the published overlays', () => {
  test.beforeEach(({ page }) => gotoFixture(page, 'kit-beside-published'));

  test('a dialog opened by code leaves the surface open and gives focus back to it', async ({
    page,
  }) => {
    await el(page, 'panel-trigger').click();
    await el(page, 'panel-dialog').focus();
    await page.keyboard.press('Enter');
    await expect(el(page, 'dialog')).toBeVisible();
    await expect
      .poll(() => el(page, 'dialog').evaluate((dialog) => dialog.contains(document.activeElement)))
      .toBe(true);
    await expect(el(page, 'panel')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(el(page, 'dialog')).toHaveCount(0);
    await expect(el(page, 'panel')).toBeVisible();
    await expectFocused(el(page, 'panel-dialog'));

    await page.keyboard.press('Escape');
    await expect(el(page, 'panel')).toHaveCount(0);
  });

  test('a press on the backdrop closes only the dialog', async ({ page }) => {
    await el(page, 'panel-trigger').click();
    await el(page, 'panel-dialog').click();
    await expect(el(page, 'dialog')).toBeVisible();
    await page.mouse.click(600, 500);
    await expect(el(page, 'dialog')).toHaveCount(0);
    await expect(el(page, 'panel')).toBeVisible();

    await page.mouse.click(600, 500);
    await expect(el(page, 'panel')).toHaveCount(0);
  });

  test('a press in a tooltip leaves open the surface it is over', async ({ page }) => {
    await el(page, 'panel-trigger').click();
    await el(page, 'tip-trigger').hover();
    await expectInFront(page, 'tip');
    await el(page, 'tip').click();
    await expect(el(page, 'panel')).toBeVisible();
  });

  test('a press outside a dialog closes only the surface open in it', async ({ page }) => {
    await el(page, 'show-dialog').click();
    await el(page, 'inner-trigger').click();
    await expectInFront(page, 'inner');
    await page.mouse.click(600, 500);
    await expect(el(page, 'inner')).toHaveCount(0);
    await expect(el(page, 'dialog')).toBeVisible();

    await page.mouse.click(600, 500);
    await expect(el(page, 'dialog')).toHaveCount(0);
  });
});

test.describe('code written for the published primitives', () => {
  test.beforeEach(({ page }) => gotoFixture(page, 'kit-beside-published'));

  test('Enter selects in a field whose wrapper prevents it', async ({ page }) => {
    await el(page, 'cities-input').press('ArrowDown');
    await expect(el(page, 'madrid')).toBeVisible();
    await el(page, 'cities-input').press('Enter');
    await expect(el(page, 'city')).toHaveText('Madrid');
  });

  test('the application hears the click on the toggle once it has opened', async ({ page }) => {
    await el(page, 'cities-toggle').click();
    await expect(el(page, 'toggled')).toHaveText('open');
  });

  for (const by of ['pointer', 'keyboard']) {
    test(`focus stays where the pressed item took it, by ${by}`, async ({ page }) => {
      if (by === 'pointer') {
        await el(page, 'sections-trigger').click();
        await el(page, 'go').click();
      } else {
        await el(page, 'sections-trigger').focus();
        await page.keyboard.press('Enter');
        await expectFocused(el(page, 'go'));
        await page.keyboard.press('Enter');
      }
      await expect(el(page, 'sections')).toHaveCount(0);
      await expectFocused(el(page, 'section'));
    });
  }

  test('focus goes back to the trigger when the item left it alone', async ({ page }) => {
    await el(page, 'sections-trigger').click();
    await el(page, 'stay').click();
    await expect(el(page, 'sections')).toHaveCount(0);
    await expectFocused(el(page, 'sections-trigger'));
  });

  test('a list in a surface that is not of the Combobox selects', async ({ page }) => {
    await el(page, 'filter-trigger').click();
    await el(page, 'filter-new').click();
    await expect(el(page, 'filtered')).toHaveText('new');
    await el(page, 'filter-done').click();
    await expect(el(page, 'filtered')).toHaveText('new,done');
    await expectFocused(el(page, 'filter-input'));
  });

  test('Tab leaves a picker, and not the popover it is in', async ({ page }) => {
    await el(page, 'conditions-trigger').click();
    await el(page, 'question-trigger').click();
    await expectFocused(el(page, 'question-input'));
    await page.keyboard.press('Tab');
    await expect(el(page, 'question-input')).toHaveCount(0);
    await expectFocused(el(page, 'after-question'));
    await expect(el(page, 'conditions')).toBeVisible();
  });

  test('Tab goes past a list that scrolls while it animates out', async ({ page }) => {
    await el(page, 'streets-input').press('ArrowDown');
    await expect(el(page, 'streets')).toBeVisible();
    await page.keyboard.press('Tab');
    await expectFocused(el(page, 'after-streets'));
    await expect(el(page, 'streets')).toHaveCount(0);
  });
});
