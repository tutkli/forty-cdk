import { Component, signal } from '@angular/core';

import { ForField, ForFieldAnchor } from 'forty-cdk/field';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';
import { ForPopover, ForPopoverContent, ForPopoverTrigger } from 'forty-cdk/popover';
import { installObserverPolyfills, pressKey } from 'forty-cdk/testing';

import { afterEachOverlayCleanup, renderHost, stubPopover } from '../../src/test-utils';
import { ForTooltip } from './tooltip';
import { ForTooltipContent } from './tooltip-content';
import { ForTooltipTrigger } from './tooltip-trigger';

stubPopover();

const at = (id: string): HTMLElement => document.querySelector<HTMLElement>(`#${id}`)!;
const enter = (id: string): boolean => at(id).dispatchEvent(new PointerEvent('pointerenter'));
const pressOn = (element: HTMLElement): boolean =>
  element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));

@Component({
  imports: [ForTooltip, ForTooltipContent, ForTooltipTrigger],
  template: `
    <span forTooltip #tip="forTooltip" [openDelay]="0" [closeDelay]="0">
      <button id="save" forTooltipTrigger (click)="pressed.set(pressed() + 1)">
        Save
        @if (tip.open()) {
          <span id="in-button" forTooltipContent>Writes the file</span>
        }
      </button>
    </span>
    <label>
      Name
      <span forTooltip #help="forTooltip" [openDelay]="0" [closeDelay]="0">
        <button id="help" forTooltipTrigger aria-label="Help">?</button>
        @if (help.open()) {
          <span id="in-label" forTooltipContent>As in your passport</span>
        }
      </span>
      <input id="name" type="checkbox" />
    </label>
    <span forTooltip #plain="forTooltip" [openDelay]="0" [closeDelay]="0">
      <button id="plain" forTooltipTrigger>Copy</button>
      @if (plain.open()) {
        <span id="beside" forTooltipContent>To the clipboard</span>
      }
    </span>
  `,
})
class NamesHost {
  readonly pressed = signal(0);
}

@Component({
  imports: [
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
    ForPopover,
    ForPopoverContent,
    ForPopoverTrigger,
    ForTooltip,
    ForTooltipContent,
    ForTooltipTrigger,
  ],
  template: `
    <div forDropdownMenu [(open)]="menu">
      <button forDropdownMenuTrigger>More</button>
      @if (menu()) {
        <div forMenuContent><button id="item" forMenuItem>Share</button></div>
      }
    </div>
    <div forPopover [(open)]="popover">
      <button forPopoverTrigger>Filters</button>
      @if (popover()) {
        <div forPopoverContent ariaLabel="Filters"><button>Apply</button></div>
      }
    </div>
    <span forTooltip #tip="forTooltip" [openDelay]="0" [closeDelay]="0">
      <button id="tipped" forTooltipTrigger>Info</button>
      @if (tip.open()) {
        <span id="tip" forTooltipContent>About it</span>
      }
    </span>
    <button id="outside">Outside</button>
  `,
})
class OverHost {
  readonly menu = signal(false);
  readonly popover = signal(false);
}

@Component({
  imports: [ForTooltip, ForTooltipContent, ForTooltipTrigger],
  template: `
    <span forTooltip #tip="forTooltip" [openDelay]="0" [closeDelay]="0" [disabled]="disabled()">
      <button id="one" forTooltipTrigger>One</button>
      <button id="two" forTooltipTrigger>Two</button>
      @if (tip.open()) {
        <span id="shared" forTooltipContent>Shared</span>
      }
      <output id="reason">{{ tip.popup.closedBy() ?? 'none' }}</output>
      <button id="hide" (click)="tip.hide()">Hide</button>
    </span>
  `,
})
class ReasonsHost {
  readonly disabled = signal(false);
}

@Component({
  imports: [ForField, ForFieldAnchor, ForTooltip, ForTooltipContent, ForTooltipTrigger],
  template: `
    <div forField>
      <div id="group" forFieldAnchor>
        <span forTooltip #tip="forTooltip" [openDelay]="0">
          <button id="in-field" forTooltipTrigger>?</button>
          @if (tip.open()) {
            <span id="field-tip" forTooltipContent>Help</span>
          }
        </span>
      </div>
    </div>
  `,
})
class FieldHost {}

