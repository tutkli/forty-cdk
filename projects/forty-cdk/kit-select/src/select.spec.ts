import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  Directive,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { isUnset, unsetInput, type VetoableNativeEvent } from 'forty-cdk/core';
import { provideForSelectDefaults } from 'forty-cdk/defaults';
import {
  afterEachOverlayCleanup,
  flush,
  flushPositioning,
  renderHost,
  type RenderResult,
  withScrollIntoViewStub,
  stubPopover,
} from '../../src/test-utils';
import {
  assertDataStateContract,
  assertDismissibleLayerContract,
  assertFormControlContract,
  assertNativeSubmissionContract,
  assertOverlayTriggerAriaContract,
  type DismissibleLayerMountOptions,
  type FormControlMountResult,
  type NativeSubmissionHost,
} from '../../src/test-utils/contract';
import { ForFieldset } from 'forty-cdk/fieldset';
import { ForField, ForFieldDescription, ForFieldError, ForLabel } from 'forty-cdk/field';
import { pressKey, pressWithMouse } from 'forty-cdk/testing';
import { ForSelect } from './select';
import { ForSelectAnchor } from './select-anchor';
import { ForSelectContent } from './select-content';
import { ForSelectGroup } from './select-group';
import { ForSelectGroupLabel } from './select-group-label';
import { ForSelectIndicator } from './select-indicator';
import { FOR_SELECT_OPTION, ForSelectOption } from './select-option';
import { ForSelectSeparator } from './select-separator';
import { ForSelectTrigger } from './select-trigger';
import { ForSelectValue } from './select-value';
import { captureHandledErrors } from '../../src/test-utils/handled-errors';

stubPopover();

const BASE_IMPORTS = [ForSelect, ForSelectTrigger, ForSelectContent, ForSelectOption];

const HOST_IMPORTS = [...BASE_IMPORTS, ForSelectValue];

@Component({
  imports: HOST_IMPORTS,
  template: `
    <div
      forSelect
      [(open)]="open"
      [(value)]="value"
      [multiple]="multiple()"
      [disabled]="disabled()"
      [readonly]="readonly()"
      [dismissible]="dismissible()"
      [modal]="modal()"
      [position]="position()"
      [selectionFollowsFocus]="selectionFollowsFocus()"
      [placeholder]="placeholder()"
    >
      <button forSelectTrigger>
        <span forSelectValue [placeholder]="placeholder()"></span>
      </button>
      @if (open()) {
        <div forSelectContent>
          <button data-test-id="apple" forSelectOption value="apple">Apple</button>
          <button data-test-id="banana" forSelectOption value="banana">Banana</button>
          <button
            data-test-id="cherry"
            forSelectOption
            value="cherry"
            [disabled]="cherryDisabled()"
          >
            Cherry
          </button>
          <button data-test-id="date" forSelectOption value="date">Date</button>
        </div>
      }
    </div>
  `,
})
class SelectHost {
  readonly open = signal(false);
  readonly value = signal<readonly string[]>([]);
  readonly multiple = signal(false);
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly dismissible = signal(true);
  readonly modal = signal(false);
  readonly position = signal<'popper' | 'item-aligned'>('popper');
  readonly selectionFollowsFocus = signal(false);
  readonly placeholder = signal('');
  readonly cherryDisabled = signal(false);
}

@Component({
  imports: BASE_IMPORTS,
  providers: [provideForSelectDefaults({ loop: false, selectionFollowsFocus: true })],
  template: `
    <div forSelect [(open)]="open" [(value)]="value">
      <button forSelectTrigger>Fruit</button>
      @if (open()) {
        <div forSelectContent>
          <button data-test-id="apple" forSelectOption value="apple">Apple</button>
          <button data-test-id="banana" forSelectOption value="banana">Banana</button>
        </div>
      }
    </div>
  `,
})
class ScopedKeyboardDefaultsHost {
  readonly open = signal(false);
  readonly value = signal<readonly string[]>([]);
}

@Component({
  imports: BASE_IMPORTS,
  template: `
    <div forSelect [(open)]="open" [(value)]="value">
      <button forSelectTrigger>Trigger</button>
      @if (open()) {
        <div forSelectContent>
          <button data-test-id="evora" forSelectOption value="evora">Évora</button>
          <button data-test-id="madrid" forSelectOption value="madrid">Madrid</button>
        </div>
      }
    </div>
  `,
})
class DiacriticsSelectHost {
  readonly open = signal(false);
  readonly value = signal<readonly string[]>([]);
}

@Component({
  imports: BASE_IMPORTS,
  template: `
    <div
      forSelect
      [(open)]="open"
      [modal]="modal()"
      [dismissible]="dismissible()"
      (escapeKeyDown)="onEscape($event)"
      (pointerDownOutside)="onPointer($event)"
      (focusOutside)="onFocus($event)"
      (interactOutside)="onInteract($event)"
    >
      <button forSelectTrigger>Trigger</button>
      @if (open()) {
        <div forSelectContent>
          <button data-test-id="apple" forSelectOption value="apple">Apple</button>
        </div>
      }
    </div>
  `,
})
class SelectDismissContractHost {
  readonly open = signal(false);
  readonly modal = signal(false);
  readonly dismissible = signal(true);
  escapeVeto = false;
  pointerVeto = false;
  focusVeto = false;
  eCount = 0;
  pCount = 0;
  fCount = 0;
  iCount = 0;
  onEscape(event: VetoableNativeEvent<KeyboardEvent>): void {
    this.eCount += 1;
    if (this.escapeVeto) event.preventDefault();
  }
  onPointer(event: VetoableNativeEvent<PointerEvent>): void {
    this.pCount += 1;
    if (this.pointerVeto) event.preventDefault();
  }
  onFocus(event: VetoableNativeEvent<FocusEvent>): void {
    this.fCount += 1;
    if (this.focusVeto) event.preventDefault();
  }
  onInteract(_event: VetoableNativeEvent<PointerEvent | FocusEvent>): void {
    this.iCount += 1;
  }
}

@Component({
  imports: [ForSelect, ForSelectTrigger],
  template: `
    <div
      forSelect
      [disabled]="disabled()"
      [readonly]="isReadonly()"
      [required]="required()"
      [invalid]="invalid()"
      [pending]="pending()"
      [touched]="touched()"
      [dirty]="dirty()"
    >
      <button forSelectTrigger>Trigger</button>
    </div>
  `,
})
class SelectFormControlHost {
  readonly disabled = signal(false);
  readonly isReadonly = signal(false);
  readonly required = signal(false);
  readonly invalid = signal(false);
  readonly pending = signal(false);
  readonly touched = signal(false);
  readonly dirty = signal(false);
}

/**
 * The option directive owns `[id]` (auto-generated) so literal `id="x"`
 * attributes get replaced. Tests query options by an opt-in `data-test-id`
 * attribute that the directive doesn't touch.
 */
function getOption(testId: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`[data-test-id="${testId}"]`);
  if (!el) {
    throw new Error(`Option [data-test-id="${testId}"] not found in DOM.`);
  }
  return el;
}

function activeTestId(): string | null {
  return document.activeElement?.getAttribute('data-test-id') ?? null;
}

@Component({
  imports: [ForFieldset, ForSelect, ForSelectTrigger],
  template: `
    <form>
      <div forFieldset [disabled]="fieldsetDisabled()">
        <div
          forSelect
          name="fruit"
          [required]="required()"
          [(value)]="value"
          [itemToFormValue]="toId"
        >
          <button forSelectTrigger>Fruit</button>
        </div>
      </div>
    </form>
  `,
})
class NativeSubmissionFixture implements NativeSubmissionHost {
  readonly value = signal<readonly { readonly id: string }[]>([]);
  readonly fieldsetDisabled = signal(false);
  readonly required = signal(false);
  readonly toId = (item: { readonly id: string }): string => item.id;
  commit(): void {
    this.value.set([{ id: 'apple' }]);
  }
  clear(): void {
    this.value.set([]);
  }
}

const itemsUpTo = <N extends number | undefined>(total: N) =>
  (total === undefined ? undefined : Array.from({ length: total }, (_, i) => `item-${i}`)) as
    readonly string[] | (N extends undefined ? undefined : never);
const indexOfItem = (item: string): number => Number(item.slice('item-'.length));
const labelOfItem = (item: string): string => `Item ${indexOfItem(item)}`;

