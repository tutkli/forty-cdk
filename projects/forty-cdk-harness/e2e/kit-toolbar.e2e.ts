import { el, expect, expectFocused, expectRovingFocus, gotoFixture, test } from './_helpers';

test.describe('Toolbar and ToggleGroup on the kit', () => {
  test('share one tab stop, which stays on the last toggle used', async ({ page }) => {
    await gotoFixture(page, 'kit-toolbar');
    await el(page, 'undo').focus();
    await page.keyboard.press('ArrowRight');
    await expectRovingFocus(page, 'more');
    await page.keyboard.press('ArrowRight');
    await expectRovingFocus(page, 'bold');
    await page.keyboard.press('Space');
    await expect(el(page, 'bold')).toHaveAttribute('aria-pressed', 'true');

    await page.keyboard.press('Tab');
    await expectFocused(el(page, 'between'));
    await page.keyboard.press('Shift+Tab');
    await expectFocused(el(page, 'bold'));
  });

  test('skips a disabled link, which does not navigate', async ({ page }) => {
    await gotoFixture(page, 'kit-toolbar');
    const before = page.url();
    await el(page, 'italic').focus();
    await page.keyboard.press('ArrowRight');
    await expectFocused(el(page, 'undo'));

    await el(page, 'link').click({ force: true });
    expect(page.url()).toBe(before);
  });

  test('opens the menu of a button in a vertical bar without moving on', async ({ page }) => {
    await gotoFixture(page, 'kit-toolbar', { orientation: 'vertical' });
    await el(page, 'undo').focus();
    await page.keyboard.press('ArrowDown');
    await expectRovingFocus(page, 'more');
    await page.keyboard.press('ArrowDown');
    await expectFocused(el(page, 'cut'));
    await page.keyboard.press('ArrowDown');
    await expectFocused(el(page, 'copy'));

    await page.keyboard.press('Escape');
    await expectFocused(el(page, 'more'));
  });

  test('a group is entered at the pressed item, and again at the last one used', async ({
    page,
  }) => {
    await gotoFixture(page, 'kit-toolbar');
    await el(page, 'after').focus();
    await page.keyboard.press('Shift+Tab');
    await expectRovingFocus(page, 'center');

    await page.keyboard.press('ArrowRight');
    await expectRovingFocus(page, 'right');
    await expect(el(page, 'center')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Tab');
    await expectFocused(el(page, 'after'));
    await page.keyboard.press('Shift+Tab');
    await expectFocused(el(page, 'right'));
  });
});
