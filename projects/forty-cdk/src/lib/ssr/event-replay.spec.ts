import { Component, signal } from '@angular/core';

import { ForButton } from 'forty-cdk/button';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/dropdown-menu';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/menu';
import { ForRadio, ForRadioGroup } from 'forty-cdk/radio-group';
import { ForTabs, ForTabsContent, ForTabsList, ForTabsTrigger } from 'forty-cdk/tabs';

import { afterEachOverlayCleanup, hydrationHarness } from '../../test-utils';

@Component({
  selector: 'for-event-replay',
  imports: [
    ForButton,
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
    ForRadio,
    ForRadioGroup,
    ForTabs,
    ForTabsContent,
    ForTabsList,
    ForTabsTrigger,
  ],
  template: `
    <div forRadioGroup [(value)]="radio" ariaLabel="Radio">
      <button forRadio value="a" data-testid="radio-a">A</button>
      <button forRadio value="b" data-testid="radio-b">B</button>
    </div>

    <div forTabs [(value)]="tab">
      <div forTabsList>
        <button forTabsTrigger value="one" data-testid="tab-one">One</button>
        <button forTabsTrigger value="two" data-testid="tab-two">Two</button>
      </div>
      <div forTabsContent value="one">First</div>
      <div forTabsContent value="two">Second</div>
    </div>

    <div forDropdownMenu [(open)]="menuOpen">
      <button forDropdownMenuTrigger data-testid="menu-trigger">Menu</button>
      @if (menuOpen()) {
        <div forMenuContent><button forMenuItem>Item</button></div>
      }
    </div>

    <div forButton (click)="presses.set(presses() + 1)" data-testid="div-button">Press</div>
  `,
})
class EventReplayFixture {
  readonly radio = signal<string | null>('a');
  readonly tab = signal<string | null>('one');
  readonly menuOpen = signal(false);
  readonly presses = signal(0);
}

function el(testid: string): HTMLElement {
  return document.querySelector(`[data-testid="${testid}"]`) as HTMLElement;
}

function press(testid: string, key: string): void {
  el(testid).focus();
  el(testid).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

describe('event replay — a key pressed before hydration', () => {
  afterEachOverlayCleanup();
  const harness = hydrationHarness();
  const hydrateAfter = (beforeHydration: () => void) =>
    harness.renderThenHydrate(EventReplayFixture, 'for-event-replay', { beforeHydration });

  it('moves focus and selection in a radio group', async () => {
    const { instance } = await hydrateAfter(() => press('radio-a', 'ArrowDown'));
    expect(instance.radio()).toBe('b');
    expect(document.activeElement).toBe(el('radio-b'));
  });

  it('moves focus and selection in tabs', async () => {
    const { instance } = await hydrateAfter(() => press('tab-one', 'ArrowRight'));
    expect(instance.tab()).toBe('two');
    expect(document.activeElement).toBe(el('tab-two'));
  });

  it('activates a native button once, from the click the browser fired for the key', async () => {
    const { instance } = await hydrateAfter(() => {
      press('menu-trigger', 'Enter');
      el('menu-trigger').click();
    });
    expect(instance.menuOpen()).toBe(true);
  });

  it('activates a non-native button once', async () => {
    const { instance } = await hydrateAfter(() => press('div-button', 'Enter'));
    expect(instance.presses()).toBe(1);
  });
});