describe('ForSelect', () => {
  assertNativeSubmissionContract(NativeSubmissionFixture, {
    entries: [['fruit', 'apple']],
  });

  describe('focus (focus-on-error)', () => {
    it('moves focus to the trigger, not the wrapper host', async () => {
      const { el, fixture, flush } = renderHost(SelectHost);
      await flush();
      const select = fixture.debugElement.query(By.directive(ForSelect)).injector.get(ForSelect);
      select.focus();
      expect(document.activeElement).toBe(el.querySelector('[forSelectTrigger]'));
    });
  });

  afterEachOverlayCleanup();

  assertDataStateContract({
    vocabulary: ['closed', 'open'],
    mount: () => {
      const r = renderHost(SelectHost);
      return {
        pieces: () => ({
          root: r.query<HTMLElement>('[forSelect]'),
          trigger: r.query<HTMLElement>('[forSelectTrigger]'),
          content: document.querySelector<HTMLElement>('[forSelectContent]'),
        }),
        setState: (state) => r.instance.open.set(state === 'open'),
        flush: r.flush,
      };
    },
  });

  describe('focusout touched (containment vs. the wrapper)', () => {
    @Component({
      imports: [ForSelect, ForSelectTrigger],
      template: `
        <div forSelect [(open)]="open" [(value)]="value" [(touched)]="touched">
          <button forSelectTrigger data-test-id="trigger">Trigger</button>
          <button type="button" data-test-id="clear">Clear</button>
        </div>
      `,
    })
    class ClearButtonSelectHost {
      readonly open = signal(false);
      readonly value = signal<readonly string[]>([]);
      readonly touched = signal(false);
    }

    it('does not mark touched when focus moves to a sibling inside the [forSelect] wrapper', async () => {
      const { el, fixture, flush } = renderHost(ClearButtonSelectHost);
      await flush();
      const trigger = el.querySelector<HTMLElement>('[data-test-id="trigger"]')!;
      const clear = el.querySelector<HTMLElement>('[data-test-id="clear"]')!;

      trigger.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: clear }));
      await flush();

      expect(fixture.componentInstance.touched()).toBe(false);
    });

    it('marks touched when focus leaves the [forSelect] wrapper entirely', async () => {
      const { el, fixture, flush } = renderHost(ClearButtonSelectHost);
      await flush();
      const trigger = el.querySelector<HTMLElement>('[data-test-id="trigger"]')!;
      const outside = document.createElement('button');
      document.body.appendChild(outside);

      try {
        trigger.dispatchEvent(
          new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }),
        );
        await flush();
        expect(fixture.componentInstance.touched()).toBe(true);
      } finally {
        outside.remove();
      }
    });
  });

  describe('a11y baseline', () => {
    it('pairs the combobox trigger with the listbox surface it labels', async () => {
      const r = renderHost(SelectHost);
      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;

      expect(trigger.getAttribute('role')).toBe('combobox');

      r.instance.open.set(true);
      await flush(r.fixture);

      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content.getAttribute('role')).toBe('listbox');
      expect(content.getAttribute('aria-labelledby')).toBe(trigger.id);
    });

    it('options carry role=option + aria-selected', async () => {
      const r = renderHost(SelectHost);
      r.instance.value.set(['banana']);
      r.instance.open.set(true);
      await flush(r.fixture);

      const apple = getOption('apple');
      const banana = getOption('banana');
      expect(apple.getAttribute('role')).toBe('option');
      expect(apple.getAttribute('aria-selected')).toBe('false');
      expect(banana.getAttribute('aria-selected')).toBe('true');
    });

    it('exposes aria-multiselectable when multiple is on', async () => {
      const r = renderHost(SelectHost);
      r.instance.multiple.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content.getAttribute('aria-multiselectable')).toBe('true');
    });

    it('reflects data-readonly on the root while read-only, and clears it', async () => {
      const r = renderHost(SelectHost);
      const root = r.query<HTMLElement>('[forSelect]')!;
      expect(root.hasAttribute('data-readonly')).toBe(false);

      r.instance.readonly.set(true);
      await flush(r.fixture);
      expect(root.getAttribute('data-readonly')).toBe('');

      r.instance.readonly.set(false);
      await flush(r.fixture);
      expect(root.hasAttribute('data-readonly')).toBe(false);
    });

    it('keeps the listbox content where the template writes it, as a popover of the top layer', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content.parentElement).toBe(document.querySelector('[forSelect]'));
      expect(content.getAttribute('popover')).toBe('manual');
    });
  });

  describe('trigger interaction (closed)', () => {
    it('opens on click and focuses the first option when nothing selected', async () => {
      const r = renderHost(SelectHost);
      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      trigger.click();
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(activeTestId()).toBe('apple');
    });

    it('opens on click and focuses the selected option', async () => {
      const r = renderHost(SelectHost);
      r.instance.value.set(['banana']);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      trigger.click();
      await flush(r.fixture);

      expect(activeTestId()).toBe('banana');
    });

    it('opens on ArrowDown and focuses first option', async () => {
      const r = renderHost(SelectHost);
      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      pressKey(trigger, 'ArrowDown');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(activeTestId()).toBe('apple');
    });

    it('opens on ArrowUp and focuses last enabled option (no selection)', async () => {
      const r = renderHost(SelectHost);
      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      pressKey(trigger, 'ArrowUp');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(activeTestId()).toBe('date');
    });

    it('opens on ArrowUp and focuses selected option (when one is selected)', async () => {
      const r = renderHost(SelectHost);
      r.instance.value.set(['banana']);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      pressKey(trigger, 'ArrowUp');
      await flush(r.fixture);
      expect(activeTestId()).toBe('banana');
    });

    it('opens on Home and focuses the first enabled option, ignoring the selection', async () => {
      const r = renderHost(SelectHost);
      r.instance.value.set(['banana']);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      const event = pressKey(trigger, 'Home');
      await flush(r.fixture);

      expect(event.defaultPrevented).toBe(true);
      expect(r.instance.open()).toBe(true);
      expect(activeTestId()).toBe('apple');
    });

    it('opens on End and focuses the last enabled option, ignoring the selection', async () => {
      const r = renderHost(SelectHost);
      r.instance.value.set(['banana']);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      const event = pressKey(trigger, 'End');
      await flush(r.fixture);

      expect(event.defaultPrevented).toBe(true);
      expect(r.instance.open()).toBe(true);
      expect(activeTestId()).toBe('date');
    });

    it('does nothing when disabled', async () => {
      const r = renderHost(SelectHost);
      r.instance.disabled.set(true);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      trigger.click();
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);

      pressKey(trigger, 'ArrowDown');
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);
      expect(trigger.getAttribute('data-disabled')).toBe('');
    });
  });

  describe('single-mode selection', () => {
    it('click selects and closes the listbox', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('banana').click();
      await flush(r.fixture);

      expect(r.instance.value()).toEqual(['banana']);
      expect(r.instance.open()).toBe(false);
    });

    it('Enter on focused option selects + closes (native button click)', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      // Native button click is synthesized via Enter on most browsers; simulate
      // via direct .click() since jsdom doesn't implement Enter→click.
      getOption('banana').click();
      await flush(r.fixture);
      expect(r.instance.value()).toEqual(['banana']);
      expect(r.instance.open()).toBe(false);
    });

    it('selecting the same value again is idempotent (no deselect)', async () => {
      const r = renderHost(SelectHost);
      r.instance.value.set(['banana']);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('banana').click();
      await flush(r.fixture);
      expect(r.instance.value()).toEqual(['banana']);
    });

    it('selecting a different value replaces the selection', async () => {
      const r = renderHost(SelectHost);
      r.instance.value.set(['apple']);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('banana').click();
      await flush(r.fixture);
      expect(r.instance.value()).toEqual(['banana']);
    });

    it('disabled option is a no-op', async () => {
      const r = renderHost(SelectHost);
      r.instance.cherryDisabled.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('cherry').click();
      await flush(r.fixture);
      expect(r.instance.value()).toEqual([]);
      expect(r.instance.open()).toBe(true);
    });

    it('readonly blocks click selection but stays open', async () => {
      const r = renderHost(SelectHost);
      r.instance.readonly.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('banana').click();
      await flush(r.fixture);
      expect(r.instance.value()).toEqual([]);
      expect(r.instance.open()).toBe(true);
    });

    it('selectionFollowsFocus commits on arrow nav', async () => {
      const r = renderHost(SelectHost);
      r.instance.selectionFollowsFocus.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      const apple = getOption('apple');
      apple.focus();
      pressKey(apple, 'ArrowDown');
      await flush(r.fixture);

      expect(activeTestId()).toBe('banana');
      expect(r.instance.value()).toEqual(['banana']);
    });

    it('selectionFollowsFocus commits on a typeahead match (issue #2119)', async () => {
      const r = renderHost(SelectHost);
      r.instance.selectionFollowsFocus.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      const apple = getOption('apple');
      apple.focus();
      pressKey(apple, 'd');
      await flush(r.fixture);

      expect(activeTestId()).toBe('date');
      expect(r.instance.value()).toEqual(['date']);
      expect(r.instance.open()).toBe(true);
    });

    it('reads selectionFollowsFocus from provideForSelectDefaults when no input is bound', async () => {
      const r = renderHost(ScopedKeyboardDefaultsHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const apple = getOption('apple');
      apple.focus();
      pressKey(apple, 'ArrowDown');
      await flush(r.fixture);

      expect(activeTestId()).toBe('banana');
      expect(r.instance.value()).toEqual(['banana']);
    });

    it('falls back to the provided default while [selectionFollowsFocus] is undefined', () => {
      @Component({
        imports: [ForSelect],
        providers: [provideForSelectDefaults({ selectionFollowsFocus: true })],
        template: `<div forSelect [selectionFollowsFocus]="follows"></div>`,
      })
      class UndefinedFollowsHost {
        readonly follows: boolean | undefined = undefined;
      }
      const { fixture } = renderHost(UndefinedFollowsHost);
      const select = fixture.debugElement.query(By.directive(ForSelect)).injector.get(ForSelect);
      expect(select.selectionFollowsFocus()).toBe(true);
    });

    it('selectionFollowsFocus is ignored in readonly', async () => {
      const r = renderHost(SelectHost);
      r.instance.selectionFollowsFocus.set(true);
      r.instance.readonly.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      const apple = getOption('apple');
      apple.focus();
      pressKey(apple, 'ArrowDown');
      await flush(r.fixture);

      expect(activeTestId()).toBe('banana');
      expect(r.instance.value()).toEqual([]);
    });
  });

  describe('multi-mode selection', () => {
    it('click toggles values and stays open', async () => {
      const r = renderHost(SelectHost);
      r.instance.multiple.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('apple').click();
      await flush(r.fixture);
      expect(r.instance.value()).toEqual(['apple']);
      expect(r.instance.open()).toBe(true);

      getOption('banana').click();
      await flush(r.fixture);
      expect(r.instance.value()).toEqual(['apple', 'banana']);
      expect(r.instance.open()).toBe(true);

      getOption('apple').click();
      await flush(r.fixture);
      expect(r.instance.value()).toEqual(['banana']);
      expect(r.instance.open()).toBe(true);
    });
  });

  describe('multi-select APG keyboard (non-virtualized)', () => {
    const openMulti = async (initial: readonly string[] = []) => {
      const r = renderHost(SelectHost);
      r.instance.multiple.set(true);
      r.instance.value.set(initial);
      r.instance.open.set(true);
      await flush(r.fixture);
      return r;
    };

    describe('Shift+ArrowDown / Shift+ArrowUp', () => {
      it('moves focus to the next option AND toggles it on', async () => {
        const r = await openMulti();
        getOption('apple').focus();
        pressKey(getOption('apple'), 'ArrowDown', { shiftKey: true });
        await flush(r.fixture);
        expect(activeTestId()).toBe('banana');
        expect(r.instance.value()).toEqual(['banana']);
      });

      it('toggles an already-selected option off on Shift+Arrow', async () => {
        const r = await openMulti(['banana']);
        getOption('apple').focus();
        pressKey(getOption('apple'), 'ArrowDown', { shiftKey: true });
        await flush(r.fixture);
        expect(activeTestId()).toBe('banana');
        expect(r.instance.value()).toEqual([]);
      });

      it('Shift+ArrowUp toggles the previous option', async () => {
        const r = await openMulti();
        getOption('banana').focus();
        pressKey(getOption('banana'), 'ArrowUp', { shiftKey: true });
        await flush(r.fixture);
        expect(activeTestId()).toBe('apple');
        expect(r.instance.value()).toEqual(['apple']);
      });

      it('skips disabled options', async () => {
        const r = await openMulti();
        r.instance.cherryDisabled.set(true);
        await flush(r.fixture);
        getOption('banana').focus();
        pressKey(getOption('banana'), 'ArrowDown', { shiftKey: true });
        await flush(r.fixture);
        expect(activeTestId()).toBe('date');
        expect(r.instance.value()).toEqual(['date']);
      });

      it('does NOT toggle in single mode (just moves focus)', async () => {
        const r = renderHost(SelectHost);
        r.instance.open.set(true);
        await flush(r.fixture);
        getOption('apple').focus();
        pressKey(getOption('apple'), 'ArrowDown', { shiftKey: true });
        await flush(r.fixture);
        expect(activeTestId()).toBe('banana');
        expect(r.instance.value()).toEqual([]);
      });

      it('respects readonly (no toggle, focus still moves)', async () => {
        const r = await openMulti();
        r.instance.readonly.set(true);
        await flush(r.fixture);
        getOption('apple').focus();
        pressKey(getOption('apple'), 'ArrowDown', { shiftKey: true });
        await flush(r.fixture);
        expect(activeTestId()).toBe('banana');
        expect(r.instance.value()).toEqual([]);
      });

      it('Shift+ArrowDown on the last option is a no-op (no wrap, no toggle)', async () => {
        const r = await openMulti();
        getOption('date').focus();
        pressKey(getOption('date'), 'ArrowDown', { shiftKey: true });
        await flush(r.fixture);
        expect(activeTestId()).toBe('date');
        expect(r.instance.value()).toEqual([]);
      });

      it('Shift+ArrowUp on the first option is a no-op (no wrap, no toggle)', async () => {
        const r = await openMulti();
        getOption('apple').focus();
        pressKey(getOption('apple'), 'ArrowUp', { shiftKey: true });
        await flush(r.fixture);
        expect(activeTestId()).toBe('apple');
        expect(r.instance.value()).toEqual([]);
      });
    });

    describe('Shift+Space (range from anchor)', () => {
      it('selects the contiguous range from anchor to focused option (forward)', async () => {
        const r = await openMulti();
        getOption('apple').click();
        await flush(r.fixture);
        getOption('date').focus();
        pressKey(getOption('date'), ' ', { shiftKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['apple', 'banana', 'cherry', 'date']);
      });

      it('selects the contiguous range from anchor to focused option (backward)', async () => {
        const r = await openMulti();
        getOption('date').click();
        await flush(r.fixture);
        getOption('apple').focus();
        pressKey(getOption('apple'), ' ', { shiftKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['date', 'apple', 'banana', 'cherry']);
      });

      it('preserves selection outside the range', async () => {
        const r = await openMulti(['date']);
        getOption('apple').click();
        await flush(r.fixture);
        getOption('banana').focus();
        pressKey(getOption('banana'), ' ', { shiftKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['date', 'apple', 'banana']);
      });

      it('skips disabled options in the range', async () => {
        const r = await openMulti();
        r.instance.cherryDisabled.set(true);
        await flush(r.fixture);
        getOption('apple').click();
        await flush(r.fixture);
        getOption('date').focus();
        pressKey(getOption('date'), ' ', { shiftKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['apple', 'banana', 'date']);
      });

      it('falls back to selecting the focused option when no anchor exists', async () => {
        const r = await openMulti();
        getOption('banana').focus();
        pressKey(getOption('banana'), ' ', { shiftKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['banana']);
      });

      it('preventDefault stops the native button activation', async () => {
        const r = await openMulti();
        getOption('apple').focus();
        const event = pressKey(getOption('apple'), ' ', { shiftKey: true });
        await flush(r.fixture);
        expect(event.defaultPrevented).toBe(true);
      });
    });

    describe('Ctrl/Cmd+A', () => {
      it('selects every enabled option', async () => {
        const r = await openMulti();
        getOption('apple').focus();
        pressKey(getOption('apple'), 'a', { ctrlKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['apple', 'banana', 'cherry', 'date']);
      });

      it('also accepts uppercase A', async () => {
        const r = await openMulti();
        getOption('apple').focus();
        pressKey(getOption('apple'), 'A', { ctrlKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toHaveLength(4);
      });

      it('also accepts metaKey (mac Cmd+A)', async () => {
        const r = await openMulti();
        getOption('apple').focus();
        pressKey(getOption('apple'), 'a', { metaKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toHaveLength(4);
      });

      it('clears the selection when every enabled option is already selected (toggle)', async () => {
        const r = await openMulti(['apple', 'banana', 'cherry', 'date']);
        getOption('apple').focus();
        pressKey(getOption('apple'), 'a', { ctrlKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toEqual([]);
      });

      it('skips disabled options', async () => {
        const r = await openMulti();
        r.instance.cherryDisabled.set(true);
        await flush(r.fixture);
        getOption('apple').focus();
        pressKey(getOption('apple'), 'a', { ctrlKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['apple', 'banana', 'date']);
      });

      it('no-op in single mode', async () => {
        const r = renderHost(SelectHost);
        r.instance.open.set(true);
        await flush(r.fixture);
        getOption('apple').focus();
        pressKey(getOption('apple'), 'a', { ctrlKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toEqual([]);
      });
    });

    describe('Ctrl+Shift+Home / Ctrl+Shift+End', () => {
      it('Ctrl+Shift+End selects from current to the last option and focuses it', async () => {
        const r = await openMulti();
        getOption('banana').focus();
        pressKey(getOption('banana'), 'End', { ctrlKey: true, shiftKey: true });
        await flush(r.fixture);
        expect(activeTestId()).toBe('date');
        expect(r.instance.value()).toEqual(['banana', 'cherry', 'date']);
      });

      it('Ctrl+Shift+Home selects from current to the first option and focuses it', async () => {
        const r = await openMulti();
        getOption('banana').focus();
        pressKey(getOption('banana'), 'Home', { ctrlKey: true, shiftKey: true });
        await flush(r.fixture);
        expect(activeTestId()).toBe('apple');
        expect(r.instance.value()).toEqual(['apple', 'banana']);
      });

      it('preserves selection outside the range', async () => {
        const r = await openMulti(['date']);
        getOption('banana').focus();
        pressKey(getOption('banana'), 'Home', { ctrlKey: true, shiftKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['date', 'apple', 'banana']);
      });

      it('skips disabled options in the range and lands focus on the last enabled edge', async () => {
        const r = await openMulti();
        r.instance.cherryDisabled.set(true);
        await flush(r.fixture);
        getOption('banana').focus();
        pressKey(getOption('banana'), 'End', { ctrlKey: true, shiftKey: true });
        await flush(r.fixture);
        expect(activeTestId()).toBe('date');
        expect(r.instance.value()).toEqual(['banana', 'date']);
      });

      it('respects readonly (no selection change, focus still moves to the edge)', async () => {
        const r = await openMulti();
        r.instance.readonly.set(true);
        await flush(r.fixture);
        getOption('banana').focus();
        pressKey(getOption('banana'), 'End', { ctrlKey: true, shiftKey: true });
        await flush(r.fixture);
        expect(activeTestId()).toBe('date');
        expect(r.instance.value()).toEqual([]);
      });

      it('no-op in single mode', async () => {
        const r = renderHost(SelectHost);
        r.instance.open.set(true);
        await flush(r.fixture);
        getOption('banana').focus();
        pressKey(getOption('banana'), 'End', { ctrlKey: true, shiftKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toEqual([]);
      });
    });

    describe('anchor lifecycle', () => {
      it('is set on click activation', async () => {
        const r = await openMulti();
        getOption('banana').click();
        await flush(r.fixture);
        getOption('apple').focus();
        pressKey(getOption('apple'), ' ', { shiftKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['banana', 'apple']);
      });

      it('moves to the most recent click', async () => {
        const r = await openMulti();
        getOption('apple').click();
        getOption('date').click();
        await flush(r.fixture);
        getOption('banana').focus();
        pressKey(getOption('banana'), ' ', { shiftKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['apple', 'date', 'banana', 'cherry']);
      });

      it('survives an insert of preceding options (identity anchor, not DOM index)', async () => {
        @Component({
          imports: BASE_IMPORTS,
          template: `
            <div forSelect multiple [(open)]="open" [(value)]="value">
              <button forSelectTrigger>Trigger</button>
              @if (open()) {
                <div forSelectContent>
                  @for (o of options(); track o) {
                    <button forSelectOption [value]="o" [attr.data-test-id]="o">{{ o }}</button>
                  }
                </div>
              }
            </div>
          `,
        })
        class DynamicMultiSelectHost {
          readonly open = signal(false);
          readonly value = signal<readonly string[]>([]);
          readonly options = signal<readonly string[]>(['apple', 'banana', 'cherry', 'date']);
        }

        const r = renderHost(DynamicMultiSelectHost);
        r.instance.open.set(true);
        await flush(r.fixture);

        getOption('banana').click();
        await flush(r.fixture);

        r.instance.options.update((opts) => ['almond', ...opts]);
        await flush(r.fixture);

        getOption('date').focus();
        pressKey(getOption('date'), ' ', { shiftKey: true });
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['banana', 'cherry', 'date']);
      });
    });

    describe('range navigation scrolls the focused option into view (#1284)', () => {
      it('Shift+ArrowDown reveals the extended option', () =>
        withScrollIntoViewStub(async (stub) => {
          const r = await openMulti();
          getOption('apple').focus();
          pressKey(getOption('apple'), 'ArrowDown', { shiftKey: true });
          await flush(r.fixture);
          expect(activeTestId()).toBe('banana');
          expect(stub.mock.contexts).toContain(getOption('banana'));
        }));

      it('Ctrl+Shift+End reveals the range edge option', () =>
        withScrollIntoViewStub(async (stub) => {
          const r = await openMulti();
          getOption('banana').focus();
          pressKey(getOption('banana'), 'End', { ctrlKey: true, shiftKey: true });
          await flush(r.fixture);
          expect(activeTestId()).toBe('date');
          expect(stub.mock.contexts).toContain(getOption('date'));
        }));
    });
  });

  describe('keyboard navigation (open)', () => {
    it('ArrowDown / ArrowUp move focus, wrapping with loop', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const apple = getOption('apple');
      apple.focus();
      pressKey(apple, 'ArrowDown');
      await flush(r.fixture);
      expect(activeTestId()).toBe('banana');

      document.activeElement!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
      );
      await flush(r.fixture);
      expect(activeTestId()).toBe('apple');
    });

    it('reads the loop default from provideForSelectDefaults when no [loop] is bound', async () => {
      const r = renderHost(ScopedKeyboardDefaultsHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const apple = getOption('apple');
      apple.focus();
      pressKey(apple, 'ArrowUp');
      await flush(r.fixture);
      expect(activeTestId()).toBe('apple');
    });

    it('Home / End jump to first / last enabled', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const apple = getOption('apple');
      apple.focus();
      pressKey(apple, 'End');
      await flush(r.fixture);
      expect(activeTestId()).toBe('date');

      document.activeElement!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Home', bubbles: true }),
      );
      await flush(r.fixture);
      expect(activeTestId()).toBe('apple');
    });

    it('PageDown / PageUp jump to last / first enabled', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const apple = getOption('apple');
      apple.focus();
      pressKey(apple, 'PageDown');
      await flush(r.fixture);
      expect(activeTestId()).toBe('date');

      document.activeElement!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }),
      );
      await flush(r.fixture);
      expect(activeTestId()).toBe('apple');
    });

    it('navigation skips disabled options', async () => {
      const r = renderHost(SelectHost);
      r.instance.cherryDisabled.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      const banana = getOption('banana');
      banana.focus();
      pressKey(banana, 'ArrowDown');
      await flush(r.fixture);
      expect(activeTestId()).toBe('date');
    });

    it('Tab commits the focused option, closes, and parks focus on the trigger', async () => {
      const r = renderHost(SelectHost);
      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      r.instance.open.set(true);
      await flush(r.fixture);

      const banana = getOption('banana');
      banana.focus();
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        bubbles: true,
        cancelable: true,
      });
      banana.dispatchEvent(event);
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(r.instance.value()).toEqual(['banana']);
      // Focus is parked on the trigger so the browser's Tab default action
      // can advance from a stable element to the next focusable.
      expect(document.activeElement).toBe(trigger);
      // CRITICAL: Tab must NOT preventDefault, otherwise the browser would
      // not advance focus past the trigger.
      expect(event.defaultPrevented).toBe(false);
    });

    it('Shift+Tab commits the focused option (same handling as Tab)', async () => {
      const r = renderHost(SelectHost);
      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      r.instance.open.set(true);
      await flush(r.fixture);

      const date = getOption('date');
      date.focus();
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      });
      date.dispatchEvent(event);
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(r.instance.value()).toEqual(['date']);
      expect(document.activeElement).toBe(trigger);
      expect(event.defaultPrevented).toBe(false);
    });

    it('Tab in multi-mode closes without overwriting selection', async () => {
      const r = renderHost(SelectHost);
      r.instance.multiple.set(true);
      r.instance.value.set(['apple', 'banana']);
      r.instance.open.set(true);
      await flush(r.fixture);

      const date = getOption('date');
      date.focus();
      date.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }),
      );
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      // Multi-mode: nothing committed by Tab — selection stays as-is.
      expect(r.instance.value()).toEqual(['apple', 'banana']);
    });

    it('Tab on a disabled select is a no-op', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      // Flip disabled after the listbox is mounted so options exist.
      r.instance.disabled.set(true);
      await flush(r.fixture);

      const apple = getOption('apple');
      apple.focus();
      apple.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }),
      );
      await flush(r.fixture);

      // Disabled short-circuits commitOnTab — no value change, listbox stays open.
      expect(r.instance.value()).toEqual([]);
      expect(r.instance.open()).toBe(true);
    });

    describe('Tab from a focus that is not an option', () => {
      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div forSelect [(open)]="open" [(value)]="value">
            <button forSelectTrigger data-test-id="trigger">Fruit</button>
            @if (open()) {
              <div forSelectContent data-test-id="content">
                <button
                  data-test-id="apple"
                  forSelectOption
                  value="apple"
                  [disabled]="allDisabled()"
                >
                  Apple
                </button>
                <button
                  data-test-id="banana"
                  forSelectOption
                  value="banana"
                  [disabled]="allDisabled()"
                >
                  Banana
                </button>
                @if (withButton()) {
                  <button type="button" data-test-id="consumer">Help</button>
                }
              </div>
            }
          </div>
        `,
      })
      class TabOutHost {
        readonly open = signal(false);
        readonly value = signal<readonly string[]>([]);
        readonly allDisabled = signal(false);
        readonly withButton = signal(true);
      }

      async function tabFrom(
        r: RenderResult<TabOutHost>,
        from: HTMLElement,
        shiftKey = false,
      ): Promise<KeyboardEvent> {
        from.focus();
        const event = new KeyboardEvent('keydown', {
          key: 'Tab',
          shiftKey,
          bubbles: true,
          cancelable: true,
        });
        from.dispatchEvent(event);
        await flush(r.fixture);
        return event;
      }

      it('Tab from a consumer button inside the content parks focus on the trigger', async () => {
        const r = renderHost(TabOutHost);
        r.instance.open.set(true);
        await flush(r.fixture);

        const event = await tabFrom(r, getOption('consumer'));

        expect(activeTestId()).toBe('trigger');
        expect(r.instance.open()).toBe(false);
        expect(r.instance.value()).toEqual([]);
        expect(event.defaultPrevented).toBe(false);
      });

      it('Shift+Tab from a consumer button inside the content lands on the trigger', async () => {
        const r = renderHost(TabOutHost);
        r.instance.open.set(true);
        await flush(r.fixture);

        const event = await tabFrom(r, getOption('consumer'), true);

        expect(activeTestId()).toBe('trigger');
        expect(r.instance.open()).toBe(false);
        expect(event.defaultPrevented).toBe(true);
      });

      it('Tab from the content itself, when every option is disabled, parks focus on the trigger', async () => {
        const r = renderHost(TabOutHost);
        r.instance.allDisabled.set(true);
        r.instance.withButton.set(false);
        r.instance.open.set(true);
        await flush(r.fixture);
        expect(activeTestId()).toBe('content');

        await tabFrom(r, getOption('content'));

        expect(activeTestId()).toBe('trigger');
        expect(r.instance.open()).toBe(false);
      });
    });

    it('Tab on a readonly select moves focus / closes but does not commit', async () => {
      const r = renderHost(SelectHost);
      r.instance.readonly.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      const banana = getOption('banana');
      banana.focus();
      banana.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }),
      );
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      // Readonly: close fine, but no value mutation.
      expect(r.instance.value()).toEqual([]);
    });
  });

  describe('RTL', () => {
    @Component({
      imports: BASE_IMPORTS,
      template: `
        <div forSelect [(open)]="open" [orientation]="orientation()" [dir]="dir()">
          <button forSelectTrigger>open</button>
          @if (open()) {
            <div forSelectContent>
              <button data-test-id="apple" forSelectOption value="apple">Apple</button>
              <button data-test-id="banana" forSelectOption value="banana">Banana</button>
              <button data-test-id="cherry" forSelectOption value="cherry">Cherry</button>
            </div>
          }
        </div>
      `,
    })
    class RtlSelectHost {
      readonly open = signal(false);
      readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
      readonly dir = signal<'ltr' | 'rtl'>('rtl');
    }

    it('reflects dir to the native dir attribute for both ltr and rtl', async () => {
      const r = renderHost(RtlSelectHost);
      const root = r.query<HTMLElement>('[forSelect]')!;

      expect(root.getAttribute('dir')).toBe('rtl');

      r.instance.dir.set('ltr');
      await r.flush();
      expect(root.getAttribute('dir')).toBe('ltr');
    });

    it('horizontal: ArrowLeft becomes the forward direction under dir="rtl"', async () => {
      const r = renderHost(RtlSelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const apple = getOption('apple');
      apple.focus();
      pressKey(apple, 'ArrowLeft');
      await flush(r.fixture);
      expect(activeTestId()).toBe('banana');
    });

    it('vertical: ArrowUp / ArrowDown stay axis-positive (dir does not flip them)', async () => {
      const r = renderHost(RtlSelectHost);
      r.instance.orientation.set('vertical');
      r.instance.open.set(true);
      await flush(r.fixture);

      const apple = getOption('apple');
      apple.focus();
      pressKey(apple, 'ArrowDown');
      await flush(r.fixture);
      expect(activeTestId()).toBe('banana');

      document.activeElement!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
      );
      await flush(r.fixture);
      expect(activeTestId()).toBe('apple');
    });
  });

  describe('typeahead', () => {
    it('open: prefix-matches and focuses first match', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const apple = getOption('apple');
      apple.focus();
      pressKey(apple, 'd');
      await flush(r.fixture);
      expect(activeTestId()).toBe('date');
    });

    it('closed (single mode): selects matching option without opening', async () => {
      const r = renderHost(SelectHost);
      // Closed-state typeahead reads from the cached option snapshot — the
      // live registry is empty while the listbox is unmounted. Pre-warm the
      // cache by opening + closing once so options are recorded.
      r.instance.open.set(true);
      await flush(r.fixture);
      r.instance.open.set(false);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      pressKey(trigger, 'b');
      await flush(r.fixture);

      expect(r.instance.value()).toEqual(['banana']);
      expect(r.instance.open()).toBe(false);
    });

    describe('typeahead text resolution (issue #2754)', () => {
      interface Country {
        readonly code: string;
        readonly name: string;
        readonly flag: string;
      }
      const COUNTRIES: readonly Country[] = [
        { code: 'fr', name: 'France', flag: '🇫🇷' },
        { code: 'de', name: 'Germany', flag: '🇩🇪' },
      ];

      @Component({
        imports: HOST_IMPORTS,
        template: `
          <div forSelect [(open)]="open" [(value)]="value" [itemToLabel]="toLabel()">
            <button forSelectTrigger><span forSelectValue placeholder="Country"></span></button>
            @if (open()) {
              <div forSelectContent>
                @for (c of countries; track c.code) {
                  <button
                    forSelectOption
                    [value]="c"
                    [textValue]="withTextValue() ? c.name : ''"
                    [attr.data-test-id]="c.code"
                  >
                    {{ c.flag }} {{ c.name }}
                  </button>
                }
              </div>
            }
          </div>
        `,
      })
      class CountrySelectHost {
        readonly countries = COUNTRIES;
        readonly open = signal(false);
        readonly value = signal<readonly Country[]>([]);
        readonly withTextValue = signal(false);
        readonly toLabel = signal<((c: Country) => string) | undefined>(undefined);
      }

      type Setup = (host: CountrySelectHost) => void;
      const BY_ITEM_TO_LABEL: Setup = (h) => h.toLabel.set((c: Country) => c.name);
      const BY_TEXT_VALUE: Setup = (h) => h.withTextValue.set(true);

      async function pressOnOpenListbox(setup: Setup | null, key: string): Promise<string | null> {
        const r = renderHost(CountrySelectHost);
        setup?.(r.instance);
        r.instance.open.set(true);
        await flush(r.fixture);
        const france = getOption('fr');
        france.focus();
        pressKey(france, key);
        await flush(r.fixture);
        return activeTestId();
      }

      async function pressOnClosedTrigger(
        setup: Setup | null,
        key: string,
      ): Promise<RenderResult<CountrySelectHost>> {
        const r = renderHost(CountrySelectHost);
        setup?.(r.instance);
        r.instance.open.set(true);
        await flush(r.fixture);
        r.instance.open.set(false);
        await flush(r.fixture);
        pressKey(r.query<HTMLButtonElement>('[forSelectTrigger]')!, key);
        await flush(r.fixture);
        return r;
      }

      for (const [name, setup] of [
        ['[itemToLabel]', BY_ITEM_TO_LABEL],
        ['textValue', BY_TEXT_VALUE],
      ] as const) {
        it(`open: focuses the option whose ${name} matches`, async () => {
          expect(await pressOnOpenListbox(setup, 'g')).toBe('de');
        });

        it(`closed: selects the option whose ${name} matches`, async () => {
          const r = await pressOnClosedTrigger(setup, 'g');
          expect(r.instance.value()).toEqual([COUNTRIES[1]]);
          expect(r.instance.open()).toBe(false);
        });
      }

      it('open: matches the rendered text when neither is set', async () => {
        expect(await pressOnOpenListbox(null, 'g')).toBe('fr');
      });

      it('closed: matches the rendered text when neither is set', async () => {
        const r = await pressOnClosedTrigger(null, 'g');
        expect(r.instance.value()).toEqual([]);
      });

      const CODES_AND_TEXT_VALUE: Setup = (h) => {
        h.toLabel.set((c: Country) => c.code);
        h.withTextValue.set(true);
      };

      it('open: prefers textValue over [itemToLabel]', async () => {
        expect(await pressOnOpenListbox(CODES_AND_TEXT_VALUE, 'g')).toBe('de');
      });

      it('closed: prefers textValue over [itemToLabel]', async () => {
        const r = await pressOnClosedTrigger(CODES_AND_TEXT_VALUE, 'd');
        expect(r.instance.value()).toEqual([]);
      });

      it('leaves the displayed label to the rendered text', async () => {
        const r = await pressOnClosedTrigger(BY_TEXT_VALUE, 'g');
        expect(r.instance.value()).toEqual([COUNTRIES[1]]);
        expect(r.query<HTMLElement>('[forSelectValue]')!.textContent!.trim()).toBe('🇩🇪 Germany');
      });
    });

    it('closed (multi mode): typeahead is ignored at the trigger', async () => {
      const r = renderHost(SelectHost);
      r.instance.multiple.set(true);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      pressKey(trigger, 'b');
      await flush(r.fixture);

      expect(r.instance.value()).toEqual([]);
      expect(r.instance.open()).toBe(false);
    });

    it('closed: matches an accented option from an unaccented key (issue #1145 item 9)', async () => {
      const r = renderHost(DiacriticsSelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      r.instance.open.set(false);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      pressKey(trigger, 'e');
      await flush(r.fixture);

      expect(r.instance.value()).toEqual(['evora']);
      expect(r.instance.open()).toBe(false);
    });

    describe('cycling and anchoring (issue #1389 item 1)', () => {
      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div forSelect [(open)]="open" [(value)]="value">
            <button forSelectTrigger>x</button>
            @if (open()) {
              <div forSelectContent>
                <button data-test-id="apple" forSelectOption value="apple">Apple</button>
                <button
                  data-test-id="apricot"
                  forSelectOption
                  value="apricot"
                  [disabled]="apricotDisabled()"
                >
                  Apricot
                </button>
                <button data-test-id="avocado" forSelectOption value="avocado">Avocado</button>
                <button data-test-id="banana" forSelectOption value="banana">Banana</button>
              </div>
            }
          </div>
        `,
      })
      class TypeaheadSelectHost {
        readonly open = signal(false);
        readonly value = signal<readonly string[]>([]);
        readonly apricotDisabled = signal(false);
      }

      it('open: cycles through same-initial options on repeated key with wrap', async () => {
        const r = renderHost(TypeaheadSelectHost);
        r.instance.open.set(true);
        await flush(r.fixture);

        const apple = getOption('apple');
        apple.focus();
        pressKey(apple, 'a');
        await flush(r.fixture);
        expect(activeTestId()).toBe('apricot');

        pressKey(getOption('apricot'), 'a');
        await flush(r.fixture);
        expect(activeTestId()).toBe('avocado');

        pressKey(getOption('avocado'), 'a');
        await flush(r.fixture);
        expect(activeTestId()).toBe('apple');
      });

      it('open: skips disabled options while cycling on repeated key', async () => {
        const r = renderHost(TypeaheadSelectHost);
        r.instance.apricotDisabled.set(true);
        r.instance.open.set(true);
        await flush(r.fixture);

        const apple = getOption('apple');
        apple.focus();
        pressKey(apple, 'a');
        await flush(r.fixture);
        expect(activeTestId()).toBe('avocado');

        pressKey(getOption('avocado'), 'a');
        await flush(r.fixture);
        expect(activeTestId()).toBe('apple');
      });

      it('open: re-anchors the prefix scan at the focused option (does not restart from the top)', async () => {
        const r = renderHost(TypeaheadSelectHost);
        r.instance.open.set(true);
        await flush(r.fixture);

        const apricot = getOption('apricot');
        apricot.focus();
        pressKey(apricot, 'a');
        await flush(r.fixture);
        pressKey(apricot, 'p');
        await flush(r.fixture);
        expect(activeTestId()).toBe('apricot');
      });

      it('closed: cycles through same-initial options on repeated key', async () => {
        const r = renderHost(TypeaheadSelectHost);
        r.instance.open.set(true);
        await flush(r.fixture);
        r.instance.open.set(false);
        await flush(r.fixture);

        const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
        pressKey(trigger, 'a');
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['apple']);
        expect(r.instance.open()).toBe(false);

        pressKey(trigger, 'a');
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['apricot']);
        expect(r.instance.open()).toBe(false);

        pressKey(trigger, 'a');
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['avocado']);
        expect(r.instance.open()).toBe(false);
      });

      it('closed: skips a disabled option instead of committing it (issue #2119)', async () => {
        const r = renderHost(TypeaheadSelectHost);
        r.instance.apricotDisabled.set(true);
        r.instance.open.set(true);
        await flush(r.fixture);
        r.instance.open.set(false);
        await flush(r.fixture);

        const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
        pressKey(trigger, 'a');
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['apple']);

        pressKey(trigger, 'a');
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['avocado']);

        pressKey(trigger, 'a');
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['apple']);
      });

      it('closed: a match that is already the selection emits no (valueChange)', async () => {
        const r = renderHost(TypeaheadSelectHost);
        r.instance.open.set(true);
        await flush(r.fixture);
        r.instance.open.set(false);
        r.instance.value.set(['banana']);
        await flush(r.fixture);

        const select = r.fixture.debugElement
          .query(By.directive(ForSelect))
          .injector.get(ForSelect);
        const emitted: (readonly string[])[] = [];
        select.value.subscribe((v) => emitted.push(v));

        const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
        pressKey(trigger, 'b');
        await flush(r.fixture);

        expect(r.instance.value()).toEqual(['banana']);
        expect(emitted).toEqual([]);
      });

      it('closed: anchors the next match on the current selection', async () => {
        const r = renderHost(TypeaheadSelectHost);
        r.instance.value.set(['apricot']);
        r.instance.open.set(true);
        await flush(r.fixture);
        r.instance.open.set(false);
        await flush(r.fixture);

        const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
        pressKey(trigger, 'a');
        await flush(r.fixture);
        expect(r.instance.value()).toEqual(['avocado']);
        expect(r.instance.open()).toBe(false);
      });

      it('open: cycles typeahead', async () => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
        const fixture = TestBed.createComponent(TypeaheadSelectHost);
        fixture.componentInstance.open.set(true);
        await flush(fixture);

        const apple = getOption('apple');
        apple.focus();
        pressKey(apple, 'a');
        await flush(fixture);
        expect(activeTestId()).toBe('apricot');
      });
    });
  });

  describe('Escape', () => {
    it('closes and returns focus to the trigger', async () => {
      const r = renderHost(SelectHost);
      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      trigger.focus();
      r.instance.open.set(true);
      await flush(r.fixture);

      pressKey(document, 'Escape');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(document.activeElement).toBe(trigger);
    });

    it('keeps open when (escapeKeyDown) is preventDefault-ed', async () => {
      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div forSelect [(open)]="open" (escapeKeyDown)="$event.preventDefault()">
            <button forSelectTrigger>x</button>
            @if (open()) {
              <div forSelectContent>
                <button id="a" forSelectOption value="a">A</button>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(true);
      }

      const r = renderHost(Host);
      await flush(r.fixture);
      pressKey(document, 'Escape');
      await flush(r.fixture);
      expect(r.instance.open()).toBe(true);
    });
  });

  describe('outside dismissal', () => {
    it('closes on pointer-down outside both content and trigger', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const outside = document.createElement('button');
      document.body.appendChild(outside);
      const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'target', { value: outside, configurable: true });
      Object.defineProperty(event, 'composedPath', { value: () => [outside], configurable: true });
      document.dispatchEvent(event);
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      outside.remove();
    });

    it('does NOT close when pointer-down lands on the trigger (exempt)', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'target', { value: trigger, configurable: true });
      Object.defineProperty(event, 'composedPath', { value: () => [trigger], configurable: true });
      document.dispatchEvent(event);
      await flush(r.fixture);
      expect(r.instance.open()).toBe(true);
    });

    it('does NOT return focus to the trigger on an outside pointer-down close (#1389 item 4)', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      const focusSpy = vi.spyOn(trigger, 'focus');

      const outside = document.createElement('button');
      document.body.appendChild(outside);
      const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'target', { value: outside, configurable: true });
      Object.defineProperty(event, 'composedPath', { value: () => [outside], configurable: true });
      document.dispatchEvent(event);
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(focusSpy).not.toHaveBeenCalled();
      outside.remove();
    });

    it('returns focus to the trigger on an Escape close (unchanged)', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      const focusSpy = vi.spyOn(trigger, 'focus');

      pressKey(document, 'Escape');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(focusSpy).toHaveBeenCalled();
    });

    it('returns focus to the trigger on an option-select close (unchanged)', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      const focusSpy = vi.spyOn(trigger, 'focus');

      getOption('apple').click();
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(focusSpy).toHaveBeenCalled();
    });
  });

  // `[modal]` picks the core shell the surface pushes its layer through, so the
  // two modes are two layers: the anchored one lets `[forSelect]` own the
  // emit-and-close decision on Escape, while the modal one has the shell decide
  // it and the root only forward the vetoable event. One call per shell, which
  // is the pairing the adoption guard derives ([#1655](https://github.com/tutkli/forty-cdk/issues/1655)).
  const mountDismissContract =
    (modal: boolean) =>
    async (options: DismissibleLayerMountOptions = {}) => {
      const r = renderHost(SelectDismissContractHost);
      r.instance.modal.set(modal);
      r.instance.dismissible.set(options.dismissible ?? true);
      r.instance.escapeVeto = options.escapeVeto ?? false;
      r.instance.pointerVeto = options.pointerVeto ?? false;
      r.instance.focusVeto = options.focusVeto ?? false;
      r.instance.open.set(true);
      await flush(r.fixture);
      return {
        flush: () => flush(r.fixture),
        isOpen: () => r.instance.open(),
        escapeCount: () => r.instance.eCount,
        surface: () => document.querySelector<HTMLElement>('[forSelectContent]')!,
        pointerOutsideCount: () => r.instance.pCount,
        focusOutsideCount: () => r.instance.fCount,
        interactOutsideCount: () => r.instance.iCount,
      };
    };

  assertDismissibleLayerContract({ mount: mountDismissContract(false) }, { label: 'anchored' });
  assertDismissibleLayerContract({ mount: mountDismissContract(true) }, { label: 'modal' });

  assertFormControlContract(
    () => {
      const r = renderHost(SelectFormControlHost);
      const result: FormControlMountResult = {
        control: r.query<HTMLButtonElement>('[forSelectTrigger]')!,
        stateHost: r.query<HTMLElement>('[forSelect]')!,
        flush: r.flush,
        setFlag: (flag, value) => {
          switch (flag) {
            case 'disabled':
              r.instance.disabled.set(value);
              return;
            case 'readonly':
              r.instance.isReadonly.set(value);
              return;
            case 'required':
              r.instance.required.set(value);
              return;
            case 'invalid':
              r.instance.invalid.set(value);
              return;
            case 'pending':
              r.instance.pending.set(value);
              return;
            case 'touched':
              r.instance.touched.set(value);
              return;
            case 'dirty':
              r.instance.dirty.set(value);
              return;
          }
        },
      };
      return result;
    },
    { flags: ['disabled', 'readonly', 'required', 'invalid', 'pending', 'touched', 'dirty'] },
  );

  assertOverlayTriggerAriaContract(
    {
      mount: async () => {
        const r = renderHost(SelectHost);
        await flush(r.fixture);
        return {
          trigger: r.query<HTMLButtonElement>('[forSelectTrigger]')!,
          flush: () => flush(r.fixture),
          open: () => r.instance.open.set(true),
          surface: () => document.querySelector<HTMLElement>('[forSelectContent]')!,
        };
      },
    },
    { haspopup: 'listbox' },
  );

  describe('modal mode', () => {
    // The focus-trap / inert / scroll-lock / return-focus post-state lives in
    // select.e2e.ts (jsdom mis-models `inert`, `document.activeElement`, and
    // the focus-event order). The Vitest layer asserts the wiring branches:
    // which ARIA / dismiss / veto outputs fire on the modal-shell path.
    it('reflects data-modal on the listbox surface in modal mode, never aria-modal', async () => {
      const r = renderHost(SelectHost);
      r.instance.modal.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content.getAttribute('role')).toBe('listbox');
      expect(content.getAttribute('data-modal')).toBe('');
      expect(content.hasAttribute('aria-modal')).toBe(false);
    });

    it('omits data-modal in the default (non-modal) mode', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content.hasAttribute('data-modal')).toBe(false);
      expect(content.hasAttribute('aria-modal')).toBe(false);
    });

    for (const mountedModal of [false, true]) {
      it(`keeps data-modal at the mount-time mode when [modal] flips to ${!mountedModal} while open`, async () => {
        const r = renderHost(SelectHost);
        r.instance.modal.set(mountedModal);
        r.instance.open.set(true);
        await flush(r.fixture);

        r.instance.modal.set(!mountedModal);
        await flush(r.fixture);

        const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
        expect(content.hasAttribute('data-modal')).toBe(mountedModal);
      });
    }

    it('commits the focused option on Tab when [modal] flips to true over the mounted anchored listbox', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      r.instance.modal.set(true);
      await flush(r.fixture);

      const banana = getOption('banana');
      banana.focus();
      pressKey(banana, 'Tab');
      await flush(r.fixture);

      expect(r.instance.value()).toEqual(['banana']);
      expect(r.instance.open()).toBe(false);
    });

    it('leaves Tab to the focus trap when [modal] flips to false over the mounted modal listbox', async () => {
      const r = renderHost(SelectHost);
      r.instance.modal.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);
      r.instance.modal.set(false);
      await flush(r.fixture);

      const banana = getOption('banana');
      banana.focus();
      pressKey(banana, 'Tab');
      await flush(r.fixture);

      expect(r.instance.value()).toEqual([]);
      expect(r.instance.open()).toBe(true);
    });

    it('leaves the listbox inside the root in modal mode too', async () => {
      const r = renderHost(SelectHost);
      r.instance.modal.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content.parentElement).toBe(document.querySelector('[forSelect]'));
      expect(content.getAttribute('popover')).toBe('manual');
    });

    it('leaves touched on a modal-mode Escape and flips it on a modal-mode outside press', async () => {
      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div forSelect modal [(open)]="open" [(touched)]="touched">
            <button forSelectTrigger>x</button>
            @if (open()) {
              <div forSelectContent>
                <button data-test-id="a" forSelectOption value="a">A</button>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(true);
        readonly touched = signal(false);
      }

      const r = renderHost(Host);
      await flush(r.fixture);
      expect(r.instance.touched()).toBe(false);

      pressKey(document, 'Escape');
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);
      expect(r.instance.touched()).toBe(false);

      r.instance.open.set(true);
      await flush(r.fixture);
      const outside = document.createElement('button');
      document.body.appendChild(outside);
      try {
        const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
        Object.defineProperty(event, 'target', { value: outside, configurable: true });
        Object.defineProperty(event, 'composedPath', {
          value: () => [outside],
          configurable: true,
        });
        document.dispatchEvent(event);
        await flush(r.fixture);
        expect(r.instance.open()).toBe(false);
        expect(r.instance.touched()).toBe(true);
      } finally {
        outside.remove();
      }
    });

    it('routes through modal-shell, not the anchored positioner (no data-position)', async () => {
      const r = renderHost(SelectHost);
      r.instance.modal.set(true);
      r.instance.position.set('item-aligned');
      r.instance.open.set(true);
      await flush(r.fixture);

      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      // `position="item-aligned"` would tag the host `data-position` via the
      // item-aligned positioner; modal mode skips it entirely, proving the
      // anchored-positioning inputs are no-ops.
      expect(content.hasAttribute('data-position')).toBe(false);
    });

    it('fires (autoFocusOnOpen) on the modal mount and (autoFocusOnClose) on close', async () => {
      let opens = 0;
      let closes = 0;

      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div
            forSelect
            modal
            [(open)]="open"
            (autoFocusOnOpen)="onOpen()"
            (autoFocusOnClose)="onClose()"
          >
            <button forSelectTrigger>x</button>
            @if (open()) {
              <div forSelectContent>
                <button data-test-id="a" forSelectOption value="a">A</button>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(true);
        onOpen(): void {
          opens++;
        }
        onClose(): void {
          closes++;
        }
      }

      const r = renderHost(Host);
      await flush(r.fixture);
      expect(opens).toBe(1);
      expect(closes).toBe(0);

      r.instance.open.set(false);
      await flush(r.fixture);
      expect(closes).toBe(1);
    });
  });

  describe('mount / portal', () => {
    it('does not render content while closed', () => {
      renderHost(SelectHost);
      expect(document.querySelector('[forSelectContent]')).toBeNull();
    });

    it('leaves content inside the root once open', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content.parentElement).toBe(document.querySelector('[forSelect]'));
      expect(content.getAttribute('popover')).toBe('manual');
    });

    it('removes content when open flips false', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      expect(document.querySelector('[forSelectContent]')).not.toBeNull();

      r.instance.open.set(false);
      await flush(r.fixture);
      expect(document.querySelector('[forSelectContent]')).toBeNull();
    });
  });

  describe('ForSelectValue', () => {
    it('renders placeholder when no selection', async () => {
      const r = renderHost(SelectHost);
      r.instance.placeholder.set('Pick a fruit');
      await flush(r.fixture);

      const value = r.query<HTMLSpanElement>('[forSelectValue]')!;
      expect(value.textContent).toBe('Pick a fruit');
      expect(value.getAttribute('data-placeholder')).toBe('');
      expect(r.query('[forSelectTrigger]')!.hasAttribute('data-placeholder')).toBe(false);
    });

    it('renders the selected option label', async () => {
      const r = renderHost(SelectHost);
      r.instance.placeholder.set('Pick…');
      r.instance.open.set(true);
      r.instance.value.set(['banana']);
      await flush(r.fixture);

      const value = r.query<HTMLSpanElement>('[forSelectValue]')!;
      expect(value.textContent).toBe('Banana');
      expect(value.hasAttribute('data-placeholder')).toBe(false);
    });

    it('renders multi-mode labels joined by separator', async () => {
      const r = renderHost(SelectHost);
      r.instance.multiple.set(true);
      r.instance.open.set(true);
      r.instance.value.set(['apple', 'banana']);
      await flush(r.fixture);

      const value = r.query<HTMLSpanElement>('[forSelectValue]')!;
      expect(value.textContent).toBe('Apple, Banana');
    });
  });

  describe('hidden input (form submit)', () => {
    it('mirrors a single value into one hidden input', async () => {
      @Component({
        imports: BASE_IMPORTS,
        template: `
          <form #form>
            <div forSelect name="fruit" [(value)]="value">
              <button forSelectTrigger>x</button>
              @if (open()) {
                <div forSelectContent>
                  <button forSelectOption value="apple">Apple</button>
                </div>
              }
            </div>
          </form>
        `,
      })
      class Host {
        readonly value = signal<readonly string[]>(['apple']);
        readonly open = signal(false);
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      const inputs = Array.from(r.el.querySelectorAll<HTMLInputElement>('input[type=hidden]'));
      expect(inputs).toHaveLength(1);
      expect(inputs[0]!.name).toBe('fruit');
      expect(inputs[0]!.value).toBe('apple');
    });

    it('mirrors multiple values into multiple hidden inputs', async () => {
      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div forSelect multiple name="tags" [(value)]="value">
            <button forSelectTrigger>x</button>
            @if (open()) {
              <div forSelectContent>
                <button forSelectOption value="a">A</button>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly value = signal<readonly string[]>(['a', 'b', 'c']);
        readonly open = signal(false);
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      const inputs = Array.from(r.el.querySelectorAll<HTMLInputElement>('input[type=hidden]'));
      expect(inputs.map((i) => i.value)).toEqual(['a', 'b', 'c']);
      expect(inputs.every((i) => i.name === 'tags')).toBe(true);
    });
  });

  describe('groups & separators', () => {
    it('group exposes role + aria-labelledby pointing to the registered label', async () => {
      @Component({
        imports: [...BASE_IMPORTS, ForSelectGroup, ForSelectGroupLabel],
        template: `
          <div forSelect [(open)]="open">
            <button forSelectTrigger>x</button>
            @if (open()) {
              <div forSelectContent>
                <div forSelectGroup>
                  <div forSelectGroupLabel>Fruits</div>
                  <button forSelectOption value="a">A</button>
                </div>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(true);
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      const group = document.querySelector<HTMLElement>('[forSelectGroup]')!;
      const label = document.querySelector<HTMLElement>('[forSelectGroupLabel]')!;
      expect(group.getAttribute('role')).toBe('group');
      expect(group.getAttribute('aria-labelledby')).toBe(label.id);
    });

    it('separator inside the listbox is presentational and is skipped by navigation', async () => {
      @Component({
        imports: [...BASE_IMPORTS, ForSelectSeparator],
        template: `
          <div forSelect [(open)]="open">
            <button forSelectTrigger>x</button>
            @if (open()) {
              <div forSelectContent>
                <button data-test-id="x" forSelectOption value="x">X</button>
                <div forSelectSeparator></div>
                <button data-test-id="y" forSelectOption value="y">Y</button>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(true);
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      const sep = document.querySelector<HTMLElement>('[forSelectSeparator]')!;
      expect(sep.getAttribute('role')).toBe('none');
      expect(document.querySelector('[role="listbox"] [role="separator"]')).toBeNull();
      expect(sep.hasAttribute('aria-orientation')).toBe(false);
      expect(sep.getAttribute('data-orientation')).toBe('horizontal');

      const x = getOption('x');
      x.focus();
      pressKey(x, 'ArrowDown');
      await flush(r.fixture);
      expect(activeTestId()).toBe('y');
    });

    it('separator reflects orientation to data-orientation only and stays role=none', async () => {
      @Component({
        imports: [ForSelect, ForSelectTrigger, ForSelectContent, ForSelectSeparator],
        template: `
          <div forSelect [(open)]="open">
            <button forSelectTrigger>x</button>
            @if (open()) {
              <div forSelectContent>
                <div data-testid="sep" forSelectSeparator [orientation]="orientation()"></div>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(true);
        readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      const sep = document.querySelector<HTMLElement>('[data-testid="sep"]')!;
      expect(sep.getAttribute('role')).toBe('none');
      expect(sep.hasAttribute('aria-orientation')).toBe(false);
      expect(sep.getAttribute('data-orientation')).toBe('horizontal');

      r.instance.orientation.set('vertical');
      await flush(r.fixture);
      expect(sep.getAttribute('role')).toBe('none');
      expect(sep.hasAttribute('aria-orientation')).toBe(false);
      expect(sep.getAttribute('data-orientation')).toBe('vertical');
    });
  });

  describe('(valueChange) and (openChange) contract', () => {
    it('honors consumer writes via [(value)] / [(open)] without re-emitting', async () => {
      let valueEmits = 0;
      let openEmits = 0;

      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div
            forSelect
            [(open)]="open"
            [(value)]="value"
            (valueChange)="onValue($event)"
            (openChange)="onOpen($event)"
          >
            <button forSelectTrigger>x</button>
            @if (open()) {
              <div forSelectContent>
                <button data-test-id="apple" forSelectOption value="apple">Apple</button>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(false);
        readonly value = signal<readonly string[]>([]);
        onValue(_: readonly string[]): void {
          valueEmits++;
        }
        onOpen(_: boolean): void {
          openEmits++;
        }
      }

      const r = renderHost(Host);

      // Consumer writes: silent.
      r.instance.value.set(['apple']);
      r.instance.open.set(true);
      await flush(r.fixture);
      expect(valueEmits).toBe(0);
      expect(openEmits).toBe(0);

      // Internal transition: option click selects + closes.
      getOption('apple').click();
      await flush(r.fixture);

      // Open transitions from true → false once. The value is already the sole
      // `apple`, so single-mode `activate` skips the redundant `set` — no
      // duplicate `valueChange` fires for an idempotent re-select.
      expect(openEmits).toBe(1);
      expect(valueEmits).toBe(0);
    });

    it('emits valueChange once when single-mode activation changes the value', async () => {
      let valueEmits = 0;

      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div forSelect [(open)]="open" [(value)]="value" (valueChange)="onValue($event)">
            <button forSelectTrigger>x</button>
            @if (open()) {
              <div forSelectContent>
                <button data-test-id="apple" forSelectOption value="apple">Apple</button>
                <button data-test-id="banana" forSelectOption value="banana">Banana</button>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(true);
        readonly value = signal<readonly string[]>(['apple']);
        onValue(_: readonly string[]): void {
          valueEmits++;
        }
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      // A genuine change (apple → banana) emits exactly once — the guard only
      // suppresses idempotent re-selects, never real transitions.
      getOption('banana').click();
      await flush(r.fixture);
      expect(valueEmits).toBe(1);
    });
  });

  describe('reactive updates', () => {
    it('open and value writes reach aria-expanded and aria-selected', async () => {
      const r = renderHost(SelectHost);
      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;

      r.instance.open.set(true);
      await flush(r.fixture);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');

      r.instance.value.set(['cherry']);
      await flush(r.fixture);
      const cherry = getOption('cherry');
      expect(cherry.getAttribute('aria-selected')).toBe('true');

      r.instance.open.set(false);
      await flush(r.fixture);
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });

    it('modal mode reflects data-modal and dismisses on Escape', async () => {
      const r = renderHost(SelectHost);
      r.instance.modal.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content.getAttribute('data-modal')).toBe('');

      pressKey(document, 'Escape');
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);
    });
  });

  describe('object values', () => {
    interface City {
      id: number;
      name: string;
    }

    const PARIS: City = { id: 1, name: 'Paris' };
    const BERLIN: City = { id: 2, name: 'Berlin' };
    const TOKYO: City = { id: 3, name: 'Tokyo' };

    @Component({
      imports: [...BASE_IMPORTS, ForSelectValue],
      template: `
        <form #form>
          <div
            forSelect
            name="city"
            [(open)]="open"
            [(value)]="value"
            [multiple]="multiple()"
            [compareWith]="byId"
            [itemToFormValue]="toId"
          >
            <button forSelectTrigger>
              <span forSelectValue placeholder="Pick a city"></span>
            </button>
            @if (open()) {
              <div forSelectContent>
                <button data-test-id="paris" forSelectOption [value]="paris">Paris</button>
                <button data-test-id="berlin" forSelectOption [value]="berlin">Berlin</button>
                <button data-test-id="tokyo" forSelectOption [value]="tokyo">Tokyo</button>
              </div>
            }
          </div>
        </form>
      `,
    })
    class ObjectHost {
      readonly paris = PARIS;
      readonly berlin = BERLIN;
      readonly tokyo = TOKYO;
      readonly open = signal(false);
      readonly multiple = signal(false);
      readonly value = signal<readonly City[]>([]);
      readonly byId = (a: City, b: City) => a.id === b.id;
      readonly toId = (c: City) => String(c.id);
    }

    it('selects an object value on click and exposes it via the selected accessor', async () => {
      const r = renderHost(ObjectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('berlin').click();
      await flush(r.fixture);

      expect(r.instance.value()).toEqual([BERLIN]);
    });

    it('matches selection by custom equality even when the bound value is a different reference', async () => {
      const r = renderHost(ObjectHost);
      // A distinct object that is equal-by-id to BERLIN — the directive must
      // resolve `aria-selected` / `data-state` through `compareWith`,
      // not reference identity.
      r.instance.value.set([{ id: 2, name: 'Berlin' }]);
      r.instance.open.set(true);
      await flush(r.fixture);

      const berlin = getOption('berlin');
      const paris = getOption('paris');
      expect(berlin.getAttribute('aria-selected')).toBe('true');
      expect(berlin.getAttribute('data-state')).toBe('checked');
      expect(paris.getAttribute('aria-selected')).toBe('false');
      expect(paris.getAttribute('data-state')).toBe('unchecked');
    });

    it('renders the selected option label through forSelectValue', async () => {
      const r = renderHost(ObjectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('tokyo').click();
      await flush(r.fixture);

      const value = r.query<HTMLElement>('[forSelectValue]')!;
      expect(value.textContent).toBe('Tokyo');
    });

    it('renders the option label for a pre-set object value before the listbox is ever opened', async () => {
      // Cold cache: the listbox is never opened, so the open-gated pull that
      // warms the label cache never runs. With the options mounted,
      // `selectedLabels` must resolve the label from the live option registry
      // instead of falling back to the serialized id (`toId` → "2").
      //
      // The un-gated `[forSelectContent]` is deliberate and is the shape the
      // dev-mode mounted-while-closed warning reports (#1591) — the README
      // points consumers at `[itemToLabel]` instead. What this pins is the
      // registry fallback itself, which must keep working for the window in
      // which a surface is legitimately mounted and closed.
      @Component({
        imports: [...BASE_IMPORTS, ForSelectValue],
        template: `
          <div forSelect [(value)]="value" [compareWith]="byId" [itemToFormValue]="toId">
            <button forSelectTrigger>
              <span forSelectValue placeholder="Pick a city"></span>
            </button>
            <div forSelectContent>
              <button data-test-id="paris" forSelectOption [value]="paris">Paris</button>
              <button data-test-id="berlin" forSelectOption [value]="berlin">Berlin</button>
              <button data-test-id="tokyo" forSelectOption [value]="tokyo">Tokyo</button>
            </div>
          </div>
        `,
      })
      class ColdCacheHost {
        readonly paris = PARIS;
        readonly berlin = BERLIN;
        readonly tokyo = TOKYO;
        readonly value = signal<readonly City[]>([BERLIN]);
        readonly byId = (a: City, b: City) => a.id === b.id;
        readonly toId = (c: City) => String(c.id);
      }

      const r = renderHost(ColdCacheHost);
      await flush(r.fixture);

      // The listbox was never opened — the root still reflects the closed state.
      expect(r.query<HTMLElement>('[forSelect]')!.getAttribute('data-state')).toBe('closed');
      const value = r.query<HTMLElement>('[forSelectValue]')!;
      expect(value.textContent).toBe('Berlin');
    });

    @Component({
      imports: [...BASE_IMPORTS, ForSelectValue],
      template: `
        <div
          forSelect
          [(open)]="open"
          [(value)]="value"
          [compareWith]="byId"
          [itemToFormValue]="toId"
          [itemToLabel]="itemToLabel()"
          [multiple]="multiple()"
        >
          <button forSelectTrigger>
            <span forSelectValue placeholder="Pick a city"></span>
          </button>
          @if (open()) {
            <div forSelectContent>
              <button data-test-id="paris" forSelectOption [value]="paris">Paris</button>
              <button data-test-id="berlin" forSelectOption [value]="berlin">Berlin</button>
              <button data-test-id="tokyo" forSelectOption [value]="tokyo">Tokyo</button>
            </div>
          }
        </div>
      `,
    })
    class IfPatternHost {
      readonly paris = PARIS;
      readonly berlin = BERLIN;
      readonly tokyo = TOKYO;
      readonly open = signal(false);
      readonly value = signal<readonly City[]>([BERLIN]);
      readonly multiple = signal(false);
      readonly itemToLabel = signal<((c: City) => string) | undefined>(undefined);
      readonly byId = (a: City, b: City) => a.id === b.id;
      readonly toId = (c: City) => String(c.id);
    }

    it('renders a pre-set object value as the serialized id in the documented @if pattern without itemToLabel', async () => {
      // Documents the gap: with `@if (open())` the listbox is never mounted, so
      // the live registry is empty and the `afterEveryRender` cache never warms.
      // `selectedLabels` falls back to the serialized form value (`toId` → "2").
      const r = renderHost(IfPatternHost);
      await flush(r.fixture);

      expect(r.query<HTMLElement>('[forSelect]')!.getAttribute('data-state')).toBe('closed');
      expect(r.query<HTMLElement>('[forSelectContent]')).toBeNull();
      const value = r.query<HTMLElement>('[forSelectValue]')!;
      expect(value.textContent).toBe('2');
    });

    it('renders the label for a pre-set object value in the @if pattern when itemToLabel is supplied', async () => {
      const r = renderHost(IfPatternHost);
      r.instance.itemToLabel.set((c) => c.name);
      await flush(r.fixture);

      // The listbox is never opened — the content stays unmounted.
      expect(r.query<HTMLElement>('[forSelect]')!.getAttribute('data-state')).toBe('closed');
      expect(r.query<HTMLElement>('[forSelectContent]')).toBeNull();
      const value = r.query<HTMLElement>('[forSelectValue]')!;
      expect(value.textContent).toBe('Berlin');
    });

    it('keeps itemToLabel authoritative once the listbox opens (no flicker)', async () => {
      const r = renderHost(IfPatternHost);
      r.instance.itemToLabel.set((c) => `City: ${c.name}`);
      await flush(r.fixture);

      const value = r.query<HTMLElement>('[forSelectValue]')!;
      expect(value.textContent).toBe('City: Berlin');

      r.instance.open.set(true);
      await flush(r.fixture);
      // The option's rendered textContent is "Berlin", but `itemToLabel` wins.
      expect(value.textContent).toBe('City: Berlin');
    });

    it('joins itemToLabel results in multi mode', async () => {
      const r = renderHost(IfPatternHost);
      r.instance.multiple.set(true);
      r.instance.value.set([PARIS, TOKYO]);
      r.instance.itemToLabel.set((c) => c.name);
      await flush(r.fixture);

      const value = r.query<HTMLElement>('[forSelectValue]')!;
      expect(value.textContent).toBe('Paris, Tokyo');
    });

    it('toggles object values in/out by id in multi mode', async () => {
      const r = renderHost(ObjectHost);
      r.instance.multiple.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('paris').click();
      getOption('tokyo').click();
      await flush(r.fixture);
      expect(r.instance.value()).toEqual([PARIS, TOKYO]);

      getOption('paris').click();
      await flush(r.fixture);
      expect(r.instance.value()).toEqual([TOKYO]);
    });

    it('serializes object values into the hidden input via itemToFormValue', async () => {
      const r = renderHost(ObjectHost);
      r.instance.value.set([BERLIN]);
      await flush(r.fixture);

      const inputs = Array.from(r.el.querySelectorAll<HTMLInputElement>('input[type=hidden]'));
      expect(inputs).toHaveLength(1);
      expect(inputs[0]!.name).toBe('city');
      expect(inputs[0]!.value).toBe('2');
    });

    it('keeps object selection reactive', async () => {
      const r = renderHost(ObjectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      r.instance.value.set([PARIS]);
      await flush(r.fixture);
      expect(getOption('paris').getAttribute('aria-selected')).toBe('true');

      r.instance.value.set([TOKYO]);
      await flush(r.fixture);
      expect(getOption('paris').getAttribute('aria-selected')).toBe('false');
      expect(getOption('tokyo').getAttribute('aria-selected')).toBe('true');
    });
  });

  describe('multi-select label resolution precedence', () => {
    interface City {
      id: number;
      name: string;
    }

    const PARIS: City = { id: 1, name: 'Paris' };
    const BERLIN: City = { id: 2, name: 'Berlin' };
    const TOKYO: City = { id: 3, name: 'Tokyo' };
    const GHOST: City = { id: 99, name: 'Ghost' };

    @Component({
      imports: [...BASE_IMPORTS, ForSelectValue],
      template: `
        <div
          forSelect
          multiple
          [(open)]="open"
          [(value)]="value"
          [compareWith]="byId"
          [itemToFormValue]="toId"
        >
          <button forSelectTrigger>
            <span forSelectValue placeholder="Pick cities"></span>
          </button>
          @if (open()) {
            <div forSelectContent>
              <button data-test-id="paris" forSelectOption [value]="paris">Paris</button>
              <button data-test-id="berlin" forSelectOption [value]="berlin">Berlin</button>
              <button data-test-id="tokyo" forSelectOption [value]="tokyo">Tokyo</button>
            </div>
          }
        </div>
      `,
    })
    class MultiHost {
      readonly paris = PARIS;
      readonly berlin = BERLIN;
      readonly tokyo = TOKYO;
      readonly open = signal(false);
      readonly value = signal<readonly City[]>([]);
      readonly byId = (a: City, b: City) => a.id === b.id;
      readonly toId = (c: City) => String(c.id);
    }

    it('renders labels in selection order from the live registry', async () => {
      const r = renderHost(MultiHost);
      r.instance.value.set([TOKYO, PARIS]);
      r.instance.open.set(true);
      await flush(r.fixture);

      const value = r.query<HTMLElement>('[forSelectValue]')!;
      expect(value.textContent).toBe('Tokyo, Paris');
    });

    it('falls back to the serialized form value for a value absent from the registry', async () => {
      const r = renderHost(MultiHost);
      r.instance.value.set([BERLIN, GHOST]);
      r.instance.open.set(true);
      await flush(r.fixture);

      const value = r.query<HTMLElement>('[forSelectValue]')!;
      expect(value.textContent).toBe('Berlin, 99');
    });

    it('resolves from the cached snapshot once the listbox closes, mixing live, cached, and fallback', async () => {
      const r = renderHost(MultiHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      r.instance.value.set([PARIS, TOKYO, GHOST]);
      await flush(r.fixture);
      const value = r.query<HTMLElement>('[forSelectValue]')!;
      expect(value.textContent).toBe('Paris, Tokyo, 99');

      r.instance.open.set(false);
      await flush(r.fixture);
      expect(r.query<HTMLElement>('[forSelectContent]')).toBeNull();
      expect(value.textContent).toBe('Paris, Tokyo, 99');
    });
  });

  describe('reactive option label snapshot', () => {
    it('warms the closed-typeahead snapshot from the open cycle without a [forSelectValue]', async () => {
      // No `[forSelectValue]` is present, so nothing pulls `selectedLabels`
      // during the open cycle — the snapshot is warmed solely by the open-gated
      // prime effect. Closed-state typeahead then resolves against it.
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      r.instance.open.set(false);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      pressKey(trigger, 'c');
      await flush(r.fixture);

      expect(r.instance.value()).toEqual(['cherry']);
      expect(r.instance.open()).toBe(false);
    });

    it('keeps resolving a selected label from the snapshot after the listbox closes', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      // Select while open (live registry), then close so the live options
      // unmount. The persisted snapshot must still resolve the label.
      getOption('banana').click();
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);
      expect(r.query<HTMLElement>('[forSelectContent]')).toBeNull();

      const value = r.query<HTMLSpanElement>('[forSelectValue]')!;
      expect(value.textContent).toBe('Banana');
    });

    it('purges an option removed while open so closed typeahead cannot select it', async () => {
      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div forSelect [(open)]="open" [(value)]="value">
            <button forSelectTrigger>x</button>
            @if (open()) {
              <div forSelectContent>
                @for (opt of options(); track opt) {
                  <button [attr.data-test-id]="opt" forSelectOption [value]="opt">{{ opt }}</button>
                }
              </div>
            }
          </div>
        `,
      })
      class DynamicHost {
        readonly open = signal(false);
        readonly value = signal<readonly string[]>([]);
        readonly options = signal<readonly string[]>(['apple', 'banana', 'cherry']);
      }

      const r = renderHost(DynamicHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      r.instance.options.set(['apple', 'banana']);
      await flush(r.fixture);

      r.instance.open.set(false);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      pressKey(trigger, 'c');
      await flush(r.fixture);

      expect(r.instance.value()).toEqual([]);
    });

    it('still selects an option that survived the removal', async () => {
      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div forSelect [(open)]="open" [(value)]="value">
            <button forSelectTrigger>x</button>
            @if (open()) {
              <div forSelectContent>
                @for (opt of options(); track opt) {
                  <button [attr.data-test-id]="opt" forSelectOption [value]="opt">{{ opt }}</button>
                }
              </div>
            }
          </div>
        `,
      })
      class DynamicHost {
        readonly open = signal(false);
        readonly value = signal<readonly string[]>([]);
        readonly options = signal<readonly string[]>(['apple', 'banana', 'cherry']);
      }

      const r = renderHost(DynamicHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      r.instance.options.set(['apple', 'banana']);
      await flush(r.fixture);

      r.instance.open.set(false);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      pressKey(trigger, 'b');
      await flush(r.fixture);

      expect(r.instance.value()).toEqual(['banana']);
    });

    it('closed typeahead can still select an option removed while the listbox was closed (documented limitation)', async () => {
      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div forSelect [(open)]="open" [(value)]="value">
            <button forSelectTrigger>x</button>
            @if (open()) {
              <div forSelectContent>
                @for (opt of options(); track opt) {
                  <button [attr.data-test-id]="opt" forSelectOption [value]="opt">{{ opt }}</button>
                }
              </div>
            }
          </div>
        `,
      })
      class DynamicHost {
        readonly open = signal(false);
        readonly value = signal<readonly string[]>([]);
        readonly options = signal<readonly string[]>(['apple', 'banana', 'cherry']);
      }

      const r = renderHost(DynamicHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      r.instance.open.set(false);
      await flush(r.fixture);

      r.instance.options.set(['apple', 'banana']);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      pressKey(trigger, 'c');
      await flush(r.fixture);

      expect(r.instance.value()).toEqual(['cherry']);
    });
  });

  describe('position input', () => {
    @Component({
      imports: HOST_IMPORTS,
      template: `
        <div forSelect [(open)]="open" [(value)]="value" [position]="position()">
          <button forSelectTrigger>
            <span forSelectValue placeholder="Pick"></span>
          </button>
          @if (open()) {
            <div forSelectContent>
              <button data-test-id="apple" forSelectOption value="apple">Apple</button>
              <button data-test-id="banana" forSelectOption value="banana">Banana</button>
            </div>
          }
        </div>
      `,
    })
    class PositionHost {
      readonly open = signal(false);
      readonly value = signal<readonly string[]>([]);
      readonly position = signal<'popper' | 'item-aligned'>('popper');
    }

    it('defaults to popper mode and does not set data-position on the content', async () => {
      const r = renderHost(PositionHost);
      r.instance.open.set(true);
      await flushPositioning(r.fixture);

      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content.dataset['position']).toBeUndefined();
    });

    it('reflects data-position="item-aligned" on the content when opted in', async () => {
      const r = renderHost(PositionHost);
      r.instance.position.set('item-aligned');
      r.instance.open.set(true);
      await flushPositioning(r.fixture);

      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content.dataset['position']).toBe('item-aligned');
      // Item-aligned exposes the shared `--for-floating-available-height` for the
      // consumer's `max-height: var(...)` recipe — same concept as popper,
      // computed viewport-wide instead of anchor-relative.
      expect(content.style.getPropertyValue('--for-floating-available-height')).not.toBe('');
      // Item-aligned does NOT emit popper's data-side / data-align — those
      // are only produced by `injectFloating`.
      expect(content.dataset['side']).toBeUndefined();
      expect(content.dataset['align']).toBeUndefined();
    });

    it('does not carry data-position into a popper open after an item-aligned one', async () => {
      const r = renderHost(PositionHost);
      r.instance.position.set('item-aligned');
      r.instance.open.set(true);
      await flushPositioning(r.fixture);
      expect(document.querySelector<HTMLElement>('[forSelectContent]')!.dataset['position']).toBe(
        'item-aligned',
      );

      r.instance.open.set(false);
      await flushPositioning(r.fixture);
      r.instance.position.set('popper');
      r.instance.open.set(true);
      await flushPositioning(r.fixture);

      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content.dataset['position']).toBeUndefined();
      expect(content.dataset['side']).toBe('bottom');
    });
  });

  describe('selected (single-select accessor)', () => {
    @Component({
      imports: HOST_IMPORTS,
      template: `
        <div forSelect #sel="forSelect" [(open)]="open" [(value)]="value" [multiple]="multiple()">
          <button forSelectTrigger>
            <span forSelectValue placeholder="Pick"></span>
          </button>
          @if (open()) {
            <div forSelectContent>
              <button data-test-id="apple" forSelectOption value="apple">Apple</button>
              <button data-test-id="banana" forSelectOption value="banana">Banana</button>
            </div>
          }
        </div>
        <output data-testid="selected">{{ sel.selected() ?? 'none' }}</output>
      `,
    })
    class SelectedHost {
      readonly open = signal(false);
      readonly value = signal<readonly string[]>([]);
      readonly multiple = signal(false);
    }

    const selectedText = (root: HTMLElement) =>
      root.querySelector<HTMLElement>('[data-testid="selected"]')!.textContent;

    it('is null when nothing is selected', async () => {
      const r = renderHost(SelectedHost);
      await flush(r.fixture);
      expect(selectedText(r.el)).toBe('none');
    });

    it('exposes the sole selected value in single mode', async () => {
      const r = renderHost(SelectedHost);
      r.instance.value.set(['banana']);
      await flush(r.fixture);
      expect(selectedText(r.el)).toBe('banana');
    });

    it('tracks single-mode option activation (replace + close)', async () => {
      const r = renderHost(SelectedHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('apple').click();
      await flush(r.fixture);
      expect(selectedText(r.el)).toBe('apple');
    });

    it('is null when more than one value is selected (multi mode)', async () => {
      const r = renderHost(SelectedHost);
      r.instance.multiple.set(true);
      r.instance.value.set(['apple', 'banana']);
      await flush(r.fixture);
      expect(selectedText(r.el)).toBe('none');
    });
  });

  describe('orphan errors', () => {
    it('throws from ForSelectTrigger on first change detection', () => {
      @Component({
        imports: [ForSelectTrigger],
        template: `<button forSelectTrigger></button>`,
      })
      class Orphan {}

      TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
      const fixture = TestBed.createComponent(Orphan);
      let error: unknown;
      try {
        fixture.detectChanges();
      } catch (e) {
        error = e;
      }
      expect(error).toBeInstanceOf(Error);
      const message = (error as Error).message;
      expect(message).toMatch(
        /\[forty-cdk\/kit-select\] FORCDK-KIT-SELECT-002: \[forSelectTrigger\] could not resolve/,
      );
      expect(message).toMatch(/declaration site/);
      expect(message).toMatch(/\[forSelectTrigger\]="root"/);
      expect(message).toMatch(/#root="forSelect"/);
    });

    it('throws when ForSelectGroupLabel is used outside [forSelectGroup]', () => {
      @Component({
        imports: [ForSelectGroupLabel],
        template: `<div forSelectGroupLabel></div>`,
      })
      class Orphan {}

      TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
      expect(() => TestBed.createComponent(Orphan)).toThrow(
        /\[forty-cdk\/kit-select\] FORCDK-KIT-SELECT-003: ForSelectGroupLabel must be used inside a \[forSelectGroup\] element\./,
      );
    });

    it('throws when [forSelectAnchor] is used outside [forSelect]', () => {
      @Component({
        imports: [ForSelectAnchor],
        template: `<div forSelectAnchor></div>`,
      })
      class Orphan {}

      TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
      expect(() => TestBed.createComponent(Orphan)).toThrow(
        /\[forty-cdk\/kit-select\] FORCDK-KIT-SELECT-001: ForSelectAnchor must be used inside a \[forSelect\] element\./,
      );
    });
  });

  describe('anchor (separate positioning element)', () => {
    @Component({
      imports: [ForSelect, ForSelectAnchor, ForSelectTrigger, ForSelectContent, ForSelectOption],
      template: `
        <div forSelect [(open)]="open" [(value)]="value">
          @if (showAnchor()) {
            <div data-testid="anchor" forSelectAnchor>
              <button forSelectTrigger>Open</button>
            </div>
          } @else {
            <button forSelectTrigger>Open</button>
          }
          @if (open()) {
            <div forSelectContent>
              <button data-test-id="apple" forSelectOption value="apple">Apple</button>
              <button data-test-id="banana" forSelectOption value="banana">Banana</button>
            </div>
          }
        </div>
      `,
    })
    class AnchorHost {
      readonly open = signal(false);
      readonly value = signal<readonly string[]>([]);
      readonly showAnchor = signal(true);
    }

    it('mounts the listbox with [forSelectAnchor] registered alongside the trigger', async () => {
      // The DOM-observable contract for "anchor is wired": the anchor box and
      // the trigger coexist and the listbox opens and paints. Which element
      // drives floating-ui positioning is a geometry concern asserted in the
      // Playwright suite (jsdom returns zeros for getBoundingClientRect).
      const r = renderHost(AnchorHost);
      r.instance.open.set(true);
      await flushPositioning(r.fixture);

      expect(r.query<HTMLElement>('[data-testid="anchor"]')).not.toBeNull();
      expect(r.query<HTMLButtonElement>('[forSelectTrigger]')).not.toBeNull();
      expect(document.querySelector<HTMLElement>('[forSelectContent]')).not.toBeNull();
    });

    it('lets the trigger keep driving aria-controls and the toggle even with an anchor', async () => {
      const r = renderHost(AnchorHost);
      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;

      expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');

      trigger.click();
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(trigger.getAttribute('aria-controls')).toBe(content.id);
    });

    it('keeps the trigger exempt from outside dismissal even when an anchor wraps it', async () => {
      const r = renderHost(AnchorHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'target', { value: trigger, configurable: true });
      Object.defineProperty(event, 'composedPath', { value: () => [trigger], configurable: true });
      document.dispatchEvent(event);
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
    });

    it('restores the trigger fallback after the anchor is torn down inside @if', async () => {
      // The anchor lives inside `@if`; tearing it down must not throw and the
      // select must keep opening / dismissing from the trigger.
      const r = renderHost(AnchorHost);
      r.instance.open.set(true);
      await flushPositioning(r.fixture);
      expect(r.query<HTMLElement>('[data-testid="anchor"]')).not.toBeNull();

      r.instance.open.set(false);
      r.instance.showAnchor.set(false);
      await flush(r.fixture);
      expect(r.query<HTMLElement>('[data-testid="anchor"]')).toBeNull();

      // Re-opening still works with the trigger as the (restored) fallback.
      const trigger = r.query<HTMLButtonElement>('[forSelectTrigger]')!;
      trigger.click();
      await flushPositioning(r.fixture);
      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content).not.toBeNull();
      expect(trigger.getAttribute('aria-controls')).toBe(content.id);
    });

    it('reacts to anchor registration', async () => {
      // `renderHost` runs under `provideZonelessChangeDetection()`. Toggling the
      // anchor on and off stays reactive (no throw, listbox keeps painting).
      const r = renderHost(AnchorHost);
      r.instance.showAnchor.set(false);
      await flush(r.fixture);
      r.instance.open.set(true);
      await flushPositioning(r.fixture);
      expect(document.querySelector<HTMLElement>('[forSelectContent]')).not.toBeNull();

      r.instance.open.set(false);
      r.instance.showAnchor.set(true);
      await flush(r.fixture);
      r.instance.open.set(true);
      await flushPositioning(r.fixture);
      expect(r.query<HTMLElement>('[data-testid="anchor"]')).not.toBeNull();
      expect(document.querySelector<HTMLElement>('[forSelectContent]')).not.toBeNull();
    });

    it('warns once when two [forSelectAnchor] are registered inside the same [forSelect]', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      @Component({
        imports: [ForSelect, ForSelectAnchor, ForSelectTrigger],
        template: `
          <div forSelect>
            <div forSelectAnchor></div>
            <div forSelectAnchor></div>
            <button forSelectTrigger>Open</button>
          </div>
        `,
      })
      class TwoAnchorsHost {}

      renderHost(TwoAnchorsHost);

      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0]![0]).toMatch(
        /\[forty-cdk\/kit-select\] FORCDK-CORE-005: A \[forSelect\] coordinates a single \[forSelectAnchor\], but 2 are registered/,
      );
    });

    it('does not warn when a structural swap mounts the replacement [forSelectAnchor] first', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      @Component({
        imports: [ForSelect, ForSelectAnchor, ForSelectTrigger],
        template: `
          <div forSelect>
            @if (mode() === 'a') {
              <div forSelectAnchor data-test-id="a"></div>
            }
            @if (mode() === 'b') {
              <div forSelectAnchor data-test-id="b"></div>
            }
            <button forSelectTrigger>Open</button>
          </div>
        `,
      })
      class AnchorSwapHost {
        readonly mode = signal<'a' | 'b'>('b');
      }

      const swap = renderHost(AnchorSwapHost);
      swap.instance.mode.set('a');
      await swap.flush();

      expect(swap.query('[data-test-id="a"]')).not.toBeNull();
      expect(warn).not.toHaveBeenCalled();
    });
  });

  describe('[forField] integration', () => {
    @Component({
      imports: [
        ...BASE_IMPORTS,
        ForSelectValue,
        ForField,
        ForLabel,
        ForFieldDescription,
        ForFieldError,
      ],
      template: `
        <div forField>
          <label forLabel data-test-id="label">Fruit</label>
          <div forSelect [(open)]="open" [(value)]="value" [invalid]="invalid()">
            <button forSelectTrigger data-test-id="trigger">
              <span forSelectValue placeholder="Pick"></span>
            </button>
            @if (open()) {
              <div forSelectContent>
                <button data-test-id="apple" forSelectOption value="apple">Apple</button>
              </div>
            }
          </div>
          <p forFieldDescription data-test-id="desc">Choose one.</p>
          <p forFieldError data-test-id="error">Required.</p>
        </div>
      `,
    })
    class FieldHost {
      readonly open = signal(false);
      readonly value = signal<readonly string[]>([]);
      readonly invalid = signal(false);
    }

    // Non-`<label>` label element: `[forLabel]` skips the native `for`
    // association and forwards the click to the trigger via `clickControl()`.
    @Component({
      imports: [ForSelect, ForSelectTrigger, ForSelectValue, ForField, ForLabel],
      template: `
        <div forField>
          <span forLabel data-test-id="label">Fruit</span>
          <div forSelect>
            <button forSelectTrigger data-test-id="trigger">
              <span forSelectValue placeholder="Pick"></span>
            </button>
          </div>
        </div>
      `,
    })
    class SpanLabelHost {}

    const wrapper = (el: HTMLElement) => el.querySelector<HTMLElement>('[forSelect]')!;
    const trigger = (el: HTMLElement) =>
      el.querySelector<HTMLButtonElement>('[data-test-id="trigger"]')!;
    const label = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-test-id="label"]')!;

    it('lands aria-labelledby/aria-describedby on the trigger, not the wrapper', () => {
      const { el } = renderHost(FieldHost);
      const t = trigger(el);
      const w = wrapper(el);

      expect(t.getAttribute('aria-labelledby')).toBe(label(el).id);
      expect(t.getAttribute('aria-describedby')).toBe(
        el.querySelector('[data-test-id="desc"]')!.id,
      );
      expect(w.hasAttribute('aria-labelledby')).toBe(false);
      expect(w.hasAttribute('aria-describedby')).toBe(false);
    });

    it('points the label `for` at the trigger id', () => {
      const { el } = renderHost(FieldHost);
      expect(label(el).getAttribute('for')).toBe(trigger(el).id);
    });

    it('focuses the trigger when the label is clicked', () => {
      const { el } = renderHost(SpanLabelHost);
      const t = trigger(el);

      label(el).click();
      expect(document.activeElement).toBe(t);
    });

    describe('pressing the label inside a focusable container (issue #2010)', () => {
      const FILTER_IMPORTS = [...BASE_IMPORTS, ForField, ForLabel];

      @Component({
        host: { 'data-fixture': 'span-label-filter-host' },
        imports: FILTER_IMPORTS,
        template: `
          <div role="dialog" tabindex="-1" aria-label="Filter">
            <div forField>
              <span forLabel data-test-id="label">Operator</span>
              <div forSelect [open]="open()" (openChange)="onOpenChange($event)">
                <button forSelectTrigger data-test-id="trigger">Is</button>
                @if (open()) {
                  <div forSelectContent>
                    <button forSelectOption value="is">Is</button>
                    <button forSelectOption value="unanswered">Unanswered</button>
                  </div>
                }
              </div>
            </div>
          </div>
        `,
      })
      class SpanLabelFilterHost {
        readonly open = signal(false);
        readonly openChanges: boolean[] = [];
        onOpenChange(open: boolean): void {
          this.openChanges.push(open);
          this.open.set(open);
        }
      }

      @Component({
        host: { 'data-fixture': 'native-label-filter-host' },
        imports: FILTER_IMPORTS,
        template: `
          <div role="dialog" tabindex="-1" aria-label="Filter">
            <div forField>
              <label forLabel data-test-id="label">Operator</label>
              <div forSelect [open]="open()" (openChange)="onOpenChange($event)">
                <button forSelectTrigger data-test-id="trigger">Is</button>
                @if (open()) {
                  <div forSelectContent>
                    <button forSelectOption value="is">Is</button>
                    <button forSelectOption value="unanswered">Unanswered</button>
                  </div>
                }
              </div>
            </div>
          </div>
        `,
      })
      class NativeLabelFilterHost {
        readonly open = signal(false);
        readonly openChanges: boolean[] = [];
        onOpenChange(open: boolean): void {
          this.openChanges.push(open);
          this.open.set(open);
        }
      }

      const content = () => document.querySelector('[forSelectContent]');

      for (const [shape, host] of [
        ['a non-<label> [forLabel]', SpanLabelFilterHost],
        ['a native <label forLabel>', NativeLabelFilterHost],
      ] as const) {
        it(`toggles once per press of ${shape}, open or closed`, async () => {
          const r = renderHost(host);
          await flush(r.fixture);
          const press = async () => {
            pressWithMouse(label(r.el));
            await flush(r.fixture);
          };

          await press();
          expect(r.instance.openChanges).toEqual([true]);
          expect(content()).not.toBeNull();

          await press();
          expect(r.instance.openChanges).toEqual([true, false]);
          expect(content()).toBeNull();
          expect(document.activeElement).toBe(trigger(r.el));

          await press();
          expect(r.instance.openChanges).toEqual([true, false, true]);
          expect(content()).not.toBeNull();
        });
      }
    });

    it('targets aria-errormessage at the error on the trigger while invalid', async () => {
      const r = renderHost(FieldHost);
      const t = trigger(r.el);
      const error = r.el.querySelector<HTMLElement>('[data-test-id="error"]')!;

      expect(t.hasAttribute('aria-errormessage')).toBe(false);
      r.instance.invalid.set(true);
      await flush(r.fixture);

      expect(t.getAttribute('aria-errormessage')).toBe(error.id);
      expect(t.getAttribute('aria-describedby')).toContain(error.id);
    });
  });

  describe('explicit root reference (stamped templates)', () => {
    @Component({
      imports: [ForSelect, ForSelectTrigger, ForSelectContent, ForSelectOption, NgTemplateOutlet],
      template: `
        <ng-template #trig let-root="root">
          <button type="button" [forSelectTrigger]="root">Open</button>
        </ng-template>

        <div forSelect [(open)]="open" #root="forSelect">
          <ng-container [ngTemplateOutlet]="trig" [ngTemplateOutletContext]="{ root }" />
          @if (open()) {
            <div forSelectContent>
              <button forSelectOption value="apple">Apple</button>
            </div>
          }
        </div>
      `,
    })
    class StampedHost {
      readonly open = signal(false);
    }

    it('opens on click when the root is passed explicitly', async () => {
      const r = renderHost(StampedHost);
      const trigger = r.query<HTMLButtonElement>('button')!;

      trigger.click();
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(trigger.getAttribute('data-state')).toBe('open');
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      expect(document.querySelector('[forSelectContent]')).not.toBeNull();
    });

    it('open state stays reactive through the explicit reference', async () => {
      const r = renderHost(StampedHost);
      const trigger = r.query<HTMLButtonElement>('button')!;

      r.instance.open.set(true);
      await flush(r.fixture);
      expect(trigger.getAttribute('data-state')).toBe('open');
      expect(trigger.getAttribute('aria-controls')).not.toBeNull();

      r.instance.open.set(false);
      await flush(r.fixture);
      expect(trigger.getAttribute('data-state')).toBe('closed');
      expect(trigger.hasAttribute('aria-controls')).toBe(false);
    });

    @Component({
      imports: [ForSelect, ForSelectTrigger, ForSelectContent, ForSelectOption, NgTemplateOutlet],
      template: `
        <ng-template #trig let-root="root">
          <button type="button" [forSelectTrigger]="root">Open</button>
        </ng-template>

        <div forSelect [(open)]="openA" #a="forSelect">
          @if (openA()) {
            <div forSelectContent data-testid="content-a">
              <button forSelectOption value="apple">Apple</button>
            </div>
          }
        </div>
        <div forSelect [(open)]="openB" #b="forSelect">
          @if (openB()) {
            <div forSelectContent data-testid="content-b">
              <button forSelectOption value="pear">Pear</button>
            </div>
          }
        </div>

        <ng-container
          [ngTemplateOutlet]="trig"
          [ngTemplateOutletContext]="{ root: useB() ? b : a }"
        />
      `,
    })
    class RetargetedHost {
      readonly openA = signal(false);
      readonly openB = signal(false);
      readonly useB = signal(false);
    }

    it('follows an explicit root swapped at runtime', async () => {
      const r = renderHost(RetargetedHost);
      const trigger = r.query<HTMLButtonElement>('button')!;
      const idUnderA = trigger.id;

      r.instance.useB.set(true);
      await flush(r.fixture);
      trigger.click();
      await flush(r.fixture);

      expect(r.query('[role="combobox"]')).toBe(trigger);
      expect(r.instance.openA()).toBe(false);
      expect(r.instance.openB()).toBe(true);
      expect(trigger.id).toBe(idUnderA);
      expect(trigger.getAttribute('aria-controls')).toBe(
        document.querySelector('[data-testid="content-b"]')!.id,
      );
    });
  });

  describe('several triggers on one root', () => {
    @Component({
      imports: BASE_IMPORTS,
      template: `
        <div forSelect [(open)]="open">
          <button forSelectTrigger data-testid="first">First</button>
          @if (second()) {
            <button forSelectTrigger data-testid="second">Second</button>
          }
          @if (open()) {
            <div forSelectContent>
              <button forSelectOption value="apple">Apple</button>
            </div>
          }
        </div>
      `,
    })
    class StackedTriggersHost {
      readonly open = signal(false);
      readonly second = signal(true);
    }

    it('returns focus to the remaining trigger after the newer one unmounts', async () => {
      const r = renderHost(StackedTriggersHost);
      r.query<HTMLButtonElement>('[data-testid="second"]')!.click();
      await flush(r.fixture);
      expect(r.instance.open()).toBe(true);

      r.instance.second.set(false);
      await flush(r.fixture);
      pressKey(document, 'Escape');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(document.activeElement).toBe(r.query('[data-testid="first"]'));
    });

    it('closes from the older trigger that opened it', async () => {
      const r = renderHost(StackedTriggersHost);
      const first = r.query<HTMLButtonElement>('[data-testid="first"]')!;
      pressWithMouse(first);
      await flush(r.fixture);
      expect(r.instance.open()).toBe(true);

      pressWithMouse(first);
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
    });

    it('labels the listbox by, and returns focus to, the trigger that opened it', async () => {
      const r = renderHost(StackedTriggersHost);
      const first = r.query<HTMLButtonElement>('[data-testid="first"]')!;
      pressWithMouse(first);
      await flush(r.fixture);
      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content.getAttribute('aria-labelledby')).toBe(first.id);

      pressKey(document, 'Escape');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(document.activeElement).toBe(first);
    });

    it('gives each trigger its own generated id', () => {
      const r = renderHost(StackedTriggersHost);
      const first = r.query<HTMLButtonElement>('[data-testid="first"]')!;
      const second = r.query<HTMLButtonElement>('[data-testid="second"]')!;

      expect(first.id).not.toBe('');
      expect(first.id).not.toBe(second.id);
    });
  });

  describe('scroll-to-selected on open (#1145)', () => {
    it('reveals the selected option once the positioner resolves (popper)', () =>
      withScrollIntoViewStub(async (stub) => {
        const r = renderHost(SelectHost);
        r.instance.value.set(['date']);
        r.instance.open.set(true);
        await flushPositioning(r.fixture);

        expect(stub.mock.contexts).toContain(getOption('date'));
      }));

    it('does not scroll when nothing is selected (initial focus lands on the first option)', () =>
      withScrollIntoViewStub(async (stub) => {
        const r = renderHost(SelectHost);
        r.instance.open.set(true);
        await flushPositioning(r.fixture);

        expect(stub).not.toHaveBeenCalled();
      }));

    for (const [key, position] of [
      ['End', 'popper'],
      ['ArrowUp', 'popper'],
      ['End', 'item-aligned'],
    ] as const) {
      it(`reveals the last option ${key} focused once the positioner resolves (${position})`, () =>
        withScrollIntoViewStub(async (stub) => {
          const r = renderHost(SelectHost);
          r.instance.position.set(position);
          await flush(r.fixture);
          pressKey(r.query<HTMLButtonElement>('[forSelectTrigger]')!, key);
          await flushPositioning(r.fixture);

          expect(activeTestId()).toBe('date');
          expect(stub.mock.contexts).toEqual([getOption('date')]);
        }));
    }

    it('reveals the option focus landed on, not a disabled selection it could not focus', () =>
      withScrollIntoViewStub(async (stub) => {
        const r = renderHost(SelectHost);
        r.instance.cherryDisabled.set(true);
        r.instance.value.set(['cherry']);
        r.instance.open.set(true);
        await flushPositioning(r.fixture);

        expect(activeTestId()).toBe('apple');
        expect(stub).not.toHaveBeenCalled();
      }));

    @Component({
      imports: BASE_IMPORTS,
      template: `
        <div forSelect [(open)]="open" [(value)]="value" [compareWith]="byId">
          <button forSelectTrigger>City</button>
          @if (open()) {
            <div forSelectContent>
              @for (city of cities; track city.id) {
                <button forSelectOption [value]="city" [attr.data-test-id]="city.name">
                  {{ city.name }}
                </button>
              }
            </div>
          }
        </div>
      `,
    })
    class CompareWithOnlyHost {
      readonly cities = [
        { id: 1, name: 'Paris' },
        { id: 2, name: 'Berlin' },
        { id: 3, name: 'Tokyo' },
      ];
      readonly open = signal(false);
      readonly value = signal<readonly { id: number; name: string; country?: string }[]>([]);
      readonly byId = (a: { id: number }, b: { id: number }): boolean => a.id === b.id;
    }

    it('reveals the option compareWith matches when the value serializes differently', () =>
      withScrollIntoViewStub(async (stub) => {
        const r = renderHost(CompareWithOnlyHost);
        r.instance.value.set([{ id: 2, name: 'Berlin', country: 'DE' }]);
        r.instance.open.set(true);
        await flushPositioning(r.fixture);

        expect(getOption('Berlin').getAttribute('aria-selected')).toBe('true');
        expect(stub.mock.contexts).toContain(getOption('Berlin'));
      }));
  });

  describe('pointer highlight (issue #1784)', () => {
    @Component({
      imports: BASE_IMPORTS,
      template: `
        <div forSelect [(open)]="open" [(value)]="value">
          <button forSelectTrigger>T</button>
          @if (open()) {
            <div forSelectContent>
              @for (option of options(); track option.value) {
                <button
                  forSelectOption
                  [value]="option.value"
                  [disabled]="option.disabled"
                  [attr.data-test-id]="option.value"
                >
                  {{ option.label }}
                </button>
              }
            </div>
          }
        </div>
      `,
    })
    class MutableSelectHost {
      readonly open = signal(true);
      readonly value = signal<readonly string[]>([]);
      readonly options = signal([
        { value: 'apple', label: 'Apple', disabled: false },
        { value: 'banana', label: 'Banana', disabled: false },
        { value: 'cherry', label: 'Cherry', disabled: false },
      ]);
    }

    @Component({
      imports: BASE_IMPORTS,
      template: `
        <div forSelect [(open)]="open" [items]="labels">
          <button forSelectTrigger>T</button>
          @if (open()) {
            <div forSelectContent data-test-id="v-content">
              @for (label of labels; track label; let i = $index) {
                <button forSelectOption [value]="label" [attr.data-test-id]="'v-' + i">
                  {{ label }}
                </button>
              }
            </div>
          }
        </div>
      `,
    })
    class VirtualPointerHost {
      readonly open = signal(true);
      readonly labels = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot'];
    }

    const hover = (option: HTMLElement) =>
      option.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));

    const leaveContent = () =>
      document
        .querySelector<HTMLElement>('[role="listbox"]')!
        .dispatchEvent(new PointerEvent('pointerleave'));

    const highlighted = (): string[] =>
      Array.from(document.querySelectorAll<HTMLElement>('[role="option"][data-highlighted]')).map(
        (option) => option.getAttribute('data-test-id') ?? '',
      );
    const advanceClock = (ms: number): void => {
      const frozen = Date.now() + ms;
      vi.spyOn(Date, 'now').mockImplementation(() => frozen);
    };

    it('hands data-highlighted to the hovered option, and to no other', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      getOption('apple').focus();
      await flush(r.fixture);
      expect(highlighted()).toEqual(['apple']);

      hover(getOption('date'));
      await flush(r.fixture);
      expect(highlighted()).toEqual(['date']);
    });

    it('moves neither DOM focus nor the selection', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      getOption('apple').focus();

      hover(getOption('date'));
      await flush(r.fixture);

      expect(activeTestId()).toBe('apple');
      expect(r.instance.value()).toEqual([]);
      expect(r.instance.open()).toBe(true);
    });

    it('selects nothing, not even under selectionFollowsFocus', async () => {
      const r = renderHost(SelectHost);
      r.instance.selectionFollowsFocus.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);
      getOption('apple').focus();
      await flush(r.fixture);

      hover(getOption('date'));
      await flush(r.fixture);

      expect(r.instance.value()).toEqual([]);
      expect(highlighted()).toEqual(['date']);
    });

    it('leaves the range anchor alone, so Shift+Space still spans from the click', async () => {
      const r = renderHost(SelectHost);
      r.instance.multiple.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('apple').click();
      await flush(r.fixture);
      hover(getOption('date'));
      await flush(r.fixture);

      const banana = getOption('banana');
      banana.focus();
      pressKey(banana, ' ', { shiftKey: true });
      await flush(r.fixture);

      expect(r.instance.value()).toEqual(['apple', 'banana']);
    });

    it('hands the highlight back to the keyboard on the next arrow move', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const apple = getOption('apple');
      apple.focus();
      hover(getOption('date'));
      await flush(r.fixture);
      expect(highlighted()).toEqual(['date']);

      pressKey(apple, 'ArrowDown');
      await flush(r.fixture);

      expect(activeTestId()).toBe('banana');
      expect(highlighted()).toEqual(['banana']);
    });

    it('hands the highlight back to the focused option when the pointer leaves the content', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      getOption('apple').focus();
      hover(getOption('date'));
      await flush(r.fixture);
      expect(highlighted()).toEqual(['date']);

      leaveContent();
      await flush(r.fixture);

      expect(highlighted()).toEqual(['apple']);
      expect(activeTestId()).toBe('apple');
    });

    it('keeps exactly one option highlighted while the pointer crosses to an adjacent one', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      hover(getOption('apple'));
      await flush(r.fixture);
      expect(highlighted()).toEqual(['apple']);

      getOption('apple').dispatchEvent(new PointerEvent('pointerleave'));
      await flush(r.fixture);
      expect(highlighted()).toEqual(['apple']);

      hover(getOption('banana'));
      await flush(r.fixture);
      expect(highlighted()).toEqual(['banana']);
    });

    it('ignores a hover synthesized by the keyboard scroll under a stationary cursor', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const apple = getOption('apple');
      apple.focus();

      pressKey(apple, 'ArrowDown');
      hover(getOption('date'));
      await flush(r.fixture);

      expect(highlighted()).toEqual(['banana']);
    });

    it('ignores a hover synthesized by a typeahead match', async () => {
      const r = renderHost(SelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const apple = getOption('apple');
      apple.focus();

      pressKey(apple, 'c');
      hover(getOption('date'));
      await flush(r.fixture);

      expect(highlighted()).toEqual(['cherry']);
    });

    it('ignores a hover synthesized by the open-time scroll to the selected option', async () => {
      const r = renderHost(SelectHost);
      r.instance.value.set(['date']);
      r.instance.open.set(true);
      await flushPositioning(r.fixture);

      hover(getOption('apple'));
      await flush(r.fixture);

      expect(highlighted()).toEqual(['date']);
    });

    it('ignores a hover synthesized by the open-time focus of the selected option (#2146)', async () => {
      const r = renderHost(SelectHost);
      r.instance.value.set(['date']);
      r.instance.open.set(true);
      r.fixture.detectChanges();
      expect(activeTestId()).toBe('date');

      hover(getOption('apple'));
      r.fixture.detectChanges();

      expect(highlighted()).toEqual(['date']);
      await flushPositioning(r.fixture);
    });

    it('takes the highlight once the suppression window has elapsed', async () => {
      const r = renderHost(SelectHost);
      r.instance.value.set(['date']);
      r.instance.open.set(true);
      await flushPositioning(r.fixture);

      advanceClock(1000);
      hover(getOption('apple'));
      await flush(r.fixture);

      expect(highlighted()).toEqual(['apple']);
    });

    it('ignores a hover on a disabled option', async () => {
      const r = renderHost(SelectHost);
      r.instance.cherryDisabled.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);
      getOption('apple').focus();
      await flush(r.fixture);

      hover(getOption('cherry'));
      await flush(r.fixture);

      expect(highlighted()).toEqual(['apple']);
    });

    it('drops the pointer highlight when the hovered option becomes disabled', async () => {
      const r = renderHost(MutableSelectHost);
      await flush(r.fixture);
      const apple = document.querySelector<HTMLElement>('[data-test-id="apple"]')!;
      apple.focus();
      hover(document.querySelector<HTMLElement>('[data-test-id="banana"]')!);
      await flush(r.fixture);
      expect(highlighted()).toEqual(['banana']);

      r.instance.options.update((options) =>
        options.map((option) =>
          option.value === 'banana' ? { ...option, disabled: true } : option,
        ),
      );
      await flush(r.fixture);

      expect(highlighted()).toEqual(['apple']);
    });

    it('drops the pointer highlight when the hovered option unmounts', async () => {
      const r = renderHost(MutableSelectHost);
      await flush(r.fixture);
      const apple = document.querySelector<HTMLElement>('[data-test-id="apple"]')!;
      apple.focus();
      hover(document.querySelector<HTMLElement>('[data-test-id="banana"]')!);
      await flush(r.fixture);
      expect(highlighted()).toEqual(['banana']);

      r.instance.options.update((options) => options.filter((option) => option.value !== 'banana'));
      await flush(r.fixture);

      expect(highlighted()).toEqual(['apple']);
    });

    it('moves aria-activedescendant on hover in the virtualized path', async () => {
      const r = renderHost(VirtualPointerHost);
      await flush(r.fixture);
      const content = document.querySelector<HTMLElement>('[data-test-id="v-content"]')!;
      const target = document.querySelector<HTMLElement>('[data-test-id="v-4"]')!;

      advanceClock(1000);
      hover(target);
      await flush(r.fixture);

      expect(content.getAttribute('aria-activedescendant')).toBe(target.getAttribute('id'));
      expect(highlighted()).toEqual(['v-4']);
      expect(document.activeElement).toBe(content);
    });

    it('keeps the hovered option active when the pointer leaves the content in the virtualized path', async () => {
      const r = renderHost(VirtualPointerHost);
      await flush(r.fixture);
      const content = document.querySelector<HTMLElement>('[data-test-id="v-content"]')!;
      const target = document.querySelector<HTMLElement>('[data-test-id="v-4"]')!;

      advanceClock(1000);
      hover(target);
      await flush(r.fixture);
      expect(content.getAttribute('aria-activedescendant')).toBe(target.getAttribute('id'));

      content.dispatchEvent(new PointerEvent('pointerleave'));
      await flush(r.fixture);

      expect(content.getAttribute('aria-activedescendant')).toBe(target.getAttribute('id'));
      expect(highlighted()).toEqual(['v-4']);
    });

    it('ignores a hover synthesized by the virtualized typeahead scroll', async () => {
      const r = renderHost(VirtualPointerHost);
      await flush(r.fixture);
      const content = document.querySelector<HTMLElement>('[data-test-id="v-content"]')!;

      advanceClock(1000);
      pressKey(content, 'd');
      hover(document.querySelector<HTMLElement>('[data-test-id="v-5"]')!);
      await flush(r.fixture);

      expect(highlighted()).toEqual(['v-3']);
    });

    it('ignores a hover synthesized by the virtualized arrow scroll', async () => {
      const r = renderHost(VirtualPointerHost);
      await flush(r.fixture);
      const content = document.querySelector<HTMLElement>('[data-test-id="v-content"]')!;

      advanceClock(1000);
      pressKey(content, 'ArrowDown');
      hover(document.querySelector<HTMLElement>('[data-test-id="v-5"]')!);
      await flush(r.fixture);

      expect(highlighted()).toEqual(['v-1']);
    });
  });

  describe('virtualized option windowing (Shape C)', () => {
    @Component({
      imports: BASE_IMPORTS,
      template: `
        <div
          forSelect
          [(open)]="open"
          [(value)]="value"
          [items]="items()"
          [itemToLabel]="label"
          [modal]="modal()"
          (scrollToIndex)="onScrollToIndex($event)"
        >
          <button forSelectTrigger data-test-id="trigger">
            <span forSelectValue></span>
          </button>
          @if (open()) {
            <div forSelectContent data-test-id="content">
              @for (row of windowRows(); track row.index) {
                <button
                  forSelectOption
                  [value]="'item-' + row.index"
                  [attr.data-test-id]="'opt-' + row.index"
                >
                  Item {{ row.index }}
                </button>
              }
            </div>
          }
        </div>
      `,
    })
    class VirtualSelectHost {
      readonly open = signal(false);
      readonly value = signal<readonly string[]>([]);
      readonly total = signal<number | undefined>(50);
      readonly items = computed(() => itemsUpTo(this.total()));
      readonly label = labelOfItem;
      readonly range = signal<readonly [number, number]>([0, 10]);
      readonly modal = signal(false);
      readonly scrolled = signal<number | null>(null);
      deferScroll = false;
      windowRows() {
        const [s, e] = this.range();
        return Array.from({ length: e - s }, (_, k) => ({ index: s + k }));
      }
      onScrollToIndex(idx: number) {
        this.scrolled.set(idx);
        if (this.deferScroll) {
          return;
        }
        const start = Math.max(0, Math.min(idx - 4, (this.total() ?? 0) - 10));
        this.range.set([start, start + 10]);
      }
    }

    const contentEl = () => document.querySelector<HTMLElement>('[data-test-id="content"]')!;
    const voptOf = (idx: number) =>
      document.querySelector<HTMLButtonElement>(`[data-test-id="opt-${idx}"]`)!;

    it('focus-model switch — content has tabindex=0 and aria-activedescendant when items is set; options have tabindex=-1', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = contentEl();
      expect(content.getAttribute('tabindex')).toBe('0');
      for (const i of [0, 1, 2, 3]) {
        expect(voptOf(i).getAttribute('tabindex')).toBe('-1');
      }

      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div forSelect [(open)]="open">
            <button forSelectTrigger>T</button>
            @if (open()) {
              <div forSelectContent data-test-id="nv-content">
                <button forSelectOption value="a" data-test-id="nv-a">A</button>
              </div>
            }
          </div>
        `,
      })
      class NonVirtualSelectHost {
        readonly open = signal(true);
      }
      TestBed.resetTestingModule();
      const r2 = renderHost(NonVirtualSelectHost);
      await flush(r2.fixture);
      const nvc = document.querySelector<HTMLElement>('[data-test-id="nv-content"]')!;
      expect(nvc.getAttribute('tabindex')).toBe('-1');
      expect(nvc.hasAttribute('aria-activedescendant')).toBe(false);
    });

    it('aria-setsize / aria-posinset set on virtualized options, absent in non-virtualized', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      expect(voptOf(0).getAttribute('aria-setsize')).toBe('50');
      expect(voptOf(0).getAttribute('aria-posinset')).toBe('1');
      expect(voptOf(5).getAttribute('aria-posinset')).toBe('6');

      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div forSelect [(open)]="open">
            <button forSelectTrigger>T</button>
            @if (open()) {
              <div forSelectContent>
                <button forSelectOption value="a" data-test-id="nr-a">A</button>
              </div>
            }
          </div>
        `,
      })
      class NrHost {
        readonly open = signal(true);
      }
      TestBed.resetTestingModule();
      const r2 = renderHost(NrHost);
      await flush(r2.fixture);
      const opt = document.querySelector<HTMLButtonElement>('[data-test-id="nr-a"]')!;
      expect(opt.hasAttribute('aria-setsize')).toBe(false);
      expect(opt.hasAttribute('aria-posinset')).toBe(false);
    });

    it('initial focus on open seeds aria-activedescendant to the first enabled option', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = contentEl();
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(r.fixture);
      const activeId = content.getAttribute('aria-activedescendant');
      expect(activeId).toBeTruthy();
      expect(activeId).toBe(voptOf(0).getAttribute('id'));
      expect(voptOf(0).getAttribute('data-highlighted')).toBe('');
    });

    it('ArrowDown moves aria-activedescendant to the next rendered option', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = contentEl();
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(r.fixture);
      content.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await flush(r.fixture);
      const activeId = content.getAttribute('aria-activedescendant');
      expect(activeId).toBe(voptOf(1).getAttribute('id'));
      expect(voptOf(1).getAttribute('data-highlighted')).toBe('');
    });

    it('typeahead cycles aria-activedescendant on repeated key', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = contentEl();
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(r.fixture);

      content.dispatchEvent(new KeyboardEvent('keydown', { key: 'i', bubbles: true }));
      await flush(r.fixture);
      expect(content.getAttribute('aria-activedescendant')).toBe(voptOf(1).getAttribute('id'));

      content.dispatchEvent(new KeyboardEvent('keydown', { key: 'i', bubbles: true }));
      await flush(r.fixture);
      expect(content.getAttribute('aria-activedescendant')).toBe(voptOf(2).getAttribute('id'));
    });

    describe('typeahead across the window (issue #1970)', () => {
      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div
            forSelect
            [(open)]="open"
            [(value)]="value"
            [items]="items()"
            [isItemDisabled]="isOff"
            [itemToTextValue]="typed"
            [itemToLabel]="label"
            (scrollToIndex)="onScrollToIndex($event)"
          >
            <button forSelectTrigger data-test-id="trigger">
              <span forSelectValue></span>
            </button>
            @if (open()) {
              <div forSelectContent data-test-id="ta-content">
                @for (row of windowRows(); track row.index) {
                  <button
                    forSelectOption
                    [value]="'item-' + row.index"
                    [attr.data-test-id]="'ta-opt-' + row.index"
                  >
                    {{ labelOf(row.index) }}
                  </button>
                }
              </div>
            }
          </div>
        `,
      })
      class TypeaheadVirtualSelectHost {
        readonly open = signal(false);
        readonly value = signal<readonly string[]>([]);
        readonly total = signal<number | undefined>(50);
        readonly items = computed(() => itemsUpTo(this.total()));
        readonly label = (item: string) => this.labelOf(indexOfItem(item));
        readonly typed = (item: string) => (item === 'item-40' ? 'Zulu' : this.label(item));
        readonly isOff = (item: string) => this.disabledIndexes().includes(indexOfItem(item));
        readonly range = signal<readonly [number, number]>([0, 10]);
        readonly scrolled = signal<number | null>(null);
        readonly disabledIndexes = signal<readonly number[]>([]);
        windowRows() {
          const [s, e] = this.range();
          return Array.from({ length: e - s }, (_, k) => ({ index: s + k }));
        }
        labelOf(index: number) {
          if (index === 0) return 'Alpha';
          if (index === 5) return 'Apple';
          if (index === 30) return 'Gamma';
          return `Row ${index}`;
        }
        onScrollToIndex(idx: number) {
          this.scrolled.set(idx);
          const start = Math.max(0, Math.min(idx - 4, (this.total() ?? 0) - 10));
          this.range.set([start, start + 10]);
        }
      }

      const taContent = () => document.querySelector<HTMLElement>('[data-test-id="ta-content"]')!;
      const taOptOf = (idx: number) =>
        document.querySelector<HTMLButtonElement>(`[data-test-id="ta-opt-${idx}"]`)!;

      async function scrolledToTheEnd(configure?: (i: TypeaheadVirtualSelectHost) => void) {
        const r = renderHost(TypeaheadVirtualSelectHost);
        configure?.(r.instance);
        r.instance.open.set(true);
        await flush(r.fixture);
        const content = taContent();
        content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
        await flush(r.fixture);
        content.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
        await flush(r.fixture);
        await flush(r.fixture);
        expect(content.getAttribute('aria-activedescendant')).toBe(taOptOf(49).getAttribute('id'));
        r.instance.scrolled.set(null);
        return { ...r, content };
      }

      it('reaches an option in a window scrolled past and emits (scrollToIndex) for it', async () => {
        const { fixture, instance, content } = await scrolledToTheEnd();

        content.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
        await flush(fixture);
        await flush(fixture);

        expect(instance.scrolled()).toBe(0);
        expect(content.getAttribute('aria-activedescendant')).toBe(taOptOf(0).getAttribute('id'));
      });

      it('matches an option by its textValue (issue #2754)', async () => {
        const { fixture, content } = await scrolledToTheEnd();

        content.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', bubbles: true }));
        await flush(fixture);
        await flush(fixture);

        expect(content.getAttribute('aria-activedescendant')).toBe(taOptOf(40).getAttribute('id'));
      });

      it('skips a disabled option outside the rendered window', async () => {
        const { fixture, instance, content } = await scrolledToTheEnd((i) =>
          i.disabledIndexes.set([0]),
        );

        content.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
        await flush(fixture);
        await flush(fixture);

        expect(instance.scrolled()).toBe(5);
        expect(content.getAttribute('aria-activedescendant')).toBe(taOptOf(5).getAttribute('id'));
      });

      it('reaches an option that was never mounted', async () => {
        const { fixture, instance, content } = await scrolledToTheEnd();

        content.dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true }));
        await flush(fixture);
        await flush(fixture);

        expect(instance.scrolled()).toBe(30);
        expect(content.getAttribute('aria-activedescendant')).toBe(taOptOf(30).getAttribute('id'));
      });
    });

    describe('opening from the trigger honours its edge target', () => {
      const vtrigger = () => document.querySelector<HTMLButtonElement>('[data-test-id="trigger"]')!;

      async function openWith(r: RenderResult<VirtualSelectHost>, key: string): Promise<void> {
        pressKey(vtrigger(), key);
        await flush(r.fixture);
        await flush(r.fixture);
      }

      it('End with nothing selected opens on the last option and emits (scrollToIndex) for it', async () => {
        const r = renderHost(VirtualSelectHost);
        await openWith(r, 'End');

        expect(r.instance.scrolled()).toBe(49);
        expect(contentEl().getAttribute('aria-activedescendant')).toBe(
          voptOf(49).getAttribute('id'),
        );
      });

      it('ArrowUp with nothing selected opens on the last option', async () => {
        const r = renderHost(VirtualSelectHost);
        await openWith(r, 'ArrowUp');

        expect(r.instance.scrolled()).toBe(49);
        expect(contentEl().getAttribute('aria-activedescendant')).toBe(
          voptOf(49).getAttribute('id'),
        );
      });

      it('Home opens on the first option even with a value committed further down', async () => {
        const r = renderHost(VirtualSelectHost);
        r.instance.value.set(['item-5']);
        await flush(r.fixture);
        await openWith(r, 'Home');

        expect(contentEl().getAttribute('aria-activedescendant')).toBe(
          voptOf(0).getAttribute('id'),
        );
      });

      it('End opens on the last option even with a value committed', async () => {
        const r = renderHost(VirtualSelectHost);
        r.instance.value.set(['item-5']);
        await flush(r.fixture);
        await openWith(r, 'End');

        expect(r.instance.scrolled()).toBe(49);
        expect(contentEl().getAttribute('aria-activedescendant')).toBe(
          voptOf(49).getAttribute('id'),
        );
      });

      it('ArrowDown keeps opening on the committed option', async () => {
        const r = renderHost(VirtualSelectHost);
        r.instance.value.set(['item-5']);
        await flush(r.fixture);
        await openWith(r, 'ArrowDown');

        expect(contentEl().getAttribute('aria-activedescendant')).toBe(
          voptOf(5).getAttribute('id'),
        );
      });

      it('Tab with no active option parks focus on the trigger', async () => {
        const r = renderHost(VirtualSelectHost);
        r.instance.open.set(true);
        await flush(r.fixture);
        const content = contentEl();
        content.focus();
        r.instance.range.set([20, 30]);
        await flush(r.fixture);
        r.instance.total.set(60);
        await flush(r.fixture);
        expect(content.getAttribute('aria-activedescendant')).toBeNull();

        content.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);

        expect(r.instance.open()).toBe(false);
        expect(document.activeElement).toBe(vtrigger());
      });
    });

    describe('Tab after a [modal] rebind over the mounted listbox', () => {
      async function activateSecondAfterRebind(
        mountedModal: boolean,
      ): Promise<{ r: RenderResult<VirtualSelectHost>; content: HTMLElement }> {
        const r = renderHost(VirtualSelectHost);
        r.instance.modal.set(mountedModal);
        r.instance.open.set(true);
        await flush(r.fixture);
        r.instance.modal.set(!mountedModal);
        await flush(r.fixture);
        const content = contentEl();
        content.focus();
        content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
        await flush(r.fixture);
        pressKey(content, 'ArrowDown');
        await flush(r.fixture);
        expect(content.getAttribute('aria-activedescendant')).toBe(voptOf(1).getAttribute('id'));
        return { r, content };
      }

      it('commits the active option when [modal] flipped to true over the anchored listbox', async () => {
        const { r, content } = await activateSecondAfterRebind(false);

        pressKey(content, 'Tab');
        await flush(r.fixture);

        expect(r.instance.value()).toEqual(['item-1']);
        expect(r.instance.open()).toBe(false);
      });

      it('leaves Tab to the focus trap when [modal] flipped to false over the modal listbox', async () => {
        const { r, content } = await activateSecondAfterRebind(true);

        pressKey(content, 'Tab');
        await flush(r.fixture);

        expect(r.instance.value()).toEqual([]);
        expect(r.instance.open()).toBe(true);
      });
    });

    it('End to an off-window index emits scrollToIndex, pending resolves when option mounts', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = contentEl();
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(r.fixture);

      content.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await flush(r.fixture);

      expect(r.instance.scrolled()).toBe(49);

      await flush(r.fixture);
      const opt49 = document.querySelector<HTMLButtonElement>('[data-test-id="opt-49"]');
      expect(content.getAttribute('aria-activedescendant')).toBe(opt49!.getAttribute('id'));
    });

    it('drops a pending off-window move when the consumer closes through [(open)]', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.deferScroll = true;
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = contentEl();
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(r.fixture);

      content.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await flush(r.fixture);
      expect(r.instance.scrolled()).toBe(49);
      expect(document.querySelector('[data-test-id="opt-49"]')).toBeNull();

      r.instance.open.set(false);
      await flush(r.fixture);
      r.instance.range.set([40, 50]);
      r.instance.open.set(true);
      await flush(r.fixture);

      expect(voptOf(49)).not.toBeNull();
      expect(contentEl().hasAttribute('aria-activedescendant')).toBe(false);
    });

    it('PageDown jumps to the last index like End; PageUp returns to the first', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = contentEl();
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(r.fixture);

      content.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
      await flush(r.fixture);
      expect(r.instance.scrolled()).toBe(49);
      await flush(r.fixture);
      const opt49 = document.querySelector<HTMLButtonElement>('[data-test-id="opt-49"]');
      expect(content.getAttribute('aria-activedescendant')).toBe(opt49!.getAttribute('id'));

      content.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }));
      await flush(r.fixture);
      expect(r.instance.scrolled()).toBe(0);
      await flush(r.fixture);
      expect(content.getAttribute('aria-activedescendant')).toBe(voptOf(0).getAttribute('id'));
    });

    it('Enter activates the active descendant in single mode', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = contentEl();
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(r.fixture);
      content.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await flush(r.fixture);

      content.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await flush(r.fixture);
      expect(r.instance.value()).toEqual(['item-1']);
      expect(r.instance.open()).toBe(false);

      r.instance.open.set(true);
      await flush(r.fixture);
      expect(voptOf(1).getAttribute('aria-selected')).toBe('true');
    });

    it('selection survives window recycling — value-keyed (single mode)', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.value.set(['item-2']);
      r.instance.open.set(true);
      r.instance.range.set([0, 10]);
      await flush(r.fixture);

      expect(voptOf(2).getAttribute('data-state')).toBe('checked');
      expect(voptOf(2).getAttribute('aria-selected')).toBe('true');

      r.instance.range.set([20, 30]);
      await flush(r.fixture);
      expect(document.querySelector('[data-test-id="opt-2"]')).toBeNull();

      r.instance.range.set([0, 10]);
      await flush(r.fixture);
      const opt2 = voptOf(2);
      expect(opt2.getAttribute('data-state')).toBe('checked');
      expect(opt2.getAttribute('aria-selected')).toBe('true');
    });

    it('an option whose index stays in the window keeps its DOM node across a scroll', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const survivor = voptOf(5);
      const leaving = voptOf(0);

      r.instance.range.set([5, 15]);
      await flush(r.fixture);

      expect(voptOf(5)).toBe(survivor);
      expect(document.querySelector('[data-test-id="opt-0"]')).toBeNull();
      expect(leaving.isConnected).toBe(false);
    });

    describe('label snapshot', () => {
      @Component({
        imports: HOST_IMPORTS,
        template: `
          <div
            forSelect
            [(open)]="open"
            [(value)]="value"
            [items]="items()"
            [itemToLabel]="label()"
          >
            <button forSelectTrigger><span forSelectValue></span></button>
            @if (open()) {
              <div forSelectContent>
                @if (window() === 'first') {
                  <button forSelectOption value="apple">Apple</button>
                  <button forSelectOption value="banana">
                    {{ firstWindowBananaLabel() }}
                  </button>
                } @else {
                  <button forSelectOption value="cherry">Cherry</button>
                  <button forSelectOption value="date">Date</button>
                }
              </div>
            }
          </div>
        `,
      })
      class VirtualLabelHost {
        readonly open = signal(false);
        readonly value = signal<readonly string[]>(['banana']);
        readonly total = signal(4);
        readonly items = computed(() =>
          ['apple', 'banana', 'cherry', 'date'].slice(0, this.total()),
        );
        readonly label = computed(() => {
          const banana = this.firstWindowBananaLabel();
          return (item: string) => (item === 'banana' ? banana : item);
        });
        readonly window = signal<'first' | 'second'>('first');
        readonly firstWindowBananaLabel = signal('Banana');
      }

      const valueEl = () => document.querySelector<HTMLElement>('[forSelectValue]')!;

      it('keeps an off-window label resolvable after the window scrolls past it', async () => {
        const r = renderHost(VirtualLabelHost);
        r.instance.open.set(true);
        await flush(r.fixture);
        expect(valueEl().textContent).toBe('Banana');

        r.instance.window.set('second');
        await flush(r.fixture);
        expect(valueEl().textContent).toBe('Banana');
      });

      it('keeps the selected label across a source rebuild and re-reads it on remount', async () => {
        const r = renderHost(VirtualLabelHost);
        r.instance.open.set(true);
        await flush(r.fixture);
        r.instance.window.set('second');
        await flush(r.fixture);
        expect(valueEl().textContent).toBe('Banana');

        // The label cache is keyed by the selection, not by the dataset, so a
        // `totalCount` transition does not drop it: `banana` is still selected,
        // and falling back to the serialized form value would flicker the
        // trigger on every refresh without making the label any more accurate.
        r.instance.total.set(30);
        await flush(r.fixture);
        expect(valueEl().textContent).toBe('Banana');

        r.instance.firstWindowBananaLabel.set('Plátano');
        r.instance.window.set('first');
        await flush(r.fixture);
        expect(valueEl().textContent).toBe('Plátano');
      });
    });

    it('open-time scroll-to-selected emits scrollToIndex with the committed option index', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = contentEl();
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(r.fixture);

      content.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await flush(r.fixture);
      await flush(r.fixture);

      content.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await flush(r.fixture);
      expect(r.instance.value()).toContain('item-49');

      r.instance.open.set(false);
      await flush(r.fixture);
      r.instance.range.set([0, 10]);
      r.instance.scrolled.set(null);

      r.instance.open.set(true);
      await flush(r.fixture);
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(r.fixture);

      expect(r.instance.scrolled()).toBe(49);
    });

    it('reveals a selected value outside the window on first open', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.value.set(['item-40']);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = contentEl();
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(r.fixture);

      expect(r.instance.scrolled()).toBe(40);

      await flush(r.fixture);
      expect(content.getAttribute('aria-activedescendant')).toBe(voptOf(40).getAttribute('id'));
    });

    it('reveals a selected value that was never mounted', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.value.set(['item-40']);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = contentEl();
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(r.fixture);

      expect(r.instance.scrolled()).toBe(40);
      await flush(r.fixture);
      expect(content.getAttribute('aria-activedescendant')).toBe(voptOf(40).getAttribute('id'));
    });

    it('opens on the first option when the selected value is not in the list', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.value.set(['item-999']);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = contentEl();
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(r.fixture);

      expect(r.instance.scrolled()).toBeNull();
      expect(content.getAttribute('aria-activedescendant')).toBe(voptOf(0).getAttribute('id'));
    });

    it('opens on a selected value inside the window without scrolling', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.value.set(['item-3']);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = contentEl();
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(r.fixture);

      expect(r.instance.scrolled()).toBeNull();
      expect(content.getAttribute('aria-activedescendant')).toBe(voptOf(3).getAttribute('id'));
    });

    it('unmounting the active option clears aria-activedescendant', async () => {
      const r = renderHost(VirtualSelectHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = contentEl();
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(r.fixture);
      content.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await flush(r.fixture);
      expect(content.getAttribute('aria-activedescendant')).toBe(voptOf(1).getAttribute('id'));

      r.instance.range.set([20, 30]);
      await flush(r.fixture);
      expect(content.hasAttribute('aria-activedescendant')).toBe(false);
    });

    describe('resuming after the active option unmounts (issue #2123)', () => {
      async function activateThirdThenScrollAway(): Promise<{
        r: RenderResult<VirtualSelectHost>;
        content: HTMLElement;
      }> {
        const r = renderHost(VirtualSelectHost);
        r.instance.open.set(true);
        await flush(r.fixture);
        const content = contentEl();
        content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
        await flush(r.fixture);
        for (let i = 0; i < 3; i++) {
          content.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
          await flush(r.fixture);
        }
        expect(content.getAttribute('aria-activedescendant')).toBe(voptOf(3).getAttribute('id'));
        r.instance.range.set([20, 30]);
        await flush(r.fixture);
        expect(content.hasAttribute('aria-activedescendant')).toBe(false);
        return { r, content };
      }

      it('ArrowDown continues from the retained position instead of jumping to the first option', async () => {
        const { r, content } = await activateThirdThenScrollAway();

        content.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        await flush(r.fixture);
        await flush(r.fixture);

        expect(r.instance.scrolled()).toBe(4);
        expect(content.getAttribute('aria-activedescendant')).toBe(voptOf(4).getAttribute('id'));
      });

      it('ArrowUp continues backwards from the retained position instead of jumping to the last option', async () => {
        const { r, content } = await activateThirdThenScrollAway();

        content.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
        await flush(r.fixture);
        await flush(r.fixture);

        expect(r.instance.scrolled()).toBe(2);
        expect(content.getAttribute('aria-activedescendant')).toBe(voptOf(2).getAttribute('id'));
      });

      for (const key of ['Enter', ' ']) {
        it(`${key === ' ' ? 'Space' : key} commits the retained option and closes`, async () => {
          const { r, content } = await activateThirdThenScrollAway();

          const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
          content.dispatchEvent(event);
          await flush(r.fixture);

          expect(event.defaultPrevented).toBe(true);
          expect(r.instance.value()).toEqual(['item-3']);
          expect(r.instance.open()).toBe(false);
        });
      }

      it('Tab commits the retained option before closing', async () => {
        const { r, content } = await activateThirdThenScrollAway();

        content.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
        await flush(r.fixture);

        expect(r.instance.value()).toEqual(['item-3']);
        expect(r.instance.open()).toBe(false);
      });

      it('keeps the active option when the list grows, so Tab selects it', async () => {
        const { r, content } = await activateThirdThenScrollAway();

        r.instance.total.set(60);
        await flush(r.fixture);
        content.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
        await flush(r.fixture);

        expect(r.instance.value()).toEqual(['item-3']);
        expect(r.instance.open()).toBe(false);
      });

      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div
            forSelect
            [(open)]="open"
            [(value)]="value"
            [items]="items"
            [itemToLabel]="label"
            (autoFocusOnOpen)="vetoOpenFocus() && $event.preventDefault()"
          >
            <button forSelectTrigger>Fruit</button>
            @if (open()) {
              <div forSelectContent data-test-id="content">
                @for (row of windowRows(); track row.index) {
                  <button
                    forSelectOption
                    [value]="'item-' + row.index"
                    [attr.data-test-id]="'opt-' + row.index"
                  >
                    Item {{ row.index }}
                  </button>
                }
              </div>
            }
          </div>
        `,
      })
      class VetoableSelectHost {
        readonly items = itemsUpTo(50);
        readonly label = labelOfItem;
        readonly open = signal(true);
        readonly value = signal<readonly string[]>([]);
        readonly range = signal<readonly [number, number]>([0, 10]);
        readonly vetoOpenFocus = signal(false);
        windowRows() {
          const [s, e] = this.range();
          return Array.from({ length: e - s }, (_, k) => ({ index: s + k }));
        }
      }

      async function reopenWithoutSeedingThenPressEnter(
        r: RenderResult<VetoableSelectHost>,
      ): Promise<void> {
        r.instance.vetoOpenFocus.set(true);
        r.instance.range.set([0, 10]);
        r.instance.open.set(true);
        await flush(r.fixture);
        const content = contentEl();
        expect(content.hasAttribute('aria-activedescendant')).toBe(false);
        content.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        await flush(r.fixture);
      }

      async function activateThird(r: RenderResult<VetoableSelectHost>): Promise<HTMLElement> {
        await flush(r.fixture);
        const content = contentEl();
        for (let i = 0; i < 3; i++) {
          content.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
          await flush(r.fixture);
        }
        expect(content.getAttribute('aria-activedescendant')).toBe(voptOf(3).getAttribute('id'));
        return content;
      }

      it('dismissing forgets a retained position, so it is not activated after reopening', async () => {
        const r = renderHost(VetoableSelectHost);
        const content = await activateThird(r);
        r.instance.range.set([20, 30]);
        await flush(r.fixture);
        content.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await flush(r.fixture);
        expect(r.instance.open()).toBe(false);

        await reopenWithoutSeedingThenPressEnter(r);

        expect(r.instance.value()).toEqual([]);
      });

      it('options unmounting because the select closed retain nothing to activate after reopening', async () => {
        const r = renderHost(VetoableSelectHost);
        await activateThird(r);
        r.instance.open.set(false);
        await flush(r.fixture);

        await reopenWithoutSeedingThenPressEnter(r);

        expect(r.instance.value()).toEqual([]);
      });
    });

    it('non-virtualized path unchanged — no aria-activedescendant, arrow moves DOM focus', async () => {
      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div forSelect [(open)]="open">
            <button forSelectTrigger>T</button>
            @if (open()) {
              <div forSelectContent>
                <button forSelectOption value="x" data-test-id="nv2-x">X</button>
                <button forSelectOption value="y" data-test-id="nv2-y">Y</button>
              </div>
            }
          </div>
        `,
      })
      class NonVirtualHost2 {
        readonly open = signal(true);
      }
      const r = renderHost(NonVirtualHost2);
      await flush(r.fixture);
      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content.hasAttribute('aria-activedescendant')).toBe(false);
      const x = document.querySelector<HTMLButtonElement>('[data-test-id="nv2-x"]')!;
      const y = document.querySelector<HTMLButtonElement>('[data-test-id="nv2-y"]')!;
      x.focus();
      x.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      expect(document.activeElement).toBe(y);
    });
  });

  describe('selectionFollowsFocus with a list of data', () => {
    @Component({
      imports: BASE_IMPORTS,
      template: `
        <div
          forSelect
          [(open)]="open"
          [items]="items()"
          [itemToLabel]="label"
          [selectionFollowsFocus]="followsFocus()"
        >
          <button forSelectTrigger>T</button>
          @if (open()) {
            <div forSelectContent data-test-id="content">
              @for (opt of options; track opt.index) {
                <button
                  forSelectOption
                  [value]="'item-' + opt.index"
                  [attr.data-test-id]="'opt-' + opt.index"
                >
                  {{ opt.label }}
                </button>
              }
            </div>
          }
        </div>
      `,
    })
    class GuardHost {
      readonly open = signal(false);
      readonly total = signal<number | undefined>(undefined);
      readonly items = computed(() => itemsUpTo(this.total()));
      readonly label = (item: string) => this.options[indexOfItem(item)]!.label;
      readonly range: readonly [number, number] = [0, 3];
      readonly followsFocus = signal(false);
      readonly options = [
        { index: 0, label: 'Alpha' },
        { index: 1, label: 'Bravo' },
        { index: 2, label: 'Charlie' },
      ];
    }

    async function setupGuard(captured: unknown[], followsFocus: boolean) {
      const errorHandler = captureHandledErrors(captured).provider;
      TestBed.configureTestingModule({
        rethrowApplicationErrors: false,
        providers: [provideZonelessChangeDetection(), errorHandler],
      });
      const fixture = TestBed.createComponent(GuardHost);
      fixture.componentInstance.total.set(3);
      fixture.componentInstance.followsFocus.set(followsFocus);
      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      await flush(fixture);
      const content = document.querySelector<HTMLElement>('[data-test-id="content"]')!;
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(fixture);
      return { fixture, content };
    }

    it('reports nothing while the unsupported combination is merely configured', async () => {
      const captured: unknown[] = [];
      const { content } = await setupGuard(captured, true);
      expect(captured).toEqual([]);
      expect(content.getAttribute('tabindex')).toBe('0');
    });

    it('selects what the arrows and typing move to', async () => {
      const captured: unknown[] = [];
      const { content, fixture } = await setupGuard(captured, true);
      const labelledValue = () =>
        document.querySelector('[aria-selected="true"]')?.textContent?.trim();

      pressKey(content, 'ArrowDown');
      await flush(fixture);
      expect(labelledValue()).toBe('Bravo');
      pressKey(content, 'c');
      await flush(fixture);
      expect(labelledValue()).toBe('Charlie');
      expect(captured).toEqual([]);
    });

    it('reports nothing for a typeahead keystroke that matches nothing', async () => {
      const captured: unknown[] = [];
      const { content } = await setupGuard(captured, true);
      pressKey(content, 'z');
      expect(captured).toEqual([]);
    });

    it('does not throw when selectionFollowsFocus is set without virtualization', async () => {
      const r = renderHost(GuardHost);
      r.instance.followsFocus.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = document.querySelector<HTMLElement>('[forSelectContent]')!;
      expect(content.getAttribute('tabindex')).toBe('-1');
    });

    it('does not throw when navigating a virtualized select without selectionFollowsFocus', async () => {
      const captured: unknown[] = [];
      const { content, fixture } = await setupGuard(captured, false);
      pressKey(content, 'ArrowDown');
      await flush(fixture);
      expect(captured).toEqual([]);
      expect(content.getAttribute('aria-activedescendant')).toBe(
        document.querySelector('[data-test-id="opt-1"]')!.id,
      );
    });
  });

  describe('multi-select keyboard with a list of data', () => {
    @Component({
      imports: BASE_IMPORTS,
      template: `
        <div
          forSelect
          [(open)]="open"
          [(value)]="value"
          [multiple]="true"
          [items]="items()"
          [itemToLabel]="label"
        >
          <button forSelectTrigger data-test-id="trigger">
            <span forSelectValue></span>
          </button>
          @if (open()) {
            <div forSelectContent data-test-id="content">
              @for (i of indices; track i) {
                <button forSelectOption [value]="'item-' + i" [attr.data-test-id]="'opt-' + i">
                  Item {{ i }}
                </button>
              }
            </div>
          }
        </div>
      `,
    })
    class MultiVirtualSelectHost {
      readonly open = signal(false);
      readonly value = signal<readonly string[]>([]);
      readonly total = signal<number | undefined>(3);
      readonly items = computed(() => itemsUpTo(this.total()));
      readonly label = labelOfItem;
      readonly range: readonly [number, number] = [0, 3];
      readonly indices = [0, 1, 2];
    }

    async function setupMulti(captured: unknown[]) {
      const errorHandler = captureHandledErrors(captured).provider;
      TestBed.configureTestingModule({
        rethrowApplicationErrors: false,
        providers: [provideZonelessChangeDetection(), errorHandler],
      });
      const fixture = TestBed.createComponent(MultiVirtualSelectHost);
      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      await flush(fixture);
      const content = document.querySelector<HTMLElement>('[data-test-id="content"]')!;
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(fixture);
      return { fixture, content };
    }

    const throwsUnsupported = (captured: readonly unknown[]) =>
      captured.some(
        (e) =>
          e instanceof Error &&
          /\[forty-cdk\/kit-select\] FORCDK-CORE-008: Multi-select range keyboard/.test(e.message),
      );

    it('Shift+ArrowDown toggles the next option', async () => {
      const captured: unknown[] = [];
      const { content, fixture } = await setupMulti(captured);
      pressKey(content, 'ArrowDown', { shiftKey: true });
      expect(fixture.componentInstance.value()).toEqual(['item-1']);
      expect(captured).toEqual([]);
    });

    it('Shift+Space selects from the last option pressed', async () => {
      const captured: unknown[] = [];
      const { content, fixture } = await setupMulti(captured);
      pressKey(content, ' ', { shiftKey: true });
      expect(fixture.componentInstance.value()).toEqual(['item-0']);
      expect(captured).toEqual([]);
    });

    it('Ctrl+A selects every option', async () => {
      const captured: unknown[] = [];
      const { content, fixture } = await setupMulti(captured);
      pressKey(content, 'a', { ctrlKey: true });
      expect(fixture.componentInstance.value()).toEqual(['item-0', 'item-1', 'item-2']);
      expect(captured).toEqual([]);
    });

    it('Meta+A selects every option', async () => {
      const captured: unknown[] = [];
      const { content, fixture } = await setupMulti(captured);
      pressKey(content, 'A', { metaKey: true });
      expect(fixture.componentInstance.value()).toEqual(['item-0', 'item-1', 'item-2']);
      expect(captured).toEqual([]);
    });

    it('Ctrl+Shift+End selects up to the last option', async () => {
      const captured: unknown[] = [];
      const { content, fixture } = await setupMulti(captured);
      pressKey(content, 'End', { ctrlKey: true, shiftKey: true });
      expect(fixture.componentInstance.value()).toEqual(['item-0', 'item-1', 'item-2']);
      expect(captured).toEqual([]);
    });

    it('selects a range from the option last pressed with Space', async () => {
      const captured: unknown[] = [];
      const { content, fixture } = await setupMulti(captured);
      pressKey(content, 'ArrowDown');
      pressKey(content, ' ');
      pressKey(content, 'ArrowDown');
      pressKey(content, ' ', { shiftKey: true });
      expect(fixture.componentInstance.value()).toEqual(['item-1', 'item-2']);
    });

    it('selects options that are not mounted', async () => {
      const captured: unknown[] = [];
      const { content, fixture } = await setupMulti(captured);
      fixture.componentInstance.total.set(5);
      await flush(fixture);
      pressKey(content, 'a', { ctrlKey: true });
      expect(fixture.componentInstance.value()).toHaveLength(5);
    });

    it('preventDefault is called on the intercepted multi-select shortcut', async () => {
      const captured: unknown[] = [];
      const { content } = await setupMulti(captured);
      const event = pressKey(content, 'a', { ctrlKey: true });
      expect(event.defaultPrevented).toBe(true);
    });

    it('does not intercept a plain ArrowDown (navigation still works)', async () => {
      const captured: unknown[] = [];
      const { content, fixture } = await setupMulti(captured);
      const first = document.querySelector<HTMLElement>('[data-test-id="opt-0"]')!;
      expect(content.getAttribute('aria-activedescendant')).toBe(first.id);
      pressKey(content, 'ArrowDown');
      await flush(fixture);
      const second = document.querySelector<HTMLElement>('[data-test-id="opt-1"]')!;
      expect(content.getAttribute('aria-activedescendant')).toBe(second.id);
      expect(throwsUnsupported(captured)).toBe(false);
    });

    it('does not intercept shortcuts in a single-select virtualized select', async () => {
      const { captured, provider: errorHandler } = captureHandledErrors();
      TestBed.configureTestingModule({
        rethrowApplicationErrors: false,
        providers: [provideZonelessChangeDetection(), errorHandler],
      });

      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div forSelect [(open)]="open" [items]="items" [itemToLabel]="label">
            <button forSelectTrigger>T</button>
            @if (open()) {
              <div forSelectContent data-test-id="single-content">
                @for (i of indices; track i) {
                  <button forSelectOption [value]="'item-' + i">Item {{ i }}</button>
                }
              </div>
            }
          </div>
        `,
      })
      class SingleVirtualSelectHost {
        readonly items = itemsUpTo(3);
        readonly label = labelOfItem;
        readonly open = signal(false);
        readonly range: readonly [number, number] = [0, 3];
        readonly indices = [0, 1, 2];
      }
      const fixture = TestBed.createComponent(SingleVirtualSelectHost);
      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      await flush(fixture);
      const content = document.querySelector<HTMLElement>('[data-test-id="single-content"]')!;
      content.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush(fixture);
      pressKey(content, 'ArrowDown', { shiftKey: true });
      pressKey(content, 'a', { ctrlKey: true });
      expect(throwsUnsupported(captured)).toBe(false);
    });
  });
});

