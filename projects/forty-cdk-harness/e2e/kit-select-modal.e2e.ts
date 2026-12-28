import { boxOf, el, expect, expectFocused, gotoFixture, test } from './_helpers';

test.describe('a modal Select of the kit', () => {
  test('a press outside returns focus to the trigger, and Tab goes on from there', async ({
    page,
  }) => {
    await gotoFixture(page, 'kit-select-modal');
    const after = await boxOf(el(page, 'after'));
    await el(page, 'trigger').focus();
    await page.keyboard.press('Enter');
    await expectFocused(el(page, 'apple'));

    await page.mouse.click(after.x + after.width / 2, after.y + after.height / 2);
    await expect(el(page, 'content')).toHaveCount(0);
    await expectFocused(el(page, 'trigger'));
    await expect(el(page, 'closes')).toHaveText('1');

    await page.keyboard.press('Tab');
    await expectFocused(el(page, 'after'));
  });
});
