import { Component, computed, Directive, input, signal } from '@angular/core';

import { ForContextMenu, ForContextMenuTrigger } from 'forty-cdk/kit-context-menu';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';
import {
  ForSelect,
  ForSelectContent,
  ForSelectOption,
  ForSelectTrigger,
} from 'forty-cdk/kit-select';
import { pressKey } from 'forty-cdk/testing';

import {
  afterEachOverlayCleanup,
  flushPositioning,
  pointerDownOn,
  renderHost,
  stubPopover,
} from '../../src/test-utils';
import { ForPopover } from './popover';
import { ForPopoverArrow } from './popover-arrow';
import { ForPopoverContent } from './popover-content';
import { FOR_POPOVER_CONTEXT } from './popover-context';
import { ForPopoverTrigger } from './popover-trigger';

stubPopover();

const POPOVER = [ForPopover, ForPopoverContent, ForPopoverTrigger];
const SELECT = [ForSelect, ForSelectContent, ForSelectOption, ForSelectTrigger];
const q = (selector: string): HTMLElement => document.querySelector<HTMLElement>(selector)!;

@Component({
  host: { 'data-fixture': 'kit-popover-beside-a-select' },
  imports: [...POPOVER, ...SELECT],
  template: `
    <div forPopover #popover="forPopover" [(open)]="open" [lightDismiss]="lightDismiss()">
      <button forPopoverTrigger>Filters</button>
      @if (open()) {
        <div forPopoverContent aria-label="Filters"><button id="in">In</button></div>
      }
    </div>
    <div
      forSelect
      [(open)]="over"
      [modal]="modal()"
      [returnFocus]="false"
      (interactOutside)="kept() && $event.preventDefault()"
    >
      <button forSelectTrigger>Fruit</button>
      @if (over()) {
        <div forSelectContent><button forSelectOption value="a">Apple</button></div>
      }
    </div>
    <p id="outside">Outside</p>
  `,
})
class BesideHost {
  readonly open = signal(false);
  readonly over = signal(false);
  readonly modal = signal(false);
  readonly kept = signal(false);
  readonly lightDismiss = signal<'topmost' | 'stack'>('topmost');
}

@Component({
  host: { 'data-fixture': 'kit-popover-with-a-menu' },
  imports: [
    ...POPOVER,
    ForContextMenu,
    ForContextMenuTrigger,
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
  ],
  template: `
    <div forContextMenu [(open)]="context" ariaLabel="Chip">
      <div forPopover [(open)]="open">
        <button id="chip" forPopoverTrigger forContextMenuTrigger>Status</button>
        @if (open()) {
          <div forPopoverContent aria-label="Status">
            <button id="in">In</button>
            <div forDropdownMenu [(open)]="menu">
              <button id="more" forDropdownMenuTrigger>More</button>
              @if (menu()) {
                <div forMenuContent><button id="item" forMenuItem>Copy</button></div>
              }
            </div>
          </div>
        }
      </div>
      @if (context()) {
        <div forMenuContent><button id="copy" forMenuItem>Copy</button></div>
      }
    </div>
    <p id="outside">Outside</p>
  `,
})
class MenuHost {
  readonly open = signal(false);
  readonly menu = signal(false);
  readonly context = signal(false);
}

@Component({
  host: { 'data-fixture': 'kit-popover-arrow' },
  imports: [...POPOVER, ForPopoverArrow],
  template: `
    <div forPopover [(open)]="open" side="top" [avoidCollisions]="false" [arrowPadding]="6">
      <button forPopoverTrigger>Help</button>
      @if (open()) {
        <div forPopoverContent aria-label="Help">
          Text
          @if (arrow()) {
            <span forPopoverArrow></span>
          }
        </div>
      }
    </div>
  `,
})
class ArrowHost {
  readonly open = signal(true);
  readonly arrow = signal(true);
}

@Component({
  host: { 'data-fixture': 'kit-popover-as-a-container' },
  imports: POPOVER,
  template: `
    <div forPopover [(open)]="open" initialFocus="container">
      <button forPopoverTrigger>Help</button>
      @if (open()) {
        <div forPopoverContent aria-label="Help">
          @if (control()) {
            <button id="in">In</button>
          }
        </div>
      }
    </div>
  `,
})
class ContainerHost {
  readonly open = signal(false);
  readonly control = signal(true);
}

@Directive({
  selector: '[appHint]',
  providers: [{ provide: FOR_POPOVER_CONTEXT, useExisting: Hint }],
})
class Hint extends ForPopover {
  readonly text = input('');
  override readonly ariaLabel = computed(() => this.text()) as unknown as ForPopover['ariaLabel'];
  override readonly dismissible = input(false, { transform: Boolean });
}

@Component({
  host: { 'data-fixture': 'kit-popover-subclass' },
  imports: [Hint, ForPopoverContent, ForPopoverTrigger],
  template: `
    <div appHint text="A hint" [(open)]="open">
      <button forPopoverTrigger>Help</button>
      @if (open()) {
        <div forPopoverContent>Text</div>
      }
    </div>
    <p id="outside">Outside</p>
  `,
})
class SubclassHost {
  readonly open = signal(true);
}