describe('ForTooltip on the kit, in its place', () => {
  let restoreObservers: () => void;
  beforeAll(() => {
    restoreObservers = installObserverPolyfills();
  });
  afterAll(() => restoreObservers());
  afterEach(() => vi.useRealTimers());
  afterEachOverlayCleanup();

  describe('inside an element named by its text', () => {
    it.each([
      ['a button', 'save', 'in-button'],
      ['a label', 'help', 'in-label'],
    ])('is hidden in %s, and still describes the trigger', async (_, trigger, content) => {
      const { flush } = renderHost(NamesHost);
      await flush();
      enter(trigger);
      await flush();

      expect(at(content).getAttribute('aria-hidden')).toBe('true');
      expect(at(trigger).getAttribute('aria-describedby')).toBe(content);
    });

    it('stays exposed anywhere else', async () => {
      const { flush } = renderHost(NamesHost);
      await flush();
      enter('plain');
      await flush();

      expect(at('beside').hasAttribute('aria-hidden')).toBe(false);
    });

    it('does not press the button it is in, nor close', async () => {
      const { flush, instance } = renderHost(NamesHost);
      await flush();
      enter('save');
      await flush();

      pressOn(at('in-button'));
      at('in-button').click();
      await flush();

      expect(instance.pressed()).toBe(0);
      expect(at('in-button')).not.toBeNull();
    });

    it('does not press the control of the label it is in', async () => {
      const { flush } = renderHost(NamesHost);
      await flush();
      enter('help');
      await flush();

      at('in-label').click();

      expect((at('name') as HTMLInputElement).checked).toBe(false);
    });
  });

  describe('over another surface', () => {
    it.each(['menu', 'popover'] as const)(
      'lets a press on its trigger close the %s below',
      async (below) => {
        const { flush, instance } = renderHost(OverHost);
        await flush();
        instance[below].set(true);
        await flush();
        enter('tipped');
        await flush();
        expect(at('tip')).not.toBeNull();

        pressOn(at('tipped'));
        await flush();

        expect(instance[below]()).toBe(false);
        expect(at('tip')).toBeNull();
      },
    );

    it.each(['menu', 'popover'] as const)(
      'lets a press outside both close the %s below',
      async (below) => {
        const { flush, instance } = renderHost(OverHost);
        await flush();
        instance[below].set(true);
        await flush();
        enter('tipped');
        await flush();

        pressOn(at('outside'));
        await flush();

        expect(instance[below]()).toBe(false);
      },
    );

    it.each(['menu', 'popover'] as const)(
      'takes the first Escape and leaves the %s below',
      async (below) => {
        const { flush, instance } = renderHost(OverHost);
        await flush();
        instance[below].set(true);
        await flush();
        enter('tipped');
        await flush();

        pressKey(document.activeElement!, 'Escape');
        await flush();
        expect(at('tip')).toBeNull();
        expect(instance[below]()).toBe(true);

        pressKey(document.activeElement!, 'Escape');
        await flush();
        expect(instance[below]()).toBe(false);
      },
    );

    it.each(['menu', 'popover'] as const)(
      'is not outside the %s below when it is pressed',
      async (below) => {
        const { flush, instance } = renderHost(OverHost);
        await flush();
        instance[below].set(true);
        await flush();
        enter('tipped');
        await flush();

        pressOn(at('tip'));
        await flush();

        expect(instance[below]()).toBe(true);
      },
    );
  });

  it('moves to another of its triggers while open', async () => {
    const { flush } = renderHost(ReasonsHost);
    await flush();
    enter('one');
    await flush();
    expect(at('one').getAttribute('aria-describedby')).toBe('shared');

    enter('two');
    await flush();

    expect(at('one').hasAttribute('aria-describedby')).toBe(false);
    expect(at('two').getAttribute('aria-describedby')).toBe('shared');
  });

  it('says why it closed', async () => {
    const { flush, instance } = renderHost(ReasonsHost);
    await flush();
    const closing: readonly (readonly [string, () => void])[] = [
      ['press', () => pressOn(at('one'))],
      ['escape', () => pressKey(document.body, 'Escape')],
      ['scroll', () => document.dispatchEvent(new Event('scroll'))],
      ['programmatic', () => at('hide').click()],
      ['disabled', () => instance.disabled.set(true)],
    ];
    vi.useFakeTimers({ toFake: ['Date'] });
    for (const [reason, close] of closing) {
      vi.advanceTimersByTime(1000);
      at('one').dispatchEvent(new PointerEvent('pointerleave'));
      enter('one');
      await flush();
      expect(at('shared'), reason).not.toBeNull();
      close();
      await flush();
      expect(at('shared'), reason).toBeNull();
      expect(at('reason').textContent).toBe(reason);
    }
  });

  it('closes for focusOutside when focus leaves its trigger', async () => {
    const { flush } = renderHost(ReasonsHost);
    await flush();
    at('one').focus();
    await flush();
    at('hide').focus();
    await flush();

    expect(at('reason').textContent).toBe('focusOutside');
  });

  it('is placed against its trigger and not against the field around it', async () => {
    const { flush } = renderHost(FieldHost);
    await flush();
    const measured: string[] = [];
    for (const id of ['group', 'in-field']) {
      const measure = at(id).getBoundingClientRect.bind(at(id));
      at(id).getBoundingClientRect = () => {
        measured.push(id);
        return measure();
      };
    }
    enter('in-field');
    await flush();

    expect(measured).toContain('in-field');
    expect(measured).not.toContain('group');
  });
});
