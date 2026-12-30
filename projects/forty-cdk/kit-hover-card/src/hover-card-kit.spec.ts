import { Component, signal } from '@angular/core';

import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/dropdown-menu';
import {
  ForDropdownMenu as KitDropdownMenu,
  ForDropdownMenuTrigger as KitDropdownMenuTrigger,
} from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent as KitMenuContent, ForMenuItem as KitMenuItem } from 'forty-cdk/kit-menu';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/menu';
import { installObserverPolyfills, pressKey } from 'forty-cdk/testing';
import { ForTooltip, ForTooltipContent, ForTooltipTrigger } from 'forty-cdk/tooltip';

import { afterEachOverlayCleanup, renderHost, stubPopover } from '../../src/test-utils';
import { ForHoverCard } from './hover-card';
import { ForHoverCardContent } from './hover-card-content';
import { ForHoverCardTrigger } from './hover-card-trigger';

stubPopover();

const at = (id: string): HTMLElement => document.querySelector<HTMLElement>(`#${id}`)!;
const point = (id: string, type: 'pointerenter' | 'pointerleave'): boolean =>
  at(id).dispatchEvent(new PointerEvent(type));

@Component({
  imports: [ForHoverCard, ForHoverCardContent, ForHoverCardTrigger],
  template: `
    <span forHoverCard #card="forHoverCard" [openDelay]="0" [closeDelay]="0">
      <a id="ada" forHoverCardTrigger href="/ada">Ada</a>
      @if (card.open()) {
        <div id="card" forHoverCardContent>
          <button id="follow">Follow</button>
          <button id="message">Message</button>
        </div>
      }
      <output id="reason">{{ card.popup.closedBy() ?? 'none' }}</output>
    </span>
    <button id="after">After</button>
  `,
})
class CardHost {}

const NESTED = `
  <span forHoverCard #card="forHoverCard" [openDelay]="0" [closeDelay]="0">
    <a id="ada" forHoverCardTrigger href="/ada">Ada</a>
    @if (card.open()) {
      <div id="card" forHoverCardContent>
        <div forDropdownMenu [(open)]="menu">
          <button id="more" forDropdownMenuTrigger>More</button>
          @if (menu()) {
            <div forMenuContent><button id="share" forMenuItem>Share</button></div>
          }
        </div>
      </div>
    }
  </span>`;

@Component({
  host: { 'data-fixture': 'published menu' },
  imports: [
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForHoverCard,
    ForHoverCardContent,
    ForHoverCardTrigger,
    ForMenuContent,
    ForMenuItem,
  ],
  template: NESTED,
})
class PublishedMenuHost {
  readonly menu = signal(false);
}

@Component({
  host: { 'data-fixture': 'kit menu' },
  imports: [
    ForHoverCard,
    ForHoverCardContent,
    ForHoverCardTrigger,
    KitDropdownMenu,
    KitDropdownMenuTrigger,
    KitMenuContent,
    KitMenuItem,
  ],
  template: NESTED,
})
class KitMenuHost {
  readonly menu = signal(false);
}

@Component({
  imports: [
    ForHoverCard,
    ForHoverCardContent,
    ForHoverCardTrigger,
    ForTooltip,
    ForTooltipContent,
    ForTooltipTrigger,
  ],
  template: `
    <span forHoverCard #card="forHoverCard" [(open)]="open" [openDelay]="0" [closeDelay]="0">
      <a id="ada" forHoverCardTrigger href="/ada">Ada</a>
      @if (card.open()) {
        <div id="card" forHoverCardContent>Mathematician</div>
      }
    </span>
    <span forTooltip [(open)]="other">
      <button forTooltipTrigger>Other</button>
      @if (other()) {
        <span forTooltipContent>Other</span>
      }
    </span>
  `,
})
class UnrelatedHost {
  readonly open = signal(true);
  readonly other = signal(true);
}

describe('ForHoverCard on the kit, in its place', () => {
  let restoreObservers: () => void;
  beforeAll(() => {
    restoreObservers = installObserverPolyfills();
  });
  afterAll(() => restoreObservers());
  afterEachOverlayCleanup();

  it('announces nothing about the card on its trigger', async () => {
    const { flush } = renderHost(CardHost);
    await flush();
    point('ada', 'pointerenter');
    await flush();

    const announced = at('ada')
      .getAttributeNames()
      .filter((name) => name.startsWith('aria-') || name === 'role');
    expect(announced).toEqual([]);
    expect(at('card').hasAttribute('role')).toBe(false);
  });

  it('stays open with no close delay when focus goes from the trigger into it', async () => {
    const { flush } = renderHost(CardHost);
    await flush();
    at('ada').focus();
    await flush();

    at('follow').focus();
    await flush();

    expect(at('card')).not.toBeNull();
    expect(document.activeElement).toBe(at('follow'));
  });

  it.each([
    ['escape', () => pressKey(at('follow'), 'Escape')],
    ['tab', () => pressKey(at('follow'), 'Tab', { shiftKey: true })],
    ['focusOutside', () => at('after').focus()],
  ])('closes for %s from inside it', async (reason, close) => {
    const { flush } = renderHost(CardHost);
    await flush();
    at('ada').focus();
    await flush();
    at('follow').focus();
    await flush();

    close();
    await flush();

    expect(at('card')).toBeNull();
    expect(at('reason').textContent).toBe(reason);
    expect(document.activeElement).toBe(at(reason === 'focusOutside' ? 'after' : 'ada'));
  });

  it.each([
    ['published', PublishedMenuHost],
    ['kit', KitMenuHost],
  ] as const)('stays open while a menu of the %s opened from it is open', async (_, host) => {
    const { flush, instance } = renderHost<PublishedMenuHost | KitMenuHost>(host);
    await flush();
    point('ada', 'pointerenter');
    await flush();
    point('card', 'pointerenter');
    instance.menu.set(true);
    await flush();

    point('ada', 'pointerleave');
    point('card', 'pointerleave');
    await flush();
    expect(at('card')).not.toBeNull();

    at('share').blur();
    instance.menu.set(false);
    await flush();
    at('more')?.blur();
    await flush();
    expect(at('card')).toBeNull();
  });

  it('is not closed by an overlay that was not opened from it', async () => {
    const { flush, instance } = renderHost(UnrelatedHost);
    await flush();

    instance.other.set(false);
    await flush();

    expect(instance.open()).toBe(true);
  });
});