describe('ForPopover on the kit: a press outside with something open over it', () => {
  afterEachOverlayCleanup();

  async function openBoth(setup: (host: BesideHost) => void) {
    const page = renderHost(BesideHost);
    setup(page.instance);
    page.instance.open.set(true);
    await page.flush();
    page.instance.over.set(true);
    await page.flush();
    await page.flush();
    return page;
  }

  it.each([
    { name: 'waits for the next press', lightDismiss: 'topmost', stays: true },
    { name: "closes both with 'stack'", lightDismiss: 'stack', stays: false },
  ] as const)('$name, over a surface opened on its own', async ({ lightDismiss, stays }) => {
    const { instance, flush } = await openBoth((host) => host.lightDismiss.set(lightDismiss));

    pointerDownOn(q('#outside'));
    await flush();

    expect([instance.over(), instance.open()]).toEqual([false, stays]);
    pointerDownOn(q('#outside'));
    await flush();
    expect(instance.open()).toBe(false);
  });

  it("goes no further than a modal surface, with 'stack' too", async () => {
    const { instance, flush } = await openBoth((host) => {
      host.lightDismiss.set('stack');
      host.modal.set(true);
    });

    pointerDownOn(q('#outside'));
    await flush();

    expect([instance.over(), instance.open()]).toEqual([false, true]);
  });

  it("goes no further than a surface that was kept open, with 'stack' too", async () => {
    const { instance, flush } = await openBoth((host) => {
      host.lightDismiss.set('stack');
      host.kept.set(true);
    });

    pointerDownOn(q('#outside'));
    await flush();

    expect([instance.over(), instance.open()]).toEqual([true, true]);
  });

  it("keeps the popover on a press inside it, with 'stack' too", async () => {
    const { instance, flush } = await openBoth((host) => host.lightDismiss.set('stack'));

    pointerDownOn(q('#in'));
    await flush();

    expect([instance.over(), instance.open()]).toEqual([false, true]);
  });

  it("closes one per Escape, with 'stack' too", async () => {
    const { instance, flush } = await openBoth((host) => host.lightDismiss.set('stack'));

    pressKey(document.activeElement!, 'Escape');
    await flush();

    expect([instance.over(), instance.open()]).toEqual([false, true]);
  });

  it.each(['menu', 'context'] as const)(
    'closes the popover with the %s opened from it',
    async (over) => {
      const { instance, flush } = renderHost(MenuHost);
      instance.open.set(true);
      await flush();
      if (over === 'menu') {
        q('#more').click();
      } else {
        const init = { bubbles: true, cancelable: true, button: 2 };
        q('#chip').dispatchEvent(new MouseEvent('contextmenu', init));
      }
      await flush();
      await flush();
      expect([instance.open(), instance[over]()]).toEqual([true, true]);

      pointerDownOn(q('#outside'));
      await flush();

      expect([instance.open(), instance[over]()]).toEqual([false, false]);
    },
  );
});

describe('ForPopover on the kit: its arrow', () => {
  afterEachOverlayCleanup();

  it('is placed on the side that faces the trigger', async () => {
    const { fixture } = renderHost(ArrowHost);
    await flushPositioning(fixture);

    expect(q('[forPopoverArrow]').dataset['side']).toBe('top');
    expect(q('[forPopoverArrow]').style.position).toBe('absolute');
    expect(q('[forPopoverArrow]').style.bottom).toContain('--for-floating-arrow-offset');
  });

  it('is placed also when it appears later', async () => {
    const { fixture, instance } = renderHost(ArrowHost);
    instance.arrow.set(false);
    await flushPositioning(fixture);
    instance.arrow.set(true);
    await flushPositioning(fixture);

    expect(q('[forPopoverArrow]').dataset['side']).toBe('top');
  });
});

describe('ForPopover on the kit: Tab from the content itself', () => {
  afterEachOverlayCleanup();

  it.each([
    { name: 'goes to the first control', control: true, open: true },
    { name: 'closes it when there is none', control: false, open: false },
  ])('$name', async ({ control, open }) => {
    const { instance, flush } = renderHost(ContainerHost);
    instance.control.set(control);
    q('[forPopoverTrigger]').click();
    await flush();
    await flush();
    expect(document.activeElement).toBe(q('[forPopoverContent]'));

    const event = pressKey(document.activeElement!, 'Tab');
    await flush();

    expect(event.defaultPrevented).toBe(false);
    expect(instance.open()).toBe(open);
  });
});

describe('ForPopover on the kit: a subclass', () => {
  afterEachOverlayCleanup();

  it('gives its name and its inputs to the pieces', async () => {
    const { instance, flush } = renderHost(SubclassHost);
    await flush();
    await flush();
    expect(q('[forPopoverContent]').getAttribute('aria-label')).toBe('A hint');

    pointerDownOn(q('#outside'));
    await flush();
    expect(instance.open()).toBe(true);

    q('[forPopoverTrigger]').click();
    await flush();
    expect(instance.open()).toBe(false);
  });
});