describe('ForSelectIndicator', () => {
  afterEachOverlayCleanup();

  @Component({
    imports: [ForSelect, ForSelectTrigger, ForSelectContent, ForSelectOption, ForSelectIndicator],
    template: `
      <div forSelect [(open)]="open" [(value)]="value">
        <button forSelectTrigger>Open</button>
        @if (open()) {
          <div forSelectContent>
            <button data-test-id="apple" forSelectOption value="apple">
              <span data-test-id="apple-ind" forSelectIndicator>✓</span>
              Apple
            </button>
            <button data-test-id="banana" forSelectOption value="banana">
              <span data-test-id="banana-ind" forSelectIndicator class="consumer-flex">✓</span>
              Banana
            </button>
          </div>
        }
      </div>
    `,
  })
  class IndicatorHost {
    readonly open = signal(true);
    readonly value = signal<readonly string[]>([]);
  }

  function indicator(testId: string): HTMLElement {
    const el = document.querySelector<HTMLElement>(`[data-test-id="${testId}"]`);
    if (!el) {
      throw new Error(`Indicator [data-test-id="${testId}"] not found.`);
    }
    return el;
  }

  assertDataStateContract({
    vocabulary: ['checked', 'unchecked'],
    mount: () => {
      const r = renderHost(IndicatorHost);
      return {
        pieces: () => ({
          option: document.querySelector<HTMLElement>('[data-test-id="apple"]'),
          indicator: document.querySelector<HTMLElement>('[data-test-id="apple-ind"]'),
        }),
        setState: (state) => r.instance.value.set(state === 'checked' ? ['apple'] : ['banana']),
        flush: r.flush,
      };
    },
  });

  it('hides the indicator when the option is unselected and shows it when selected', async () => {
    const r = renderHost(IndicatorHost);
    await flush(r.fixture);

    expect(indicator('apple-ind').hasAttribute('hidden')).toBe(true);

    r.instance.value.set(['apple']);
    await flush(r.fixture);

    expect(indicator('apple-ind').hasAttribute('hidden')).toBe(false);
  });

  it('enforces inline display:none while unselected so a consumer display class cannot leak through', async () => {
    const r = renderHost(IndicatorHost);
    await flush(r.fixture);

    expect(indicator('banana-ind').style.display).toBe('none');

    r.instance.value.set(['banana']);
    await flush(r.fixture);

    expect(indicator('banana-ind').style.display).toBe('');
  });

  it('marks the indicator aria-hidden so screen readers ignore the decoration', async () => {
    const r = renderHost(IndicatorHost);
    await flush(r.fixture);
    expect(indicator('apple-ind').getAttribute('aria-hidden')).toBe('true');
  });

  it('excludes the aria-hidden indicator glyph from typeahead matching', async () => {
    const r = renderHost(IndicatorHost);
    await flush(r.fixture);

    const apple = document.querySelector<HTMLButtonElement>('[data-test-id="apple"]')!;
    apple.focus();
    pressKey(apple, 'a');
    await flush(r.fixture);

    expect(document.activeElement).toBe(apple);
  });

  it('excludes the aria-hidden indicator glyph from the displayed label', async () => {
    @Component({
      imports: [...BASE_IMPORTS, ForSelectValue, ForSelectIndicator],
      template: `
        <div forSelect [(open)]="open" [(value)]="value">
          <button forSelectTrigger>
            <span forSelectValue placeholder="Pick"></span>
          </button>
          @if (open()) {
            <div forSelectContent>
              <button data-test-id="apple" forSelectOption value="apple">
                <span forSelectIndicator>✓</span>
                Apple
              </button>
            </div>
          }
        </div>
      `,
    })
    class IndicatorValueHost {
      readonly open = signal(true);
      readonly value = signal<readonly string[]>([]);
    }

    const r = renderHost(IndicatorValueHost);
    r.instance.value.set(['apple']);
    await flush(r.fixture);

    const value = r.query<HTMLElement>('[forSelectValue]')!;
    expect(value.textContent).toBe('Apple');
  });

  it('throws when used outside [forSelectOption]', () => {
    @Component({
      imports: [ForSelectIndicator],
      template: `<span forSelectIndicator></span>`,
    })
    class Orphan {}

    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    expect(() => TestBed.createComponent(Orphan)).toThrow(
      /\[forty-cdk\/kit-select\] FORCDK-KIT-SELECT-004: ForSelectIndicator must be used inside a \[forSelectOption\] element\./,
    );
  });

  it('resolves a subclassed option via the re-provided FOR_SELECT_OPTION token', async () => {
    @Directive({
      selector: '[testSelectOption]',
      providers: [{ provide: FOR_SELECT_OPTION, useExisting: TestSelectOption }],
    })
    class TestSelectOption extends ForSelectOption {}

    @Component({
      imports: [
        ForSelect,
        ForSelectTrigger,
        ForSelectContent,
        TestSelectOption,
        ForSelectIndicator,
      ],
      template: `
        <div forSelect [(open)]="open" [(value)]="value">
          <button forSelectTrigger>Open</button>
          @if (open()) {
            <div forSelectContent>
              <button data-test-id="apple" testSelectOption value="apple">
                <span data-test-id="apple-ind" forSelectIndicator>✓</span>
                Apple
              </button>
            </div>
          }
        </div>
      `,
    })
    class SubclassHost {
      readonly open = signal(true);
      readonly value = signal<readonly string[]>(['apple']);
    }

    const r = renderHost(SubclassHost);
    await flush(r.fixture);
    expect(indicator('apple-ind').getAttribute('data-state')).toBe('checked');
  });

  describe('reactive updates', () => {
    it('flips indicator visibility when the parent selection changes', async () => {
      const r = renderHost(IndicatorHost);
      await flush(r.fixture);

      expect(indicator('apple-ind').hasAttribute('hidden')).toBe(true);
      r.instance.value.set(['apple']);
      await flush(r.fixture);
      expect(indicator('apple-ind').hasAttribute('hidden')).toBe(false);
    });
  });
});

describe('ForSelect unwritten option value (issue #1601)', () => {
  afterEachOverlayCleanup();

  @Component({
    imports: BASE_IMPORTS,
    template: `
      <div
        forSelect
        [(open)]="open"
        [(value)]="value"
        [multiple]="true"
        [compareWith]="compareWith"
      >
        <button forSelectTrigger>trigger</button>
        @if (open()) {
          <div forSelectContent>
            <div forSelectOption value="apple" data-test-id="apple">apple</div>
          </div>
        }
      </div>
    `,
  })
  class BoundHost {
    readonly open = signal(true);
    readonly value = signal<readonly string[]>(['apple']);
    readonly compareWith = vi.fn((a: string, b: string) => a === b);
  }

  @Component({
    imports: BASE_IMPORTS,
    template: `
      <div forSelect [(open)]="open" [(value)]="value">
        <button forSelectTrigger>trigger</button>
        @if (open()) {
          <div forSelectContent>
            <div forSelectOption data-test-id="pending">pending</div>
          </div>
        }
      </div>
    `,
  })
  class UnboundOptionHost {
    readonly open = signal(true);
    readonly value = signal<readonly string[]>([]);
  }

  it('fails loudly when an option carries no value binding at all', () => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(UnboundOptionHost);

    expect(() => fixture.detectChanges()).toThrowError(
      /\[forty-cdk\/kit-select\] FORCDK-CORE-010: \[forSelectOption\] has no \[value\] binding/,
    );
  });

  it('ignores a sentinel handed to activate() instead of committing it', async () => {
    const r = renderHost(BoundHost);
    await flush(r.fixture);
    const select = r.fixture.debugElement.query(By.directive(ForSelect)).injector.get(ForSelect);
    r.instance.compareWith.mockClear();

    select.activate(unsetInput<string>());
    await flush(r.fixture);

    expect(r.instance.value()).toEqual(['apple']);
    expect(r.instance.compareWith.mock.calls.flat().some(isUnset)).toBe(false);
  });
});
