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

import {
  isUnset,
  LiveAnnouncer,
  unsetInput,
  type VetoableEvent,
  type VetoableNativeEvent,
} from 'forty-cdk/core';
import {
  afterEachOverlayCleanup,
  flush,
  flushPositioning,
  renderHost,
  type RenderResult,
  withScrollIntoViewStub,
} from '../../src/test-utils';
import {
  assertDataStateContract,
  assertDismissibleLayerContract,
  assertFormControlContract,
  assertNativeSubmissionContract,
  assertOverlayTriggerAriaContract,
  type FormControlMountResult,
  type NativeSubmissionHost,
} from '../../src/test-utils/contract';
import { ForFieldset } from 'forty-cdk/fieldset';
import { ForField, ForFieldDescription, ForFieldError, ForLabel } from 'forty-cdk/field';
import { ForDialog } from 'forty-cdk/dialog';
import { pressKey, pressWithMouse } from 'forty-cdk/testing';
import { ForCombobox } from './combobox';
import { ForComboboxVirtualized } from './combobox-virtualized';
import { ForComboboxAnchor } from './combobox-anchor';
import { ForComboboxChip } from './combobox-chip';
import { ForComboboxChipRemove } from './combobox-chip-remove';
import { ForComboboxChips } from './combobox-chips';
import { ForComboboxClear } from './combobox-clear';
import { ForComboboxContent } from './combobox-content';
import { provideForComboboxDefaults } from 'forty-cdk/defaults';
import { ForComboboxEmpty } from './combobox-empty';
import { ForComboboxGroup } from './combobox-group';
import { ForComboboxGroupLabel } from './combobox-group-label';
import { ForComboboxIndicator } from './combobox-indicator';
import { ForComboboxInput } from './combobox-input';
import { ForComboboxList } from './combobox-list';
import { FOR_COMBOBOX_OPTION, ForComboboxOption } from './combobox-option';
import { ForComboboxTrigger } from './combobox-trigger';
import { ForComboboxSeparator } from './combobox-separator';
import { ForComboboxStatus } from './combobox-status';

const BASE_IMPORTS = [ForCombobox, ForComboboxInput, ForComboboxContent, ForComboboxOption];
const MULTI_IMPORTS = [
  ForCombobox,
  ForComboboxInput,
  ForComboboxContent,
  ForComboboxOption,
  ForComboboxChips,
  ForComboboxChip,
  ForComboboxChipRemove,
];

interface FruitItem {
  readonly id: string;
  readonly label: string;
  readonly disabled?: boolean;
}

const FRUITS: readonly FruitItem[] = [
  { id: 'apple', label: 'Apple' },
  { id: 'apricot', label: 'Apricot' },
  { id: 'banana', label: 'Banana' },
  { id: 'cherry', label: 'Cherry', disabled: true },
  { id: 'date', label: 'Date' },
];

@Component({
  imports: BASE_IMPORTS,
  template: `
    <div
      forCombobox
      [(query)]="query"
      [(value)]="value"
      [(open)]="open"
      [autocompleteMode]="autocompleteMode()"
      [autoHighlight]="autoHighlight()"
      [openOnFocus]="openOnFocus()"
      [openOnQuery]="openOnQuery()"
      [commitOnSelect]="commitOnSelect()"
      [clearOnQueryChange]="clearOnQueryChange()"
      [disabled]="disabled()"
      [readonly]="readonly()"
    >
      <input forComboboxInput />
      @if (open()) {
        <div forComboboxContent>
          @for (it of filtered(); track it.id) {
            <div
              [attr.data-test-id]="it.id"
              forComboboxOption
              [value]="it.id"
              [label]="it.label"
              [disabled]="!!it.disabled"
            >
              {{ it.label }}
            </div>
          }
        </div>
      }
    </div>
  `,
})
class ComboboxHost {
  readonly query = signal('');
  readonly value = signal<readonly string[]>([]);
  readonly open = signal(false);
  readonly autocompleteMode = signal<'none' | 'list' | 'inline' | 'both'>('list');
  readonly autoHighlight = signal(true);
  readonly openOnFocus = signal(false);
  readonly openOnQuery = signal(true);
  readonly commitOnSelect = signal(true);
  readonly clearOnQueryChange = signal(false);
  readonly disabled = signal(false);
  readonly readonly = signal(false);

  readonly filtered = computed<readonly FruitItem[]>(() => {
    const q = this.query().toLowerCase();
    if (!q) return FRUITS;
    return FRUITS.filter((it) => it.label.toLowerCase().includes(q));
  });
}

@Component({
  imports: [ForCombobox, ForComboboxInput],
  template: `
    <div
      forCombobox
      [disabled]="disabled()"
      [required]="required()"
      [invalid]="invalid()"
      [pending]="pending()"
      [touched]="touched()"
      [dirty]="dirty()"
    >
      <input forComboboxInput />
    </div>
  `,
})
class ComboboxFormControlHost {
  readonly disabled = signal(false);
  readonly required = signal(false);
  readonly invalid = signal(false);
  readonly pending = signal(false);
  readonly touched = signal(false);
  readonly dirty = signal(false);
}

@Component({
  imports: [ForCombobox, ForComboboxTrigger],
  template: `
    <div
      forCombobox
      [disabled]="disabled()"
      [readonly]="readonly()"
      [required]="required()"
      [invalid]="invalid()"
      [pending]="pending()"
      [touched]="touched()"
      [dirty]="dirty()"
    >
      <button forComboboxTrigger>Pick</button>
    </div>
  `,
})
class ComboboxPickerFormControlHost {
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly required = signal(false);
  readonly invalid = signal(false);
  readonly pending = signal(false);
  readonly touched = signal(false);
  readonly dirty = signal(false);
}

function getOption(testId: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`[data-test-id="${testId}"]`);
  if (!el) {
    throw new Error(`Option [data-test-id="${testId}"] not found in DOM.`);
  }
  return el;
}

function getInput(): HTMLInputElement {
  return document.querySelector<HTMLInputElement>('[forComboboxInput]')!;
}

@Component({
  imports: BASE_IMPORTS,
  template: `
    <div
      forCombobox
      [(open)]="open"
      [dismissible]="dismissible()"
      ariaLabel="t"
      (escapeKeyDown)="onEscape($event)"
      (pointerDownOutside)="onPointer($event)"
      (focusOutside)="onFocus($event)"
      (interactOutside)="onInteract($event)"
    >
      <input forComboboxInput />
      @if (open()) {
        <div forComboboxContent>
          <div forComboboxOption value="a" label="A">A</div>
        </div>
      }
    </div>
  `,
})
class DismissibleContractHost {
  readonly open = signal(false);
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

/** Moves the clock past the pointer-suppression window a programmatic scroll opened. */
function elapsePointerSuppression(): void {
  const later = Date.now() + 1000;
  vi.spyOn(Date, 'now').mockImplementation(() => later);
}

/** Simulates the user typing into an input — sets value, caret, fires `input`. */
function typeInto(input: HTMLInputElement, text: string): void {
  input.value = text;
  input.setSelectionRange(text.length, text.length);
  input.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: text }));
}

@Component({
  imports: [ForFieldset, ForCombobox, ForComboboxInput],
  template: `
    <form>
      <div forFieldset [disabled]="fieldsetDisabled()">
        <div
          forCombobox
          name="fruit"
          [required]="required()"
          [(value)]="value"
          [itemToFormValue]="toId"
        >
          <input forComboboxInput aria-label="Fruit" />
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

describe('ForCombobox', () => {
  assertNativeSubmissionContract(NativeSubmissionFixture, {
    entries: [['fruit', 'apple']],
  });

  describe('focus (focus-on-error)', () => {
    it('moves focus to the input, not the wrapper host', async () => {
      const { el, fixture, flush } = renderHost(ComboboxHost);
      await flush();
      const combobox = fixture.debugElement
        .query(By.directive(ForCombobox))
        .injector.get(ForCombobox);
      combobox.focus();
      expect(document.activeElement).toBe(el.querySelector('[forComboboxInput]'));
    });
  });

  afterEachOverlayCleanup();

  assertDataStateContract({
    vocabulary: ['closed', 'open'],
    mount: () => {
      const r = renderHost(ComboboxHost);
      return {
        pieces: () => ({
          root: r.query<HTMLElement>('[forCombobox]'),
          input: r.query<HTMLElement>('[forComboboxInput]'),
          content: document.querySelector<HTMLElement>('[forComboboxContent]'),
        }),
        setState: (state) => r.instance.open.set(state === 'open'),
        flush: r.flush,
      };
    },
  });

  describe('portal cleanup', () => {
    it('removes the portaled content from document.body on close', async () => {
      // Issue #89 reproduction. Combobox previously called `injectPortal()`
      // explicitly *and* let `injectFloating` portal again, doubling the
      // destroy hook. The fix removes the explicit call; this test guards
      // against regressions on either side.
      const r = renderHost(ComboboxHost);

      r.instance.open.set(true);
      await flush(r.fixture);
      expect(document.querySelectorAll('[forComboboxContent]')).toHaveLength(1);

      r.instance.open.set(false);
      await flush(r.fixture);
      expect(document.querySelectorAll('[forComboboxContent]')).toHaveLength(0);
    });
  });

  describe('a11y baseline', () => {
    it('wires the combobox role + aria-autocomplete on the input and listbox on the surface', async () => {
      const r = renderHost(ComboboxHost);
      const input = getInput();
      expect(input.getAttribute('role')).toBe('combobox');
      expect(input.getAttribute('aria-autocomplete')).toBe('list');

      r.instance.open.set(true);
      await flush(r.fixture);

      const content = document.querySelector<HTMLElement>('[forComboboxContent]')!;
      expect(content.getAttribute('role')).toBe('listbox');
    });

    it('drops aria-controls when the listbox closes', async () => {
      const r = renderHost(ComboboxHost);
      const input = getInput();

      r.instance.open.set(true);
      await flush(r.fixture);
      expect(input.hasAttribute('aria-controls')).toBe(true);

      r.instance.open.set(false);
      await flush(r.fixture);
      expect(input.hasAttribute('aria-controls')).toBe(false);
    });

    it('options carry role=option', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.value.set(['banana']);
      r.instance.open.set(true);
      await flush(r.fixture);

      expect(getOption('apple').getAttribute('role')).toBe('option');
      expect(getOption('banana').getAttribute('role')).toBe('option');
    });

    it('reflects data-readonly on the root while read-only, and clears it', async () => {
      const r = renderHost(ComboboxHost);
      const root = r.query<HTMLElement>('[forCombobox]')!;
      expect(root.hasAttribute('data-readonly')).toBe(false);

      r.instance.readonly.set(true);
      await flush(r.fixture);
      expect(root.getAttribute('data-readonly')).toBe('');

      r.instance.readonly.set(false);
      await flush(r.fixture);
      expect(root.hasAttribute('data-readonly')).toBe(false);
    });

    it('portals the listbox content directly under document.body', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const content = document.querySelector<HTMLElement>('[forComboboxContent]')!;
      expect(content.parentElement).toBe(document.body);
    });
  });

  describe('open behavior', () => {
    it('opens on ArrowDown and seeds activedescendant to first enabled', async () => {
      const r = renderHost(ComboboxHost);
      const input = getInput();
      input.focus();
      pressKey(input, 'ArrowDown');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      const apple = getOption('apple');
      expect(input.getAttribute('aria-activedescendant')).toBe(apple.id);
      expect(apple.getAttribute('aria-selected')).toBe('true');
    });

    it('opens on ArrowUp and seeds activedescendant to last enabled', async () => {
      const r = renderHost(ComboboxHost);
      const input = getInput();
      pressKey(input, 'ArrowUp');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      const date = getOption('date');
      expect(input.getAttribute('aria-activedescendant')).toBe(date.id);
    });

    it('opens on query change when openOnQuery is on (default)', async () => {
      const r = renderHost(ComboboxHost);
      const input = getInput();
      typeInto(input, 'a');
      await flush(r.fixture);
      expect(r.instance.open()).toBe(true);
    });

    it('does NOT open on query change when openOnQuery is off', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.openOnQuery.set(false);
      await flush(r.fixture);
      const input = getInput();
      typeInto(input, 'a');
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);
    });

    it('does NOT open on focus by default', async () => {
      const r = renderHost(ComboboxHost);
      const input = getInput();
      input.focus();
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);
    });

    it('opens on focus when openOnFocus is on', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.openOnFocus.set(true);
      await flush(r.fixture);
      const input = getInput();
      input.focus();
      input.dispatchEvent(new FocusEvent('focus'));
      await flush(r.fixture);
      expect(r.instance.open()).toBe(true);
    });

    it('does nothing when disabled', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.disabled.set(true);
      await flush(r.fixture);
      const input = getInput();
      pressKey(input, 'ArrowDown');
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);
      expect(input.getAttribute('data-disabled')).toBe('');
    });
  });

  describe('keyboard navigation', () => {
    it('ArrowDown / ArrowUp move activedescendant, skipping disabled options', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getInput();
      input.focus();

      // Auto-highlight has set apple. ArrowDown → apricot.
      pressKey(input, 'ArrowDown');
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('apricot').id);

      // ArrowDown → banana.
      pressKey(input, 'ArrowDown');
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('banana').id);

      // ArrowDown → date (cherry is disabled).
      pressKey(input, 'ArrowDown');
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('date').id);

      // ArrowDown wraps with loop=true → apple.
      pressKey(input, 'ArrowDown');
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('apple').id);

      // ArrowUp wraps backward → date.
      pressKey(input, 'ArrowUp');
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('date').id);
    });

    it('reads the loop default from provideForComboboxDefaults when no [loop] is bound', async () => {
      @Component({
        imports: BASE_IMPORTS,
        providers: [provideForComboboxDefaults({ loop: false })],
        template: `
          <div forCombobox [(open)]="open">
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent>
                <div data-test-id="apple" forComboboxOption value="apple">Apple</div>
                <div data-test-id="banana" forComboboxOption value="banana">Banana</div>
              </div>
            }
          </div>
        `,
      })
      class ScopedLoopHost {
        readonly open = signal(true);
      }

      const r = renderHost(ScopedLoopHost);
      await flush(r.fixture);
      const input = getInput();
      input.focus();

      pressKey(input, 'ArrowDown');
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('banana').id);

      pressKey(input, 'ArrowDown');
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('banana').id);
    });

    it('reflects data-highlighted on the option that is the activedescendant', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const input = getInput();
      input.focus();

      const apple = getOption('apple');
      const apricot = getOption('apricot');

      // auto-highlight defaults to first enabled (apple)
      expect(apple.getAttribute('data-highlighted')).toBe('');
      expect(apricot.hasAttribute('data-highlighted')).toBe(false);

      pressKey(input, 'ArrowDown');
      await flush(r.fixture);

      expect(apricot.getAttribute('data-highlighted')).toBe('');
      expect(apple.hasAttribute('data-highlighted')).toBe(false);
    });

    it('Home / End jump to first / last enabled', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const input = getInput();

      pressKey(input, 'End');
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('date').id);

      pressKey(input, 'Home');
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('apple').id);
    });

    it('PageDown / PageUp jump to last / first enabled', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const input = getInput();

      pressKey(input, 'PageDown');
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('date').id);

      pressKey(input, 'PageUp');
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('apple').id);
    });

    it('Enter activates the activedescendant: commits value + label and closes', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getInput();
      input.focus();
      // Apple is auto-highlighted. ArrowDown → apricot.
      pressKey(input, 'ArrowDown');
      await flush(r.fixture);

      pressKey(input, 'Enter');
      await flush(r.fixture);

      expect(r.instance.value()).toEqual(['apricot']);
      expect(r.instance.query()).toBe('Apricot');
      expect(r.instance.open()).toBe(false);
    });

    it('Tab closes the listbox without preventing default', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const input = getInput();
      const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      input.dispatchEvent(event);
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);
      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('Escape', () => {
    it('closes the listbox when open; focus stays in input', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getInput();
      input.focus();
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(document.activeElement).toBe(input);
    });

    it('emits (escapeKeyDown) with the native event before closing', async () => {
      @Component({
        imports: [ForCombobox, ForComboboxInput, ForComboboxContent],
        template: `
          <div forCombobox [(open)]="open" (escapeKeyDown)="captured.push($event)" ariaLabel="t">
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent></div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(true);
        readonly captured: VetoableNativeEvent<KeyboardEvent>[] = [];
      }

      const r = renderHost(Host);
      await flush(r.fixture);
      const input = getInput();
      input.focus();
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await flush(r.fixture);

      expect(r.instance.captured).toHaveLength(1);
      expect(r.instance.captured[0]?.event.key).toBe('Escape');
      expect(r.instance.open()).toBe(false);
    });

    it('keeps open when (escapeKeyDown) is preventDefault-ed', async () => {
      @Component({
        imports: [ForCombobox, ForComboboxInput, ForComboboxContent],
        template: `
          <div forCombobox [(open)]="open" (escapeKeyDown)="$event.preventDefault()" ariaLabel="t">
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent></div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(true);
      }

      const r = renderHost(Host);
      await flush(r.fixture);
      const input = getInput();
      input.focus();
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
    });

    it('closes and returns focus to the input on Escape from the focused surface', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getInput();
      const content = document.querySelector<HTMLElement>('[forComboboxContent]')!;
      content.focus();
      expect(document.activeElement).toBe(content);

      content.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(document.activeElement).toBe(input);
    });

    it('keeps open and leaves focus on the surface when surface Escape is vetoed', async () => {
      @Component({
        imports: [ForCombobox, ForComboboxInput, ForComboboxContent],
        template: `
          <div forCombobox [(open)]="open" (escapeKeyDown)="$event.preventDefault()" ariaLabel="t">
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent></div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(true);
      }

      const r = renderHost(Host);
      await flush(r.fixture);
      const content = document.querySelector<HTMLElement>('[forComboboxContent]')!;
      content.focus();
      content.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(document.activeElement).toBe(content);
    });

    it('emits (escapeKeyDown) exactly once from the input, even when vetoed', async () => {
      @Component({
        imports: [ForCombobox, ForComboboxInput, ForComboboxContent],
        template: `
          <div forCombobox [(open)]="open" (escapeKeyDown)="onEscape($event)" ariaLabel="t">
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent></div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(true);
        count = 0;
        onEscape(event: VetoableNativeEvent<KeyboardEvent>): void {
          this.count++;
          event.preventDefault();
        }
      }

      const r = renderHost(Host);
      await flush(r.fixture);
      const input = getInput();
      input.focus();
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await flush(r.fixture);

      expect(r.instance.count).toBe(1);
      expect(r.instance.open()).toBe(true);
    });

    it('surface Escape closes the combobox, not the surrounding dialog; a second Escape closes the dialog', async () => {
      @Component({
        imports: [ForDialog, ForCombobox, ForComboboxInput, ForComboboxContent],
        template: `
          @if (dialogOpen()) {
            <div forDialog ariaLabel="dlg" (dismiss)="dialogOpen.set(false)">
              <div forCombobox [(open)]="open" ariaLabel="cb">
                <input forComboboxInput />
                @if (open()) {
                  <div forComboboxContent></div>
                }
              </div>
            </div>
          }
        `,
      })
      class Host {
        readonly dialogOpen = signal(true);
        readonly open = signal(false);
      }

      const r = renderHost(Host);
      await flush(r.fixture);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getInput();
      const content = document.querySelector<HTMLElement>('[forComboboxContent]')!;
      content.focus();
      content.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(r.instance.dialogOpen()).toBe(true);
      expect(document.activeElement).toBe(input);

      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      await flush(r.fixture);

      expect(r.instance.dialogOpen()).toBe(false);
    });
  });

  describe('outside dismissal', () => {
    it('closes on pointer-down outside both input and content', async () => {
      const r = renderHost(ComboboxHost);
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

    it('does NOT close when pointer-down lands on the input (exempt)', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getInput();
      const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'target', { value: input, configurable: true });
      Object.defineProperty(event, 'composedPath', { value: () => [input], configurable: true });
      document.dispatchEvent(event);
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
    });
  });

  assertFormControlContract(
    () => {
      const r = renderHost(ComboboxFormControlHost);
      const result: FormControlMountResult = {
        control: r.query<HTMLInputElement>('[forComboboxInput]')!,
        stateHost: r.query<HTMLElement>('[forCombobox]')!,
        flush: r.flush,
        setFlag: (flag, value) => {
          switch (flag) {
            case 'disabled':
              r.instance.disabled.set(value);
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
    { flags: ['disabled', 'required', 'invalid', 'pending', 'touched', 'dirty'], label: 'input' },
  );

  assertFormControlContract(
    () => {
      const r = renderHost(ComboboxPickerFormControlHost);
      const result: FormControlMountResult = {
        control: r.query<HTMLButtonElement>('[forComboboxTrigger]')!,
        stateHost: r.query<HTMLElement>('[forCombobox]')!,
        flush: r.flush,
        setFlag: (flag, value) => {
          switch (flag) {
            case 'disabled':
              r.instance.disabled.set(value);
              return;
            case 'readonly':
              r.instance.readonly.set(value);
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
    {
      flags: ['disabled', 'readonly', 'required', 'invalid', 'pending', 'touched', 'dirty'],
      label: 'picker',
    },
  );

  assertOverlayTriggerAriaContract(
    {
      mount: async () => {
        const r = renderHost(ComboboxHost);
        await flush(r.fixture);
        return {
          trigger: getInput(),
          flush: () => flush(r.fixture),
          open: () => r.instance.open.set(true),
          surface: () => document.querySelector<HTMLElement>('[forComboboxContent]')!,
        };
      },
    },
    { haspopup: 'listbox' },
  );

  // Combobox was excluded from this contract on the grounds that its Escape is
  // the editable input's own `keydown` listener, so a `document`-dispatched
  // Escape never reached it. That stopped being true: `[forComboboxContent]`
  // hands the layer an `emitEscapeKeyDown` fallback for presses that land on
  // the surface rather than the input, and `ForCombobox.emitEscapeKeyDown`
  // owns the same emit-then-close decision on both channels — so the contract
  // holds verbatim, and the exclusion was covering a reachable layer
  // ([#1655](https://github.com/tutkli/forty-cdk/issues/1655)). The
  // input-dispatched cases stay in `describe('Escape')`: focus staying in the
  // input, and returning to it from the focused surface, are APG combobox
  // claims the contract does not make.
  assertDismissibleLayerContract({
    mount: async (options = {}) => {
      const r = renderHost(DismissibleContractHost);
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
        surface: () => document.querySelector<HTMLElement>('[forComboboxContent]')!,
        pointerOutsideCount: () => r.instance.pCount,
        focusOutsideCount: () => r.instance.fCount,
        interactOutsideCount: () => r.instance.iCount,
      };
    },
  });

  describe('touched contract', () => {
    @Component({
      imports: [ForCombobox, ForComboboxInput],
      template: `
        <div
          forCombobox
          (touch)="touches.set(touches() + 1)"
          (touchedChange)="touchedChanges.push($event)"
        >
          <input forComboboxInput />
        </div>
      `,
    })
    class TouchOutputHost {
      readonly touches = signal(0);
      readonly touchedChanges: boolean[] = [];
    }

    @Component({
      imports: BASE_IMPORTS,
      template: `
        <div forCombobox [(open)]="open" (touch)="touches.set(touches() + 1)">
          <input forComboboxInput />
          @if (open()) {
            <div forComboboxContent>
              <div forComboboxOption value="apple" label="Apple">Apple</div>
            </div>
          }
        </div>
      `,
    })
    class OutsideDismissTouchHost {
      readonly open = signal(false);
      readonly touches = signal(0);
    }

    it('emits touch when an outside pointer-down dismisses the listbox', async () => {
      const r = renderHost(OutsideDismissTouchHost);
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
        expect(r.instance.touches()).toBe(1);
      } finally {
        outside.remove();
      }
    });

    it('emits touch when focus leaves the combobox entirely', async () => {
      const { el, fixture, flush } = renderHost(TouchOutputHost);
      const input = el.querySelector('[forComboboxInput]')!;
      const outside = document.createElement('button');
      document.body.appendChild(outside);
      try {
        input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }));
        await flush();
        expect(fixture.componentInstance.touches()).toBe(1);
        expect(fixture.componentInstance.touchedChanges).toEqual([true]);
      } finally {
        outside.remove();
      }
    });

    it('does not emit touch when focus stays on the input', async () => {
      const { el, fixture, flush } = renderHost(TouchOutputHost);
      const input = el.querySelector('[forComboboxInput]')!;
      input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: input }));
      await flush();
      expect(fixture.componentInstance.touches()).toBe(0);
      expect(fixture.componentInstance.touchedChanges).toEqual([]);
    });

    it('emits touch on every focus leave, not only the first (no once-guard)', async () => {
      const { el, fixture, flush } = renderHost(TouchOutputHost);
      const input = el.querySelector('[forComboboxInput]')!;
      const outside = document.createElement('button');
      document.body.appendChild(outside);
      try {
        input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }));
        await flush();
        input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }));
        await flush();

        expect(fixture.componentInstance.touches()).toBe(2);
        expect(fixture.componentInstance.touchedChanges).toEqual([true]);
      } finally {
        outside.remove();
      }
    });
  });

  describe('selection (click)', () => {
    it('clicking an option commits value + label and closes', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('banana').click();
      await flush(r.fixture);

      expect(r.instance.value()).toEqual(['banana']);
      expect(r.instance.query()).toBe('Banana');
      expect(r.instance.open()).toBe(false);
    });

    it('clicking a disabled option is a no-op', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('cherry').click();
      await flush(r.fixture);

      expect(r.instance.value()).toEqual([]);
      expect(r.instance.open()).toBe(true);
    });

    it('does not commit label when commitOnSelect is off', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.commitOnSelect.set(false);
      // Query starts empty so the consumer's filter keeps all options
      // rendered; we then assert that activation doesn't overwrite query.
      r.instance.open.set(true);
      await flush(r.fixture);

      // Manually set query *after* the listbox is open and options are
      // registered, so we can assert the post-click value.
      r.instance.query.set('typed');
      await flush(r.fixture);

      // The consumer's filter (`label.toLowerCase().includes(q)`) drops
      // banana once query is 'typed'. Re-clear so banana stays in DOM.
      r.instance.query.set('an');
      await flush(r.fixture);

      getOption('banana').click();
      await flush(r.fixture);

      expect(r.instance.value()).toEqual(['banana']);
      // commitOnSelect=false: query is unchanged by activation.
      expect(r.instance.query()).toBe('an');
    });

    it('hover (pointermove) updates the activedescendant', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      elapsePointerSuppression();

      const banana = getOption('banana');
      banana.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
      await flush(r.fixture);
      expect(getInput().getAttribute('aria-activedescendant')).toBe(banana.id);
    });

    it('keyboard navigation suppresses a hover synthesized by the scroll under a stationary cursor', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getInput();
      pressKey(input, 'ArrowDown');
      getOption('banana').dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
      await flush(r.fixture);

      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('apricot').id);
      expect(getOption('banana').hasAttribute('data-highlighted')).toBe(false);
    });

    it('the auto-highlight seed scroll on open suppresses a hover synthesized under a stationary cursor (#2146)', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('banana').dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
      await flush(r.fixture);

      expect(getInput().getAttribute('aria-activedescendant')).toBe(getOption('apple').id);
      expect(getOption('banana').hasAttribute('data-highlighted')).toBe(false);
    });

    it('the seed scroll after a query re-seeds the highlight suppresses a synthesized hover (#2146)', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flushPositioning(r.fixture);
      elapsePointerSuppression();

      const input = getInput();
      input.focus();
      getOption('banana').dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('banana').id);

      typeInto(input, 'ap');
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('apple').id);

      getOption('apricot').dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('apple').id);
    });

    it('the open-time reveal re-opens the suppression window after the content positions (#2146)', async () => {
      let now = Date.now();
      vi.spyOn(Date, 'now').mockImplementation(() => now);
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      r.fixture.detectChanges();

      now += 1000;
      await flushPositioning(r.fixture);

      getOption('banana').dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
      await flush(r.fixture);
      expect(getInput().getAttribute('aria-activedescendant')).toBe(getOption('apple').id);
    });
  });

  describe('typing + filtering', () => {
    it('typing updates query and the consumer-filtered list', async () => {
      const r = renderHost(ComboboxHost);
      const input = getInput();
      input.focus();
      typeInto(input, 'ap');
      await flush(r.fixture);

      expect(r.instance.query()).toBe('ap');
      expect(r.instance.open()).toBe(true);
      // Filter narrowed to apple + apricot.
      expect(document.querySelector('[data-test-id="apple"]')).not.toBeNull();
      expect(document.querySelector('[data-test-id="apricot"]')).not.toBeNull();
      expect(document.querySelector('[data-test-id="banana"]')).toBeNull();
      // First match auto-highlighted.
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('apple').id);
    });

    it('clearOnQueryChange clears value when query changes', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.value.set(['banana']);
      r.instance.clearOnQueryChange.set(true);
      await flush(r.fixture);

      const input = getInput();
      input.focus();
      typeInto(input, 'a');
      await flush(r.fixture);
      expect(r.instance.value()).toEqual([]);
    });

    it('value survives query edits when clearOnQueryChange is off (default)', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.value.set(['banana']);
      await flush(r.fixture);

      const input = getInput();
      input.focus();
      typeInto(input, 'a');
      await flush(r.fixture);
      expect(r.instance.value()).toEqual(['banana']);
    });

    it('re-seeds the activedescendant when the active option is filtered out of the registry', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getInput();
      pressKey(input, 'ArrowDown');
      pressKey(input, 'ArrowDown');
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('banana').id);

      typeInto(input, 'ap');
      await flush(r.fixture);

      expect(document.querySelector('[data-test-id="banana"]')).toBeNull();
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('apple').id);
    });
  });

  describe('inline autocomplete', () => {
    it('appends the rest of the first match into the input as selected text', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.autocompleteMode.set('both');
      // Pre-warm options cache so inline can resolve from the snapshot.
      r.instance.open.set(true);
      await flush(r.fixture);
      r.instance.open.set(false);
      await flush(r.fixture);

      const input = getInput();
      input.focus();
      typeInto(input, 'ap');
      await flush(r.fixture);

      expect(input.value).toBe('Apple');
      expect(input.selectionStart).toBe(2);
      expect(input.selectionEnd).toBe(5);
    });

    it('skips inline completion on Backspace so the user can shorten the query', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.autocompleteMode.set('both');
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getInput();
      input.focus();
      typeInto(input, 'ap');
      await flush(r.fixture);
      // Apple is now in the input with selection 2..5.

      // Simulate Backspace deleting the selection.
      input.value = 'ap';
      input.setSelectionRange(2, 2);
      input.dispatchEvent(new InputEvent('input', { inputType: 'deleteContentBackward' }));
      await flush(r.fixture);

      // Should NOT have re-completed.
      expect(input.value).toBe('ap');
      expect(r.instance.query()).toBe('ap');
    });
  });

  describe('IME composition', () => {
    it('does not update the query or rewrite the value while composing', async () => {
      const r = renderHost(ComboboxHost);
      const input = getInput();
      input.focus();

      input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      input.value = 'り';
      input.setSelectionRange(1, 1);
      input.dispatchEvent(
        new InputEvent('input', { inputType: 'insertCompositionText', isComposing: true }),
      );
      await flush(r.fixture);

      expect(input.value).toBe('り');
      expect(r.instance.query()).toBe('');
    });

    it('syncs the query once on compositionend', async () => {
      const r = renderHost(ComboboxHost);
      const input = getInput();
      input.focus();

      input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      input.value = 'りんご';
      input.setSelectionRange(3, 3);
      input.dispatchEvent(
        new InputEvent('input', { inputType: 'insertCompositionText', isComposing: true }),
      );
      await flush(r.fixture);
      expect(r.instance.query()).toBe('');

      input.dispatchEvent(
        new CompositionEvent('compositionend', { bubbles: true, data: 'りんご' }),
      );
      await flush(r.fixture);
      expect(r.instance.query()).toBe('りんご');
    });

    it('skips inline completion when the input event is still composing', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.autocompleteMode.set('both');
      r.instance.open.set(true);
      await flush(r.fixture);
      r.instance.open.set(false);
      await flush(r.fixture);

      const input = getInput();
      input.focus();
      input.value = 'ap';
      input.setSelectionRange(2, 2);
      input.dispatchEvent(
        new InputEvent('input', { inputType: 'insertCompositionText', isComposing: true }),
      );
      await flush(r.fixture);

      expect(input.value).toBe('ap');
    });
  });

  describe('autoHighlight', () => {
    it('does not seed activedescendant when autoHighlight is off', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.autoHighlight.set(false);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getInput();
      expect(input.getAttribute('aria-activedescendant')).toBeNull();
    });

    it('clears a stale activedescendant on a programmatic query change (#394)', async () => {
      const r = renderHost(ComboboxHost);
      r.instance.autoHighlight.set(false);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getInput();
      input.focus();
      // Arrow down to highlight banana so activedescendant points at it.
      pressKey(input, 'ArrowDown');
      pressKey(input, 'ArrowDown');
      pressKey(input, 'ArrowDown');
      await flush(r.fixture);
      const banana = getOption('banana');
      expect(input.getAttribute('aria-activedescendant')).toBe(banana.id);

      // Consumer's async search writes query directly through the model
      // (not the typing path), filtering banana out. With autoHighlight off
      // nothing reseeds, so the query transition itself must clear the now
      // stale activedescendant.
      r.instance.query.set('apr');
      await flush(r.fixture);

      expect(document.querySelector('[data-test-id="banana"]')).toBeNull();
      expect(input.getAttribute('aria-activedescendant')).toBeNull();
    });

    it('scrolls the auto-highlight-seeded option into view on open (#568)', () =>
      withScrollIntoViewStub(async (stub) => {
        const r = renderHost(ComboboxHost);
        r.instance.open.set(true);
        await flush(r.fixture);

        const apple = getOption('apple');
        expect(getInput().getAttribute('aria-activedescendant')).toBe(apple.id);
        // The seeded option's host is the element scrolled into view.
        expect(stub.mock.contexts).toContain(apple);
      }));

    it('seeds the activedescendant without an unbounded self-cycle (#568)', () =>
      // The auto-highlight decision is a pure derivation in the `#activeId`
      // linkedSignal, so a stable item set must settle without the effect
      // re-running over and over (a self-cycle would scroll the seed on every
      // tick). Guards against a future regression that reintroduces the
      // read-and-write-in-the-same-effect-scope smell.
      withScrollIntoViewStub(async (stub) => {
        const r = renderHost(ComboboxHost);
        r.instance.open.set(true);
        await flushPositioning(r.fixture);

        const apple = getOption('apple');
        expect(getInput().getAttribute('aria-activedescendant')).toBe(apple.id);
        const afterOpen = stub.mock.calls.length;
        expect(afterOpen).toBeLessThanOrEqual(2);

        // A flush with nothing changed must not re-seed or re-scroll.
        await flush(r.fixture);
        expect(stub.mock.calls.length).toBe(afterOpen);
        expect(getInput().getAttribute('aria-activedescendant')).toBe(apple.id);
      }));

    describe('append vs filter scroll-into-view (#931)', () => {
      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div forCombobox [(query)]="query" [(open)]="open" [autoHighlight]="true">
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent>
                @for (it of items(); track it.id) {
                  <div
                    [attr.data-test-id]="it.id"
                    forComboboxOption
                    [value]="it.id"
                    [label]="it.label"
                  >
                    {{ it.label }}
                  </div>
                }
              </div>
            }
          </div>
        `,
      })
      class AppendHost {
        readonly query = signal('');
        readonly open = signal(false);
        readonly items = signal<readonly FruitItem[]>([
          { id: 'apple', label: 'Apple' },
          { id: 'apricot', label: 'Apricot' },
        ]);
      }

      it('does not re-scroll the activedescendant when options are appended, not filtered', () =>
        withScrollIntoViewStub(async (stub) => {
          const r = renderHost(AppendHost);
          r.instance.open.set(true);
          await flushPositioning(r.fixture);

          const apple = getOption('apple');
          expect(getInput().getAttribute('aria-activedescendant')).toBe(apple.id);
          expect(stub.mock.contexts).toContain(apple);
          const afterOpen = stub.mock.calls.length;

          r.instance.items.update((prev) => [...prev, { id: 'banana', label: 'Banana' }]);
          await flush(r.fixture);

          expect(getInput().getAttribute('aria-activedescendant')).toBe(apple.id);
          expect(stub.mock.calls.length).toBe(afterOpen);
        }));

      it('leaves the scroll untouched when an option is hovered and then a page is appended', () =>
        withScrollIntoViewStub(async (stub) => {
          const r = renderHost(AppendHost);
          r.instance.open.set(true);
          await flushPositioning(r.fixture);
          elapsePointerSuppression();

          const apricot = getOption('apricot');
          apricot.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
          await flush(r.fixture);
          expect(getInput().getAttribute('aria-activedescendant')).toBe(apricot.id);
          const afterHover = stub.mock.calls.length;

          r.instance.items.update((prev) => [...prev, { id: 'banana', label: 'Banana' }]);
          await flush(r.fixture);

          expect(getInput().getAttribute('aria-activedescendant')).toBe(apricot.id);
          expect(stub.mock.calls.length).toBe(afterHover);
        }));

      it('scrolls the new seed into view when a filter re-seeds the auto-highlight', () =>
        withScrollIntoViewStub(async (stub) => {
          const r = renderHost(AppendHost);
          r.instance.open.set(true);
          await flush(r.fixture);
          expect(stub.mock.contexts).toContain(getOption('apple'));

          r.instance.query.set('b');
          r.instance.items.set([{ id: 'banana', label: 'Banana' }]);
          await flush(r.fixture);

          const banana = getOption('banana');
          expect(getInput().getAttribute('aria-activedescendant')).toBe(banana.id);
          expect(stub.mock.contexts).toContain(banana);
        }));
    });
  });

  describe('hidden input (form submit)', () => {
    it('mirrors single-mode value into one hidden input', async () => {
      @Component({
        imports: [ForCombobox, ForComboboxInput],
        template: `
          <div forCombobox name="fruit" [(value)]="value">
            <input forComboboxInput />
          </div>
        `,
      })
      class Host {
        readonly value = signal<readonly string[]>(['apple']);
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      const inputs = Array.from(r.el.querySelectorAll<HTMLInputElement>('input[type=hidden]'));
      expect(inputs).toHaveLength(1);
      expect(inputs[0]!.name).toBe('fruit');
      expect(inputs[0]!.value).toBe('apple');
    });

    it('produces no hidden input when value is empty', async () => {
      @Component({
        imports: [ForCombobox, ForComboboxInput],
        template: `
          <div forCombobox name="fruit" [(value)]="value">
            <input forComboboxInput />
          </div>
        `,
      })
      class Host {
        readonly value = signal<readonly string[]>([]);
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      expect(r.el.querySelectorAll('input[type=hidden]')).toHaveLength(0);
    });

    it('mirrors multi-mode value into N hidden inputs', async () => {
      @Component({
        imports: [ForCombobox, ForComboboxInput],
        template: `
          <div forCombobox multiple name="tags" [(value)]="value">
            <input forComboboxInput />
          </div>
        `,
      })
      class Host {
        readonly value = signal<readonly string[]>(['a', 'b', 'c']);
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      const inputs = Array.from(r.el.querySelectorAll<HTMLInputElement>('input[type=hidden]'));
      expect(inputs.map((i) => i.value)).toEqual(['a', 'b', 'c']);
      expect(inputs.every((i) => i.name === 'tags')).toBe(true);
    });
  });

  describe('ForComboboxEmpty', () => {
    it('hides when there are options and shows when filter empties them', async () => {
      @Component({
        imports: [...BASE_IMPORTS, ForComboboxEmpty],
        template: `
          @let q = query().toLowerCase();
          @let filtered = items.filter((it) => it.toLowerCase().includes(q));

          <div forCombobox [(query)]="query" [(open)]="open">
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent>
                @for (it of filtered; track it) {
                  <div [attr.data-test-id]="it" forComboboxOption [value]="it">{{ it }}</div>
                }
                <div forComboboxEmpty data-test-id="empty">No matches.</div>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly query = signal('');
        readonly open = signal(true);
        readonly items = ['Apple', 'Banana'];
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      const empty = document.querySelector<HTMLElement>('[data-test-id="empty"]')!;
      expect(empty.hasAttribute('hidden')).toBe(true);

      r.instance.query.set('zzz');
      await flush(r.fixture);
      expect(empty.hasAttribute('hidden')).toBe(false);
      expect(empty.hasAttribute('role')).toBe(false);
      expect(empty.hasAttribute('aria-live')).toBe(false);
    });

    it('announces the message each time it appears and each time its text changes', async () => {
      @Component({
        imports: [...BASE_IMPORTS, ForComboboxEmpty],
        template: `
          @let filtered = items.filter((it) => it.toLowerCase().includes(query()));

          <div forCombobox [(query)]="query" [(open)]="open">
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent>
                @for (it of filtered; track it) {
                  <div forComboboxOption [value]="it">{{ it }}</div>
                }
                <div forComboboxEmpty>
                  No matches for <b>{{ query() }}</b>
                </div>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly query = signal('');
        readonly open = signal(true);
        readonly items = ['Apple', 'Banana'];
      }

      const r = renderHost(Host);
      const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce');
      const search = async (query: string): Promise<void> => {
        r.instance.query.set(query);
        await flush(r.fixture);
      };
      await flush(r.fixture);
      expect(announce).not.toHaveBeenCalled();

      await search('zz');
      await flush(r.fixture);
      expect(announce.mock.calls).toEqual([['No matches for zz']]);

      await search('zzz');
      expect(announce).toHaveBeenLastCalledWith('No matches for zzz');

      await search('app');
      expect(announce).toHaveBeenCalledTimes(2);

      await search('zzz');
      expect(announce).toHaveBeenCalledTimes(3);
    });

    it('enforces inline display:none while hidden so a consumer display class cannot leak through', async () => {
      @Component({
        imports: [...BASE_IMPORTS, ForComboboxEmpty],
        template: `
          @let q = query().toLowerCase();
          @let filtered = items.filter((it) => it.toLowerCase().includes(q));

          <div forCombobox [(query)]="query" [(open)]="open">
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent>
                @for (it of filtered; track it) {
                  <div [attr.data-test-id]="it" forComboboxOption [value]="it">{{ it }}</div>
                }
                <div forComboboxEmpty data-test-id="empty" class="consumer-flex">No matches.</div>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly query = signal('');
        readonly open = signal(true);
        readonly items = ['Apple', 'Banana'];
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      const empty = document.querySelector<HTMLElement>('[data-test-id="empty"]')!;
      expect(empty.style.display).toBe('none');

      r.instance.query.set('zzz');
      await flush(r.fixture);
      expect(empty.style.display).toBe('');
    });

    it('stays hidden while a virtualized window with results has not rendered (#2146)', async () => {
      @Component({
        imports: [...BASE_IMPORTS, ForComboboxEmpty, ForComboboxVirtualized],
        template: `
          <div forCombobox forComboboxVirtualized [(open)]="open" [totalCount]="total()">
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent>
                @for (index of window(); track index) {
                  <div forComboboxOption [value]="'item-' + index">Item {{ index }}</div>
                }
                <div forComboboxEmpty data-test-id="empty">No matches.</div>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(true);
        readonly total = signal(1000);
        readonly window = signal<readonly number[]>([]);
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      const empty = document.querySelector<HTMLElement>('[data-test-id="empty"]')!;
      expect(empty.hasAttribute('hidden')).toBe(true);
      expect(empty.style.display).toBe('none');

      r.instance.total.set(0);
      await flush(r.fixture);
      expect(empty.hasAttribute('hidden')).toBe(false);
      expect(empty.style.display).toBe('');
    });
  });

  describe('ForComboboxClear', () => {
    it('hides when nothing to clear, shows otherwise, clears on click', async () => {
      @Component({
        imports: [ForCombobox, ForComboboxInput, ForComboboxClear],
        template: `
          <div forCombobox [(value)]="value" [(query)]="query" [(open)]="open">
            <input forComboboxInput />
            <button forComboboxClear data-test-id="clear">×</button>
          </div>
        `,
      })
      class Host {
        readonly value = signal<readonly string[]>([]);
        readonly query = signal('');
        readonly open = signal(false);
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      const clear = r.query<HTMLButtonElement>('[data-test-id="clear"]')!;
      expect(clear.hasAttribute('hidden')).toBe(true);

      r.instance.value.set(['apple']);
      r.instance.query.set('Apple');
      await flush(r.fixture);
      expect(clear.hasAttribute('hidden')).toBe(false);

      clear.click();
      await flush(r.fixture);
      expect(r.instance.value()).toEqual([]);
      expect(r.instance.query()).toBe('');
    });

    it('enforces inline display:none while hidden so a consumer display class cannot leak through', async () => {
      @Component({
        imports: [ForCombobox, ForComboboxInput, ForComboboxClear],
        template: `
          <div forCombobox [(value)]="value" [(query)]="query" [(open)]="open">
            <input forComboboxInput />
            <button forComboboxClear data-test-id="clear" class="consumer-flex">×</button>
          </div>
        `,
      })
      class Host {
        readonly value = signal<readonly string[]>([]);
        readonly query = signal('');
        readonly open = signal(false);
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      const clear = r.query<HTMLButtonElement>('[data-test-id="clear"]')!;
      expect(clear.style.display).toBe('none');

      r.instance.value.set(['apple']);
      r.instance.query.set('Apple');
      await flush(r.fixture);
      expect(clear.style.display).toBe('');
    });

    describe('aria-label (issue #1145 item 7)', () => {
      it('carries the default aria-label "Clear"', async () => {
        @Component({
          imports: [ForCombobox, ForComboboxInput, ForComboboxClear],
          template: `
            <div forCombobox [(open)]="open">
              <input forComboboxInput />
              <button forComboboxClear data-test-id="clear">×</button>
            </div>
          `,
        })
        class Host {
          readonly open = signal(false);
        }

        const r = renderHost(Host);
        await flush(r.fixture);

        expect(r.query<HTMLElement>('[data-test-id="clear"]')!.getAttribute('aria-label')).toBe(
          'Clear',
        );
      });

      it('[ariaLabel] overrides the emitted aria-label', async () => {
        @Component({
          imports: [ForCombobox, ForComboboxInput, ForComboboxClear],
          template: `
            <div forCombobox [(open)]="open">
              <input forComboboxInput />
              <button forComboboxClear data-test-id="clear" ariaLabel="Borrar">×</button>
            </div>
          `,
        })
        class Host {
          readonly open = signal(false);
        }

        const r = renderHost(Host);
        await flush(r.fixture);

        expect(r.query<HTMLElement>('[data-test-id="clear"]')!.getAttribute('aria-label')).toBe(
          'Borrar',
        );
      });

      it('an unbound clear button uses provideForComboboxDefaults({ clearAriaLabel })', async () => {
        @Component({
          imports: [ForCombobox, ForComboboxInput, ForComboboxClear],
          providers: [provideForComboboxDefaults({ clearAriaLabel: 'Vaciar' })],
          template: `
            <div forCombobox [(open)]="open">
              <input forComboboxInput />
              <button forComboboxClear data-test-id="clear">×</button>
            </div>
          `,
        })
        class Host {
          readonly open = signal(false);
        }

        const r = renderHost(Host);
        await flush(r.fixture);

        expect(r.query<HTMLElement>('[data-test-id="clear"]')!.getAttribute('aria-label')).toBe(
          'Vaciar',
        );
      });
    });
  });

  describe('groups & separators', () => {
    it('group exposes role + aria-labelledby pointing to the registered label', async () => {
      @Component({
        imports: [...BASE_IMPORTS, ForComboboxGroup, ForComboboxGroupLabel],
        template: `
          <div forCombobox [(open)]="open">
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent>
                <div forComboboxGroup>
                  <div forComboboxGroupLabel>Fruits</div>
                  <div forComboboxOption value="a">A</div>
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

      const group = document.querySelector<HTMLElement>('[forComboboxGroup]')!;
      const label = document.querySelector<HTMLElement>('[forComboboxGroupLabel]')!;
      expect(group.getAttribute('role')).toBe('group');
      expect(group.getAttribute('aria-labelledby')).toBe(label.id);
    });

    it('separator inside the listbox is presentational and is skipped by navigation', async () => {
      @Component({
        imports: [...BASE_IMPORTS, ForComboboxSeparator],
        template: `
          <div forCombobox [(open)]="open">
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent>
                <div data-test-id="x" forComboboxOption value="x">X</div>
                <div forComboboxSeparator></div>
                <div data-test-id="y" forComboboxOption value="y">Y</div>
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

      const sep = document.querySelector<HTMLElement>('[forComboboxSeparator]')!;
      expect(sep.getAttribute('role')).toBe('none');
      expect(document.querySelector('[role="listbox"] [role="separator"]')).toBeNull();
      expect(sep.hasAttribute('aria-orientation')).toBe(false);
      expect(sep.getAttribute('data-orientation')).toBe('horizontal');

      const input = document.querySelector<HTMLInputElement>('[forComboboxInput]')!;
      input.focus();
      // Auto-highlight has activeId on x. ArrowDown → y (separator is skipped).
      pressKey(input, 'ArrowDown');
      await flush(r.fixture);
      expect(input.getAttribute('aria-activedescendant')).toBe(getOption('y').id);
    });

    it('separator inside the picker list is presentational', async () => {
      @Component({
        imports: [...BASE_IMPORTS, ForComboboxTrigger, ForComboboxList, ForComboboxSeparator],
        template: `
          <div forCombobox [(open)]="open">
            <button forComboboxTrigger>Pick</button>
            @if (open()) {
              <div forComboboxContent>
                <input forComboboxInput />
                <div forComboboxList>
                  <div forComboboxOption value="x">X</div>
                  <div forComboboxSeparator></div>
                  <div forComboboxOption value="y">Y</div>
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

      const list = document.querySelector<HTMLElement>('[forComboboxList]')!;
      const sep = document.querySelector<HTMLElement>('[forComboboxSeparator]')!;
      expect(list.getAttribute('role')).toBe('listbox');
      expect(sep.closest('[role="listbox"]')).toBe(list);
      expect(sep.getAttribute('role')).toBe('none');
      expect(sep.hasAttribute('aria-orientation')).toBe(false);
      expect(document.querySelector('[role="listbox"] [role="separator"]')).toBeNull();
    });

    it('separator reflects orientation to data-orientation only and stays role=none', async () => {
      @Component({
        imports: [ForCombobox, ForComboboxInput, ForComboboxContent, ForComboboxSeparator],
        template: `
          <div forCombobox [(open)]="open">
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent>
                <div data-testid="sep" forComboboxSeparator [orientation]="orientation()"></div>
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

  describe('(queryChange) / (valueChange) / (openChange) contract', () => {
    it('honors consumer writes without re-emitting', async () => {
      let queryEmits = 0;
      let valueEmits = 0;
      let openEmits = 0;

      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div
            forCombobox
            [(query)]="query"
            [(value)]="value"
            [(open)]="open"
            (queryChange)="onQuery($event)"
            (valueChange)="onValue($event)"
            (openChange)="onOpen($event)"
          >
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent>
                <div data-test-id="apple" forComboboxOption value="apple" label="Apple">Apple</div>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly query = signal('');
        readonly value = signal<readonly string[]>([]);
        readonly open = signal(false);
        onQuery(_: string): void {
          queryEmits++;
        }
        onValue(_: readonly string[]): void {
          valueEmits++;
        }
        onOpen(_: boolean): void {
          openEmits++;
        }
      }

      const r = renderHost(Host);

      // Consumer writes — silent.
      r.instance.query.set('typed');
      r.instance.open.set(true);
      await flush(r.fixture);
      expect(queryEmits).toBe(0);
      expect(valueEmits).toBe(0);
      expect(openEmits).toBe(0);

      // Internal transition: clicking apple commits value (null → 'apple'),
      // copies label into query ('typed' → 'Apple'), and closes (true → false).
      getOption('apple').click();
      await flush(r.fixture);

      expect(openEmits).toBe(1);
      expect(queryEmits).toBe(1);
      expect(valueEmits).toBe(1);
    });

    it('does not re-emit valueChange when the already-selected single option is re-activated', async () => {
      let valueEmits = 0;

      @Component({
        imports: BASE_IMPORTS,
        template: `
          <div
            forCombobox
            [(query)]="query"
            [(value)]="value"
            [(open)]="open"
            (valueChange)="onValue()"
          >
            <input forComboboxInput />
            @if (open()) {
              <div forComboboxContent>
                <div data-test-id="apple" forComboboxOption value="apple" label="Apple">Apple</div>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly query = signal('');
        readonly value = signal<readonly string[]>([]);
        readonly open = signal(false);
        onValue(): void {
          valueEmits++;
        }
      }

      const r = renderHost(Host);

      r.instance.open.set(true);
      await flush(r.fixture);
      getOption('apple').click();
      await flush(r.fixture);

      expect(valueEmits).toBe(1);
      expect(r.instance.value()).toEqual(['apple']);
      expect(r.instance.query()).toBe('Apple');
      expect(r.instance.open()).toBe(false);

      r.instance.open.set(true);
      await flush(r.fixture);
      getOption('apple').click();
      await flush(r.fixture);

      expect(valueEmits).toBe(1);
      expect(r.instance.value()).toEqual(['apple']);
      expect(r.instance.query()).toBe('Apple');
      expect(r.instance.open()).toBe(false);
    });
  });

  describe('multi mode', () => {
    /** Multi-mode host that renders chips next to the input. */
    @Component({
      imports: MULTI_IMPORTS,
      template: `
        <div
          forCombobox
          multiple
          [readonly]="readonly()"
          [(query)]="query"
          [(value)]="value"
          [(open)]="open"
        >
          <div forComboboxChips>
            @for (chip of selectedFromCtx(); track chip.value) {
              <span forComboboxChip [value]="chip.value" [attr.data-test-chip]="chip.value">
                {{ chip.label }}
                <button forComboboxChipRemove [attr.data-test-remove]="chip.value">×</button>
              </span>
            }
            <input forComboboxInput />
          </div>
          @if (open()) {
            <div forComboboxContent>
              @for (it of FRUITS; track it.id) {
                <div
                  [attr.data-test-id]="it.id"
                  forComboboxOption
                  [value]="it.id"
                  [label]="it.label"
                  [disabled]="!!it.disabled"
                >
                  {{ it.label }}
                </div>
              }
            </div>
          }
        </div>
      `,
    })
    class MultiHost {
      readonly query = signal('');
      readonly value = signal<readonly string[]>([]);
      readonly open = signal(false);
      readonly readonly = signal(false);
      readonly FRUITS = FRUITS;

      // Mirrors the root's `selected()` so the template can iterate without
      // poking into ctx via a directive ref. Re-derives labels from FRUITS
      // so the chip's resolved label doesn't depend on the option cache
      // having warmed up — the cache test is covered separately.
      readonly selectedFromCtx = computed(() =>
        this.value().map((v) => ({
          value: v,
          label: FRUITS.find((it) => it.id === v)?.label ?? v,
        })),
      );
    }

    function getChip(value: string): HTMLElement {
      return document.querySelector<HTMLElement>(`[data-test-chip="${value}"]`)!;
    }

    function getRemove(value: string): HTMLButtonElement {
      return document.querySelector<HTMLButtonElement>(`[data-test-remove="${value}"]`)!;
    }

    it('click toggles options in/out and the listbox stays open', async () => {
      const r = renderHost(MultiHost);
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

      // Clicking already-selected toggles out.
      getOption('apple').click();
      await flush(r.fixture);
      expect(r.instance.value()).toEqual(['banana']);
      expect(r.instance.open()).toBe(true);
    });

    it('commitOnSelect=true clears query on each activation', async () => {
      const r = renderHost(MultiHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getInput();
      input.focus();
      typeInto(input, 'a');
      await flush(r.fixture);
      expect(r.instance.query()).toBe('a');

      getOption('apple').click();
      await flush(r.fixture);
      expect(r.instance.query()).toBe('');
      // Input DOM value also follows.
      expect(input.value).toBe('');
    });

    it('listbox carries aria-multiselectable=true', async () => {
      const r = renderHost(MultiHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = document.querySelector<HTMLElement>('[forComboboxContent]')!;
      expect(content.getAttribute('aria-multiselectable')).toBe('true');
    });

    it('every selected option carries aria-selected=true (vs. activedescendant in single)', async () => {
      const r = renderHost(MultiHost);
      r.instance.value.set(['apple', 'banana']);
      r.instance.open.set(true);
      await flush(r.fixture);

      // Even though apple is the activedescendant (auto-highlighted first),
      // banana ALSO has aria-selected=true because it's in value.
      expect(getOption('apple').getAttribute('aria-selected')).toBe('true');
      expect(getOption('banana').getAttribute('aria-selected')).toBe('true');
      expect(getOption('apricot').getAttribute('aria-selected')).toBe('false');
    });

    it('chips render a node per selected value', async () => {
      const r = renderHost(MultiHost);
      r.instance.value.set(['apple', 'banana']);
      await flush(r.fixture);

      const rendered = Array.from(document.querySelectorAll('[data-test-chip]')).map((chip) =>
        chip.getAttribute('data-test-chip'),
      );
      expect(rendered).toEqual(['apple', 'banana']);
    });

    it('clicking ChipRemove removes that value and focuses the input', async () => {
      const r = renderHost(MultiHost);
      r.instance.value.set(['apple', 'banana']);
      await flush(r.fixture);

      getRemove('apple').click();
      await flush(r.fixture);

      expect(r.instance.value()).toEqual(['banana']);
      expect(document.activeElement).toBe(getInput());
    });

    describe('chip is inside the dismiss boundary (#1415)', () => {
      it('pointer-down on a chip remove button does not dismiss the open panel', async () => {
        const r = renderHost(MultiHost);
        r.instance.value.set(['apple', 'banana']);
        r.instance.open.set(true);
        await flush(r.fixture);

        const remove = getRemove('apple');
        const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
        Object.defineProperty(event, 'target', { value: remove, configurable: true });
        Object.defineProperty(event, 'composedPath', { value: () => [remove], configurable: true });
        document.dispatchEvent(event);
        await flush(r.fixture);

        expect(r.instance.open()).toBe(true);
      });

      it('pointer-down on a chip body does not dismiss the open panel', async () => {
        const r = renderHost(MultiHost);
        r.instance.value.set(['apple', 'banana']);
        r.instance.open.set(true);
        await flush(r.fixture);

        const chip = getChip('apple');
        const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
        Object.defineProperty(event, 'target', { value: chip, configurable: true });
        Object.defineProperty(event, 'composedPath', { value: () => [chip], configurable: true });
        document.dispatchEvent(event);
        await flush(r.fixture);

        expect(r.instance.open()).toBe(true);
      });

      it('removing a chip via its remove button keeps the panel open', async () => {
        const r = renderHost(MultiHost);
        r.instance.value.set(['apple', 'banana']);
        r.instance.open.set(true);
        await flush(r.fixture);

        const remove = getRemove('apple');
        const down = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
        Object.defineProperty(down, 'target', { value: remove, configurable: true });
        Object.defineProperty(down, 'composedPath', { value: () => [remove], configurable: true });
        document.dispatchEvent(down);
        remove.click();
        await flush(r.fixture);

        expect(r.instance.value()).toEqual(['banana']);
        expect(r.instance.open()).toBe(true);
      });

      it('a genuine outside pointer-down still dismisses in multi mode', async () => {
        const r = renderHost(MultiHost);
        r.instance.value.set(['apple', 'banana']);
        r.instance.open.set(true);
        await flush(r.fixture);

        const outside = document.createElement('button');
        document.body.appendChild(outside);
        const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
        Object.defineProperty(event, 'target', { value: outside, configurable: true });
        Object.defineProperty(event, 'composedPath', {
          value: () => [outside],
          configurable: true,
        });
        document.dispatchEvent(event);
        await flush(r.fixture);

        expect(r.instance.open()).toBe(false);
        outside.remove();
      });
    });

    it('ChipRemove generates aria-label="Remove <label>" derived from the option cache', async () => {
      const r = renderHost(MultiHost);
      // Pre-warm option cache by opening the listbox once.
      r.instance.open.set(true);
      await flush(r.fixture);
      r.instance.open.set(false);
      r.instance.value.set(['apple']);
      await flush(r.fixture);

      const remove = getRemove('apple');
      expect(remove.getAttribute('aria-label')).toBe('Remove Apple');
    });

    describe('Backspace heuristic on empty input', () => {
      it('Backspace on empty input focuses the last chip', async () => {
        const r = renderHost(MultiHost);
        r.instance.value.set(['apple', 'banana']);
        await flush(r.fixture);

        const input = getInput();
        input.focus();
        input.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);

        expect(document.activeElement).toBe(getChip('banana'));
      });

      it('Backspace on the focused chip removes it and falls back to previous chip', async () => {
        const r = renderHost(MultiHost);
        r.instance.value.set(['apple', 'banana']);
        await flush(r.fixture);

        const input = getInput();
        input.focus();
        // First Backspace: focus moves to last chip.
        input.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);
        const banana = document.activeElement as HTMLElement;
        expect(banana.getAttribute('data-test-chip')).toBe('banana');

        // Second Backspace on the chip: removes + focuses previous chip (apple).
        banana.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);

        expect(r.instance.value()).toEqual(['apple']);
        expect(document.activeElement).toBe(getChip('apple'));
      });

      it('Backspace on the first chip removes it and focuses the new first chip', async () => {
        const r = renderHost(MultiHost);
        r.instance.value.set(['apple', 'banana', 'date']);
        await flush(r.fixture);

        const apple = getChip('apple');
        apple.focus();
        apple.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);

        expect(r.instance.value()).toEqual(['banana', 'date']);
        expect(document.activeElement).toBe(getChip('banana'));
      });

      it('Backspace on the only chip removes it and falls back to the input', async () => {
        const r = renderHost(MultiHost);
        r.instance.value.set(['apple']);
        await flush(r.fixture);

        const apple = getChip('apple');
        apple.focus();
        apple.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);

        expect(r.instance.value()).toEqual([]);
        expect(document.activeElement).toBe(getInput());
      });

      it('Backspace falls through to native delete-char while input has text', async () => {
        const r = renderHost(MultiHost);
        r.instance.value.set(['apple']);
        await flush(r.fixture);

        const input = getInput();
        input.focus();
        // Simulate user typed text in the input.
        typeInto(input, 'b');
        await flush(r.fixture);

        // Backspace event with non-empty input doesn't get preventDefault'd,
        // so the chip doesn't take focus.
        const event = new KeyboardEvent('keydown', {
          key: 'Backspace',
          bubbles: true,
          cancelable: true,
        });
        input.dispatchEvent(event);
        await flush(r.fixture);

        expect(event.defaultPrevented).toBe(false);
        expect(document.activeElement).toBe(input);
      });
    });

    describe('chip keyboard navigation', () => {
      it('ArrowLeft / ArrowRight move focus between chips', async () => {
        const r = renderHost(MultiHost);
        r.instance.value.set(['apple', 'banana', 'date']);
        await flush(r.fixture);

        const banana = getChip('banana');
        banana.focus();

        banana.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);
        expect(document.activeElement).toBe(getChip('apple'));

        getChip('apple').dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);
        expect(document.activeElement).toBe(getChip('banana'));
      });

      it('ArrowRight on the last chip hops to the input', async () => {
        const r = renderHost(MultiHost);
        r.instance.value.set(['apple', 'banana']);
        await flush(r.fixture);

        const banana = getChip('banana');
        banana.focus();
        banana.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);
        expect(document.activeElement).toBe(getInput());
      });

      it('Escape on chip returns focus to the input when the popup is closed', async () => {
        const r = renderHost(MultiHost);
        r.instance.value.set(['apple']);
        await flush(r.fixture);

        const apple = getChip('apple');
        apple.focus();
        apple.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);

        expect(document.activeElement).toBe(getInput());
      });

      it('Escape on chip closes an open popup and returns focus to the input', async () => {
        const r = renderHost(MultiHost);
        r.instance.value.set(['apple']);
        r.instance.open.set(true);
        await flush(r.fixture);

        const apple = getChip('apple');
        apple.focus();
        apple.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);

        expect(r.instance.open()).toBe(false);
        expect(document.activeElement).toBe(getInput());
      });

      it('Escape on chip keeps the popup open and leaves focus on the chip when vetoed', async () => {
        @Component({
          imports: [
            ForCombobox,
            ForComboboxChips,
            ForComboboxChip,
            ForComboboxInput,
            ForComboboxContent,
          ],
          template: `
            <div
              forCombobox
              multiple
              [(value)]="value"
              [(open)]="open"
              (escapeKeyDown)="$event.preventDefault()"
            >
              <div forComboboxChips>
                @for (v of value(); track v) {
                  <span forComboboxChip [value]="v" [attr.data-test-chip]="v">{{ v }}</span>
                }
                <input forComboboxInput />
              </div>
              @if (open()) {
                <div forComboboxContent></div>
              }
            </div>
          `,
        })
        class VetoHost {
          readonly value = signal<readonly string[]>(['apple']);
          readonly open = signal(true);
        }

        const r = renderHost(VetoHost);
        await flush(r.fixture);

        const apple = document.querySelector<HTMLElement>('[data-test-chip="apple"]')!;
        apple.focus();
        apple.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);

        expect(r.instance.open()).toBe(true);
        expect(document.activeElement).toBe(apple);
      });

      describe('on a read-only combobox', () => {
        const press = (el: HTMLElement, key: string): KeyboardEvent => {
          const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
          el.dispatchEvent(event);
          return event;
        };

        async function renderReadonly(): Promise<RenderResult<MultiHost>> {
          const r = renderHost(MultiHost);
          r.instance.value.set(['apple', 'banana']);
          r.instance.readonly.set(true);
          await flush(r.fixture);
          return r;
        }

        it('moves focus between chips and to the input with the arrows', async () => {
          const r = await renderReadonly();

          getChip('banana').focus();
          press(getChip('banana'), 'ArrowLeft');
          await flush(r.fixture);
          expect(document.activeElement).toBe(getChip('apple'));

          press(getChip('apple'), 'ArrowRight');
          await flush(r.fixture);
          press(getChip('banana'), 'ArrowRight');
          await flush(r.fixture);
          expect(document.activeElement).toBe(getInput());
        });

        it('returns focus to the input on Escape', async () => {
          const r = await renderReadonly();

          getChip('apple').focus();
          press(getChip('apple'), 'Escape');
          await flush(r.fixture);

          expect(document.activeElement).toBe(getInput());
        });

        it.each(['Backspace', 'Delete'])('keeps the chip on %s', async (key) => {
          const r = await renderReadonly();

          getChip('banana').focus();
          const event = press(getChip('banana'), key);
          await flush(r.fixture);

          expect(event.defaultPrevented).toBe(false);
          expect(r.instance.value()).toEqual(['apple', 'banana']);
          expect(document.activeElement).toBe(getChip('banana'));
        });
      });

      it('Delete on chip removes it', async () => {
        const r = renderHost(MultiHost);
        r.instance.value.set(['apple', 'banana']);
        await flush(r.fixture);

        const banana = getChip('banana');
        banana.focus();
        banana.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);

        expect(r.instance.value()).toEqual(['apple']);
      });
    });

    it('chips wrapper carries role=group', async () => {
      const r = renderHost(MultiHost);
      r.instance.value.set(['apple']);
      await flush(r.fixture);

      const chipsEl = r.query<HTMLElement>('[forComboboxChips]')!;
      expect(chipsEl.getAttribute('role')).toBe('group');
      expect(chipsEl.getAttribute('aria-label')).toBe('Selected items');
    });

    describe('RTL', () => {
      @Component({
        imports: MULTI_IMPORTS,
        template: `
          <div forCombobox multiple dir="rtl" [(query)]="query" [(value)]="value" [(open)]="open">
            <div forComboboxChips>
              @for (chip of selectedFromCtx(); track chip.value) {
                <span forComboboxChip [value]="chip.value" [attr.data-test-chip]="chip.value">
                  {{ chip.label }}
                  <button forComboboxChipRemove [attr.data-test-remove]="chip.value">×</button>
                </span>
              }
              <input forComboboxInput />
            </div>
            @if (open()) {
              <div forComboboxContent>
                @for (it of FRUITS; track it.id) {
                  <div
                    [attr.data-test-id]="it.id"
                    forComboboxOption
                    [value]="it.id"
                    [label]="it.label"
                    [disabled]="!!it.disabled"
                  >
                    {{ it.label }}
                  </div>
                }
              </div>
            }
          </div>
        `,
      })
      class RtlMultiHost {
        readonly query = signal('');
        readonly value = signal<readonly string[]>([]);
        readonly open = signal(false);
        readonly FRUITS = FRUITS;
        readonly selectedFromCtx = computed(() =>
          this.value().map((v) => ({
            value: v,
            label: FRUITS.find((it) => it.id === v)?.label ?? v,
          })),
        );
      }

      it('ArrowRight on a chip moves focus DOM-backward (visually next) in RTL', async () => {
        const r = renderHost(RtlMultiHost);
        r.instance.value.set(['apple', 'banana', 'date']);
        await flush(r.fixture);

        const banana = getChip('banana');
        banana.focus();

        banana.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);
        expect(document.activeElement).toBe(getChip('apple'));
      });

      it('ArrowLeft on a chip moves focus DOM-forward (visually next) in RTL', async () => {
        const r = renderHost(RtlMultiHost);
        r.instance.value.set(['apple', 'banana', 'date']);
        await flush(r.fixture);

        const banana = getChip('banana');
        banana.focus();

        banana.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);
        expect(document.activeElement).toBe(getChip('date'));
      });

      it('ArrowLeft on the last chip hops to the input in RTL (input sits at the visual leftmost edge)', async () => {
        const r = renderHost(RtlMultiHost);
        r.instance.value.set(['apple', 'banana']);
        await flush(r.fixture);

        const banana = getChip('banana');
        banana.focus();
        banana.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);
        expect(document.activeElement).toBe(getInput());
      });

      it('ArrowRight on the first chip in RTL bounces (no focus move)', async () => {
        const r = renderHost(RtlMultiHost);
        r.instance.value.set(['apple', 'banana']);
        await flush(r.fixture);

        const apple = getChip('apple');
        apple.focus();
        apple.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
        );
        await flush(r.fixture);
        expect(document.activeElement).toBe(apple);
      });
    });
  });

  describe('align default flip under RTL', () => {
    // Hosts mount the content so `injectFloating` resolves and reflects
    // `data-side` / `data-align` on the content host — the DOM contract
    // consumers style against (and the only observable counterpart to the
    // directive's internal `side()` / `align()` computed signals).
    @Component({
      imports: [ForCombobox, ForComboboxInput, ForComboboxContent],
      template: `
        <div forCombobox [(open)]="open" dir="rtl">
          <input forComboboxInput />
          @if (open()) {
            <div forComboboxContent></div>
          }
        </div>
      `,
    })
    class RtlHost {
      readonly open = signal(true);
    }

    @Component({
      imports: [ForCombobox, ForComboboxInput, ForComboboxContent],
      template: `
        <div forCombobox [(open)]="open" dir="rtl" align="end">
          <input forComboboxInput />
          @if (open()) {
            <div forComboboxContent></div>
          }
        </div>
      `,
    })
    class RtlHostWithAlign {
      readonly open = signal(true);
    }

    @Component({
      imports: [ForCombobox, ForComboboxInput, ForComboboxContent],
      template: `
        <div forCombobox [(open)]="open">
          <input forComboboxInput />
          @if (open()) {
            <div forComboboxContent></div>
          }
        </div>
      `,
    })
    class LtrHost {
      readonly open = signal(true);
    }

    function getContent(): HTMLElement {
      return document.querySelector<HTMLElement>('[forComboboxContent]')!;
    }

    it('defaults align to start in LTR (side defaults to bottom)', async () => {
      const r = renderHost(LtrHost);
      await flushPositioning(r.fixture);
      const content = getContent();
      expect(content.dataset['side']).toBe('bottom');
      expect(content.dataset['align']).toBe('start');
    });

    it('keeps align at start under dir="rtl" and hands the direction to the portaled content', async () => {
      const r = renderHost(RtlHost);
      await flushPositioning(r.fixture);
      const content = getContent();
      expect(content.dataset['align']).toBe('start');
      expect(content.getAttribute('dir')).toBe('rtl');
    });

    it('passes a consumer-provided logical [align] through unchanged under dir="rtl"', async () => {
      const r = renderHost(RtlHostWithAlign);
      await flushPositioning(r.fixture);
      const content = getContent();
      expect(content.dataset['align']).toBe('end');
      expect(content.getAttribute('dir')).toBe('rtl');
    });
  });

  describe('reactive updates', () => {
    it('open and value writes reach aria-expanded and aria-selected', async () => {
      const r = renderHost(ComboboxHost);
      const input = getInput();

      r.instance.open.set(true);
      await flush(r.fixture);
      expect(input.getAttribute('aria-expanded')).toBe('true');

      r.instance.value.set(['apple']);
      await flush(r.fixture);
      const apple = getOption('apple');
      expect(apple.getAttribute('aria-selected')).toBe('true');

      r.instance.open.set(false);
      await flush(r.fixture);
      expect(input.getAttribute('aria-expanded')).toBe('false');
    });
  });

  describe('selectedItem (single-select accessor)', () => {
    @Component({
      imports: BASE_IMPORTS,
      template: `
        <div
          forCombobox
          #cb="forCombobox"
          [(query)]="query"
          [(value)]="value"
          [(open)]="open"
          [multiple]="multiple()"
        >
          <input forComboboxInput />
          @if (open()) {
            <div forComboboxContent>
              @for (it of FRUITS; track it.id) {
                <div
                  [attr.data-test-id]="it.id"
                  forComboboxOption
                  [value]="it.id"
                  [label]="it.label"
                >
                  {{ it.label }}
                </div>
              }
            </div>
          }
        </div>
        <output data-testid="selected">{{ cb.selectedItem() ?? 'none' }}</output>
      `,
    })
    class SelectedHost {
      readonly query = signal('');
      readonly value = signal<readonly string[]>([]);
      readonly open = signal(false);
      readonly multiple = signal(false);
      readonly FRUITS = FRUITS;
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

      getOption('apricot').click();
      await flush(r.fixture);
      expect(selectedText(r.el)).toBe('apricot');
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
    it('throws when [forComboboxInput] is used outside [forCombobox]', () => {
      @Component({
        imports: [ForComboboxInput],
        template: `<input forComboboxInput />`,
      })
      class Orphan {}

      TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
      expect(() => TestBed.createComponent(Orphan)).toThrow(
        /\[forty-cdk\/combobox\] FORCDK-COMBOBOX-003: ForComboboxInput must be used inside a \[forCombobox\] element\./,
      );
    });

    it('throws when ForComboboxGroupLabel is used outside [forComboboxGroup]', () => {
      @Component({
        imports: [ForComboboxGroupLabel],
        template: `<div forComboboxGroupLabel></div>`,
      })
      class Orphan {}

      TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
      expect(() => TestBed.createComponent(Orphan)).toThrow(
        /\[forty-cdk\/combobox\] FORCDK-COMBOBOX-005: ForComboboxGroupLabel must be used inside a \[forComboboxGroup\] element\./,
      );
    });

    it('throws when [forComboboxAnchor] is used outside [forCombobox]', () => {
      @Component({
        imports: [ForComboboxAnchor],
        template: `<div forComboboxAnchor></div>`,
      })
      class Orphan {}

      TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
      expect(() => TestBed.createComponent(Orphan)).toThrow(
        /\[forty-cdk\/combobox\] FORCDK-COMBOBOX-003: ForComboboxAnchor must be used inside a \[forCombobox\] element\./,
      );
    });
  });

  describe('anchor (separate positioning element)', () => {
    @Component({
      imports: [
        ForCombobox,
        ForComboboxAnchor,
        ForComboboxInput,
        ForComboboxContent,
        ForComboboxOption,
      ],
      template: `
        <div forCombobox [(query)]="query" [(value)]="value" [(open)]="open">
          @if (showAnchor()) {
            <div data-testid="anchor" forComboboxAnchor>
              <input forComboboxInput />
            </div>
          } @else {
            <input forComboboxInput />
          }
          @if (open()) {
            <div forComboboxContent>
              @for (it of FRUITS; track it.id) {
                <div
                  [attr.data-test-id]="it.id"
                  forComboboxOption
                  [value]="it.id"
                  [label]="it.label"
                >
                  {{ it.label }}
                </div>
              }
            </div>
          }
        </div>
      `,
    })
    class AnchorHost {
      readonly query = signal('');
      readonly value = signal<readonly string[]>([]);
      readonly open = signal(false);
      readonly showAnchor = signal(true);
      readonly FRUITS = FRUITS;
    }

    it('mounts the listbox with [forComboboxAnchor] registered alongside the input', async () => {
      // DOM-observable contract for "anchor is wired": the anchor box and the
      // input coexist and the listbox opens and paints. Which element drives
      // floating-ui positioning is a geometry concern asserted in Playwright
      // (jsdom returns zeros for getBoundingClientRect).
      const r = renderHost(AnchorHost);
      r.instance.open.set(true);
      await flushPositioning(r.fixture);

      expect(r.query<HTMLElement>('[data-testid="anchor"]')).not.toBeNull();
      expect(getInput()).not.toBeNull();
      expect(document.querySelector<HTMLElement>('[forComboboxContent]')).not.toBeNull();
    });

    it('lets the input keep driving aria-controls / aria-expanded even with an anchor', async () => {
      const r = renderHost(AnchorHost);
      const input = getInput();

      expect(input.getAttribute('aria-haspopup')).toBe('listbox');
      expect(input.getAttribute('aria-expanded')).toBe('false');

      r.instance.open.set(true);
      await flush(r.fixture);

      expect(input.getAttribute('aria-expanded')).toBe('true');
      const content = document.querySelector<HTMLElement>('[forComboboxContent]')!;
      expect(input.getAttribute('aria-controls')).toBe(content.id);
    });

    it('keeps the input exempt from outside dismissal even when an anchor wraps it', async () => {
      const r = renderHost(AnchorHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getInput();
      const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'target', { value: input, configurable: true });
      Object.defineProperty(event, 'composedPath', { value: () => [input], configurable: true });
      document.dispatchEvent(event);
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
    });

    it('restores the input fallback after the anchor is torn down inside @if', async () => {
      const r = renderHost(AnchorHost);
      r.instance.open.set(true);
      await flushPositioning(r.fixture);
      expect(r.query<HTMLElement>('[data-testid="anchor"]')).not.toBeNull();

      r.instance.open.set(false);
      r.instance.showAnchor.set(false);
      await flush(r.fixture);
      expect(r.query<HTMLElement>('[data-testid="anchor"]')).toBeNull();

      // Re-opening still works with the input as the (restored) fallback.
      r.instance.open.set(true);
      await flushPositioning(r.fixture);
      const input = getInput();
      const content = document.querySelector<HTMLElement>('[forComboboxContent]')!;
      expect(content).not.toBeNull();
      expect(input.getAttribute('aria-controls')).toBe(content.id);
    });

    it('reacts to anchor registration', async () => {
      // `renderHost` runs under `provideZonelessChangeDetection()`. Toggling the
      // anchor on and off stays reactive (no throw, listbox keeps painting).
      const r = renderHost(AnchorHost);
      r.instance.showAnchor.set(false);
      await flush(r.fixture);
      r.instance.open.set(true);
      await flushPositioning(r.fixture);
      expect(document.querySelector<HTMLElement>('[forComboboxContent]')).not.toBeNull();

      r.instance.open.set(false);
      r.instance.showAnchor.set(true);
      await flush(r.fixture);
      r.instance.open.set(true);
      await flushPositioning(r.fixture);
      expect(r.query<HTMLElement>('[data-testid="anchor"]')).not.toBeNull();
      expect(document.querySelector<HTMLElement>('[forComboboxContent]')).not.toBeNull();
    });

    it('warns once when two [forComboboxAnchor] are registered inside the same [forCombobox]', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      @Component({
        imports: [ForCombobox, ForComboboxAnchor, ForComboboxInput],
        template: `
          <div forCombobox>
            <div forComboboxAnchor></div>
            <div forComboboxAnchor></div>
            <input forComboboxInput />
          </div>
        `,
      })
      class TwoAnchorsHost {}

      renderHost(TwoAnchorsHost);

      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0]![0]).toMatch(
        /\[forty-cdk\/combobox\] FORCDK-CORE-005: A \[forCombobox\] coordinates a single \[forComboboxAnchor\], but 2 are registered/,
      );
    });

    it('does not warn when a structural swap mounts the replacement [forComboboxAnchor] first', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      @Component({
        imports: [ForCombobox, ForComboboxAnchor, ForComboboxInput],
        template: `
          <div forCombobox>
            @if (mode() === 'a') {
              <div forComboboxAnchor data-test-id="a"></div>
            }
            @if (mode() === 'b') {
              <div forComboboxAnchor data-test-id="b"></div>
            }
            <input forComboboxInput />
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
});

describe('ForCombobox trigger + list (picker anatomy, issue #675)', () => {
  @Component({
    imports: [
      ForCombobox,
      ForComboboxTrigger,
      ForComboboxInput,
      ForComboboxContent,
      ForComboboxList,
      ForComboboxOption,
    ],
    template: `
      <input data-test-id="before" />
      <div
        forCombobox
        [(query)]="query"
        [(value)]="value"
        [(open)]="open"
        [multiple]="multiple()"
        [returnFocus]="returnFocus()"
        [disabled]="disabled()"
        (autoFocusOnOpen)="onAutoFocusOnOpen($event)"
        (autoFocusOnClose)="onAutoFocusOnClose($event)"
      >
        <button forComboboxTrigger data-test-id="trigger">{{ triggerLabel() }}</button>
        @if (open()) {
          <div forComboboxContent data-test-id="content">
            <input forComboboxInput data-test-id="picker-input" />
            <div forComboboxList data-test-id="list">
              @for (it of filtered(); track it.id) {
                <div
                  [attr.data-test-id]="it.id"
                  forComboboxOption
                  [value]="it.id"
                  [label]="it.label"
                  [disabled]="!!it.disabled"
                >
                  {{ it.label }}
                </div>
              }
            </div>
          </div>
        }
      </div>
    `,
  })
  class PickerHost {
    readonly query = signal('');
    readonly value = signal<readonly string[]>([]);
    readonly open = signal(false);
    readonly multiple = signal(false);
    readonly returnFocus = signal(true);
    readonly disabled = signal(false);

    readonly vetoOpen = signal(false);
    readonly vetoClose = signal(false);
    autoFocusOnOpenCount = 0;
    autoFocusOnCloseCount = 0;

    readonly triggerLabel = computed(() => this.value()[0] ?? 'Pick a fruit');

    readonly filtered = computed<readonly FruitItem[]>(() => {
      const q = this.query().toLowerCase();
      if (!q) return FRUITS;
      return FRUITS.filter((it) => it.label.toLowerCase().includes(q));
    });

    onAutoFocusOnOpen(event: VetoableEvent): void {
      this.autoFocusOnOpenCount++;
      if (this.vetoOpen()) {
        event.preventDefault();
      }
    }

    onAutoFocusOnClose(event: VetoableEvent): void {
      this.autoFocusOnCloseCount++;
      if (this.vetoClose()) {
        event.preventDefault();
      }
    }
  }

  function getTrigger(): HTMLButtonElement {
    return document.querySelector<HTMLButtonElement>('[forComboboxTrigger]')!;
  }
  function getContent(): HTMLElement {
    return document.querySelector<HTMLElement>('[forComboboxContent]')!;
  }
  function getList(): HTMLElement {
    return document.querySelector<HTMLElement>('[forComboboxList]')!;
  }
  function getPickerInput(): HTMLInputElement {
    return document.querySelector<HTMLInputElement>('[forComboboxInput]')!;
  }

  afterEachOverlayCleanup();

  assertOverlayTriggerAriaContract(
    {
      mount: async () => {
        const r = renderHost(PickerHost);
        await flush(r.fixture);
        return {
          trigger: getTrigger(),
          flush: () => flush(r.fixture),
          open: () => r.instance.open.set(true),
          surface: () => getContent(),
        };
      },
    },
    { haspopup: 'dialog' },
  );

  describe('role split', () => {
    it('the list carries role=listbox; content becomes a dialog named by the trigger', async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const content = getContent();
      const list = getList();
      expect(list.getAttribute('role')).toBe('listbox');
      expect(list.getAttribute('tabindex')).toBe('-1');
      expect(content.getAttribute('role')).toBe('dialog');
      expect(content.getAttribute('aria-labelledby')).toBe(getTrigger().id);
      expect(content.hasAttribute('tabindex')).toBe(false);
      // The popup surface owns no options; the list does.
      expect(content.querySelector('[forComboboxList] [forComboboxOption]')).not.toBeNull();
    });

    it('the trigger is a combobox while closed and keeps the role while its dialog is open', async () => {
      const r = renderHost(PickerHost);
      await flush(r.fixture);
      expect(getTrigger().getAttribute('role')).toBe('combobox');

      r.instance.open.set(true);
      await flush(r.fixture);
      expect(getTrigger().getAttribute('role')).toBe('combobox');
      expect(getTrigger().getAttribute('aria-haspopup')).toBe('dialog');
      expect(getPickerInput().getAttribute('role')).toBe('combobox');
    });

    it('content keeps data-state in the picker anatomy', async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      expect(getContent().getAttribute('data-state')).toBe('open');
    });

    it("the input's aria-controls points at the list, not the popup surface", async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getPickerInput();
      const list = getList();
      const content = getContent();
      expect(input.getAttribute('aria-controls')).toBe(list.id);
      expect(input.getAttribute('aria-controls')).not.toBe(content.id);
    });

    it('the labelled role + aria-multiselectable move to the list in multi mode', async () => {
      const r = renderHost(PickerHost);
      r.instance.multiple.set(true);
      r.instance.open.set(true);
      await flush(r.fixture);

      const list = getList();
      const content = getContent();
      expect(list.getAttribute('aria-multiselectable')).toBe('true');
      expect(list.getAttribute('aria-labelledby')).toBe(getPickerInput().id);
      expect(content.hasAttribute('aria-multiselectable')).toBe(false);
      expect(content.getAttribute('aria-labelledby')).toBe(getTrigger().id);
    });
  });

  describe('Tab (picker anatomy, issue #1145 item 5)', () => {
    it('moves focus to the trigger before closing so Tab advances from the trigger, not the portal', async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getPickerInput();
      input.focus();
      expect(document.activeElement).toBe(input);

      const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      input.dispatchEvent(event);
      await flush(r.fixture);

      expect(document.activeElement).toBe(getTrigger());
      expect(r.instance.open()).toBe(false);
      expect(event.defaultPrevented).toBe(false);
    });

    it('closes with reason tab so the (autoFocusOnClose) return-focus hook is skipped', async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getPickerInput();
      input.focus();
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }),
      );
      await flush(r.fixture);

      expect(r.instance.autoFocusOnCloseCount).toBe(0);
    });

    it('makes the panel inert for the default action of the forward Tab', async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      const content = getContent();
      const input = getPickerInput();
      input.focus();

      pressKey(input, 'Tab');

      expect(content.hasAttribute('inert')).toBe(true);
    });

    it('lands on the trigger on Shift+Tab, prevents the default action and closes', async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getPickerInput();
      input.focus();
      const event = pressKey(input, 'Tab', { shiftKey: true });
      await flush(r.fixture);

      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(getTrigger());
      expect(r.instance.open()).toBe(false);
      expect(r.instance.autoFocusOnCloseCount).toBe(0);
    });
  });

  describe('return-focus skip on outside-interaction close (#1389 item 4)', () => {
    it('does NOT return focus to the trigger on an outside pointer-down close', async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      getPickerInput().focus();
      const focusSpy = vi.spyOn(getTrigger(), 'focus');

      const outside = document.createElement('button');
      document.body.appendChild(outside);
      const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'target', { value: outside, configurable: true });
      Object.defineProperty(event, 'composedPath', { value: () => [outside], configurable: true });
      document.dispatchEvent(event);
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(focusSpy).not.toHaveBeenCalled();
      expect(r.instance.autoFocusOnCloseCount).toBe(0);
      outside.remove();
    });

    it('returns focus to the trigger on an Escape close (unchanged)', async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = getPickerInput();
      input.focus();
      const focusSpy = vi.spyOn(getTrigger(), 'focus');

      pressKey(input, 'Escape');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(focusSpy).toHaveBeenCalled();
    });

    it('returns focus to the trigger on an option-select close (unchanged)', async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const focusSpy = vi.spyOn(getTrigger(), 'focus');

      getOption('banana').click();
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(focusSpy).toHaveBeenCalled();
    });
  });

  describe('trigger', () => {
    it('throws from ForComboboxTrigger on first change detection', () => {
      @Component({
        imports: [ForComboboxTrigger],
        template: `<button forComboboxTrigger></button>`,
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
        /\[forty-cdk\/combobox\] FORCDK-COMBOBOX-004: \[forComboboxTrigger\] could not resolve/,
      );
      expect(message).toMatch(/declaration site/);
      expect(message).toMatch(/\[forComboboxTrigger\]="root"/);
      expect(message).toMatch(/#root="forCombobox"/);
    });

    it('forces type=button and reflects data-state across the open transition', async () => {
      const r = renderHost(PickerHost);
      const trigger = getTrigger();
      expect(trigger.getAttribute('type')).toBe('button');
      expect(trigger.getAttribute('data-state')).toBe('closed');

      r.instance.open.set(true);
      await flush(r.fixture);

      expect(trigger.getAttribute('data-state')).toBe('open');
    });

    it('click toggles the popup open and closed', async () => {
      const r = renderHost(PickerHost);
      const trigger = getTrigger();

      trigger.click();
      await flush(r.fixture);
      expect(r.instance.open()).toBe(true);

      trigger.click();
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);
    });

    it('ArrowDown opens on the first enabled option when nothing is selected', async () => {
      const r = renderHost(PickerHost);

      pressKey(getTrigger(), 'ArrowDown');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(getPickerInput().getAttribute('aria-activedescendant')).toBe(getOption('apple').id);
    });

    it('ArrowUp opens on the last enabled option when nothing is selected', async () => {
      const r = renderHost(PickerHost);

      pressKey(getTrigger(), 'ArrowUp');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(getPickerInput().getAttribute('aria-activedescendant')).toBe(getOption('date').id);
    });

    for (const key of ['ArrowDown', 'ArrowUp']) {
      it(`${key} opens on the committed selection`, async () => {
        const r = renderHost(PickerHost);
        r.instance.value.set(['banana']);
        await flush(r.fixture);

        pressKey(getTrigger(), key);
        await flush(r.fixture);

        expect(getPickerInput().getAttribute('aria-activedescendant')).toBe(getOption('banana').id);
      });
    }

    it('reflects native disabled and is inert when disabled', async () => {
      const r = renderHost(PickerHost);
      r.instance.disabled.set(true);
      await flush(r.fixture);

      const trigger = getTrigger();
      expect(trigger.hasAttribute('disabled')).toBe(true);
      expect(trigger.getAttribute('data-disabled')).toBe('');

      trigger.click();
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);
    });
  });

  describe('focus hooks (wiring — focus moves are E2E)', () => {
    it('fires (autoFocusOnOpen) on open and (autoFocusOnClose) on close', async () => {
      const r = renderHost(PickerHost);

      r.instance.open.set(true);
      await flush(r.fixture);
      expect(r.instance.autoFocusOnOpenCount).toBe(1);
      expect(r.instance.autoFocusOnCloseCount).toBe(0);

      r.instance.open.set(false);
      await flush(r.fixture);
      expect(r.instance.autoFocusOnCloseCount).toBe(1);
    });

    it('honors a vetoed open without throwing', async () => {
      const r = renderHost(PickerHost);
      r.instance.vetoOpen.set(true);

      r.instance.open.set(true);
      await flush(r.fixture);
      // The veto is observed (output fired); the suppressed focus move itself
      // is asserted in the Playwright suite where activeElement is faithful.
      expect(r.instance.autoFocusOnOpenCount).toBe(1);
      expect(r.instance.open()).toBe(true);
    });
  });

  describe('selection', () => {
    it('single-mode activation replaces value, closes, and leaves query empty (no label commit)', async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      getOption('banana').click();
      await flush(r.fixture);

      expect(r.instance.value()).toEqual(['banana']);
      expect(r.instance.open()).toBe(false);
      expect(r.instance.query()).toBe('');
    });

    it('resets the query on close so a reopen shows the full list with the picked option checked', async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      typeInto(getPickerInput(), 'ban');
      await flush(r.fixture);
      expect(r.instance.query()).toBe('ban');

      getOption('banana').click();
      await flush(r.fixture);
      expect(r.instance.value()).toEqual(['banana']);
      expect(r.instance.query()).toBe('');

      r.instance.open.set(true);
      await flush(r.fixture);

      expect(r.instance.query()).toBe('');
      for (const id of ['apple', 'apricot', 'banana', 'cherry', 'date']) {
        expect(document.querySelector(`[data-test-id="${id}"]`)).not.toBeNull();
      }
      expect(getOption('banana').getAttribute('data-state')).toBe('checked');
    });

    it('resets the query on a non-select close (escape) too', async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      typeInto(getPickerInput(), 'ch');
      await flush(r.fixture);
      expect(r.instance.query()).toBe('ch');

      pressKey(getPickerInput(), 'Escape');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(r.instance.query()).toBe('');
    });

    it('resets the query when the consumer closes through [(open)]', async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      typeInto(getPickerInput(), 'ap');
      await flush(r.fixture);
      expect(r.instance.query()).toBe('ap');

      r.instance.open.set(false);
      await flush(r.fixture);
      expect(r.instance.query()).toBe('');

      r.instance.open.set(true);
      await flush(r.fixture);
      expect(getPickerInput().value).toBe('');
      for (const id of ['apple', 'apricot', 'banana', 'cherry', 'date']) {
        expect(document.querySelector(`[data-test-id="${id}"]`)).not.toBeNull();
      }
    });
  });

  describe('picker initial highlight on open (issue #754)', () => {
    it('seeds the committed selection on open', async () => {
      const r = renderHost(PickerHost);
      r.instance.value.set(['banana']);

      getTrigger().click();
      await flush(r.fixture);

      const input = getPickerInput();
      const bananaEl = getOption('banana');
      const appleEl = getOption('apple');
      expect(input.getAttribute('aria-activedescendant')).toBe(bananaEl.id);
      expect(bananaEl.getAttribute('data-highlighted')).toBe('');
      expect(appleEl.hasAttribute('data-highlighted')).toBe(false);
    });

    it('falls back to the first enabled option when there is no selection', async () => {
      const r = renderHost(PickerHost);

      getTrigger().click();
      await flush(r.fixture);

      const input = getPickerInput();
      const appleEl = getOption('apple');
      expect(input.getAttribute('aria-activedescendant')).toBe(appleEl.id);
      expect(appleEl.getAttribute('data-highlighted')).toBe('');
    });

    it('falls back to the first enabled option when the selected option is filtered out', async () => {
      const r = renderHost(PickerHost);
      r.instance.value.set(['banana']);

      getTrigger().click();
      await flush(r.fixture);

      typeInto(getPickerInput(), 'ap');
      await flush(r.fixture);

      const input = getPickerInput();
      const appleEl = getOption('apple');
      expect(input.getAttribute('aria-activedescendant')).toBe(appleEl.id);
      expect(document.querySelector('[data-test-id="banana"]')).toBeNull();
    });

    @Component({
      imports: [
        ForCombobox,
        ForComboboxTrigger,
        ForComboboxInput,
        ForComboboxContent,
        ForComboboxList,
        ForComboboxOption,
      ],
      template: `
        <div forCombobox [(query)]="query" [(value)]="value" [(open)]="open">
          <button forComboboxTrigger data-test-id="trigger">Pick</button>
          @if (open()) {
            <div forComboboxContent>
              <input forComboboxInput data-test-id="picker-input" />
              <div forComboboxList>
                <div
                  data-test-id="add"
                  forComboboxOption
                  [value]="sentinel"
                  [label]="sentinelLabel"
                >
                  {{ sentinelLabel }}
                </div>
                @for (it of filtered(); track it.id) {
                  <div
                    [attr.data-test-id]="it.id"
                    forComboboxOption
                    [value]="it.id"
                    [label]="it.label"
                    [disabled]="!!it.disabled"
                  >
                    {{ it.label }}
                  </div>
                }
              </div>
            </div>
          }
        </div>
      `,
    })
    class StaticPickerHost {
      readonly query = signal('');
      readonly value = signal<readonly string[]>([]);
      readonly open = signal(false);
      readonly sentinel = '__add__';
      readonly sentinelLabel = 'Add new…';
      readonly filtered = computed<readonly FruitItem[]>(() => {
        const q = this.query().toLowerCase();
        return q ? FRUITS.filter((it) => it.label.toLowerCase().includes(q)) : FRUITS;
      });
    }

    it('seeds the committed selection when a static option precedes the @for list', async () => {
      const r = renderHost(StaticPickerHost);
      r.instance.value.set(['banana']);

      getTrigger().click();
      await flush(r.fixture);

      expect(getPickerInput().getAttribute('aria-activedescendant')).toBe(getOption('banana').id);
    });
  });

  describe('reactive updates', () => {
    it('a trigger click opens the list and fires the focus hooks', async () => {
      const r = renderHost(PickerHost);
      const trigger = getTrigger();

      trigger.click();
      await flush(r.fixture);
      expect(r.instance.open()).toBe(true);
      expect(getList().getAttribute('role')).toBe('listbox');
      expect(r.instance.autoFocusOnOpenCount).toBe(1);

      r.instance.open.set(false);
      await flush(r.fixture);
      expect(r.instance.autoFocusOnCloseCount).toBe(1);
    });

    it('the picker query resets when a selection commits', async () => {
      const r = renderHost(PickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      typeInto(getPickerInput(), 'ap');
      await flush(r.fixture);
      expect(r.instance.query()).toBe('ap');

      getOption('apple').click();
      await flush(r.fixture);

      expect(r.instance.value()).toEqual(['apple']);
      expect(r.instance.query()).toBe('');
    });
  });

  describe('explicit root reference (stamped templates)', () => {
    @Component({
      imports: [
        ForCombobox,
        ForComboboxTrigger,
        ForComboboxInput,
        ForComboboxContent,
        ForComboboxList,
        ForComboboxOption,
        NgTemplateOutlet,
      ],
      template: `
        <ng-template #trig let-root="root">
          <button type="button" [forComboboxTrigger]="root">Pick</button>
        </ng-template>

        <div forCombobox [(open)]="open" #root="forCombobox">
          <ng-container [ngTemplateOutlet]="trig" [ngTemplateOutletContext]="{ root }" />
          @if (open()) {
            <div forComboboxContent>
              <input forComboboxInput />
              <div forComboboxList>
                <div forComboboxOption value="apple" label="Apple">Apple</div>
              </div>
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
      expect(document.querySelector('[forComboboxContent]')).not.toBeNull();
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
      imports: [
        ForCombobox,
        ForComboboxTrigger,
        ForComboboxInput,
        ForComboboxContent,
        ForComboboxList,
        ForComboboxOption,
        NgTemplateOutlet,
      ],
      template: `
        <ng-template #trig let-root="root">
          <button type="button" [forComboboxTrigger]="root">Pick</button>
        </ng-template>

        <div forCombobox [(open)]="openA" #a="forCombobox">
          @if (openA()) {
            <div forComboboxContent data-testid="content-a">
              <input forComboboxInput />
              <div forComboboxList>
                <div forComboboxOption value="apple" label="Apple">Apple</div>
              </div>
            </div>
          }
        </div>
        <div forCombobox [(open)]="openB" #b="forCombobox">
          @if (openB()) {
            <div forComboboxContent data-testid="content-b">
              <input forComboboxInput />
              <div forComboboxList>
                <div forComboboxOption value="pear" label="Pear">Pear</div>
              </div>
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

      r.instance.useB.set(true);
      await flush(r.fixture);
      trigger.click();
      await flush(r.fixture);

      expect(r.query('button')).toBe(trigger);
      expect(r.instance.openA()).toBe(false);
      expect(r.instance.openB()).toBe(true);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
    });
  });

  describe('several triggers on one root', () => {
    @Component({
      imports: [
        ForCombobox,
        ForComboboxTrigger,
        ForComboboxInput,
        ForComboboxContent,
        ForComboboxList,
        ForComboboxOption,
      ],
      template: `
        <div forCombobox [(open)]="open">
          <button forComboboxTrigger data-testid="first">First</button>
          @if (second()) {
            <button forComboboxTrigger data-testid="second">Second</button>
          }
          @if (open()) {
            <div forComboboxContent>
              <input forComboboxInput />
              <div forComboboxList>
                <div forComboboxOption value="apple" label="Apple">Apple</div>
              </div>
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
      const first = r.query<HTMLButtonElement>('[data-testid="first"]')!;
      expect(getContent().getAttribute('role')).toBe('dialog');
      expect(getContent().getAttribute('aria-labelledby')).toBe(first.id);

      const input = getPickerInput();
      input.focus();
      pressKey(input, 'Escape');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(document.activeElement).toBe(first);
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

    it('labels the surface by, and returns focus to, the trigger that opened it', async () => {
      const r = renderHost(StackedTriggersHost);
      const first = r.query<HTMLButtonElement>('[data-testid="first"]')!;
      pressWithMouse(first);
      await flush(r.fixture);
      expect(getContent().getAttribute('aria-labelledby')).toBe(first.id);

      const input = getPickerInput();
      input.focus();
      pressKey(input, 'Escape');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(document.activeElement).toBe(first);
    });
  });
});

describe('ForCombobox static option (issue #674)', () => {
  afterEachOverlayCleanup();

  // Repro shape from the issue: a static "add new…" sentinel option rendered
  // directly inside `@if (open())`, above the `@for` list. The static option
  // registers during the content view's creation pass but its `[value]`
  // binding only lands on the update pass; the label-cache fold (primed by the
  // host's bridge effect in between) reads its `value()` early. The fold skips
  // the unwritten binding and re-folds once it lands.
  @Component({
    imports: BASE_IMPORTS,
    template: `
      <div forCombobox #cb="forCombobox" [(query)]="query" [(value)]="value" [(open)]="open">
        <input forComboboxInput />
        @if (open()) {
          <div forComboboxContent>
            <div data-test-id="add" forComboboxOption [value]="sentinel" [label]="sentinelLabel">
              {{ sentinelLabel }}
            </div>
            @for (it of filtered(); track it.id) {
              <div
                [attr.data-test-id]="it.id"
                forComboboxOption
                [value]="it.id"
                [label]="it.label"
                [disabled]="!!it.disabled"
              >
                {{ it.label }}
              </div>
            }
          </div>
        }
      </div>
      <output data-testid="sel">{{
        cb.selected().length ? cb.selected()[0]!.label : 'none'
      }}</output>
    `,
  })
  class StaticOptionHost {
    readonly query = signal('');
    readonly value = signal<readonly string[]>([]);
    readonly open = signal(false);
    readonly sentinel = '__add__';
    readonly sentinelLabel = 'Add new…';
    readonly filtered = computed<readonly FruitItem[]>(() => {
      const q = this.query().toLowerCase();
      return q ? FRUITS.filter((it) => it.label.toLowerCase().includes(q)) : FRUITS;
    });
  }

  const selText = (root: HTMLElement) =>
    root.querySelector<HTMLElement>('[data-testid="sel"]')!.textContent;

  const renderedOptionIds = () =>
    Array.from(document.querySelectorAll('[forComboboxContent] [role="option"]')).map((option) =>
      option.getAttribute('data-test-id'),
    );

  it('opens without throwing and renders both the static option and the @for list', async () => {
    const r = renderHost(StaticOptionHost);
    r.instance.open.set(true);
    // A throw here is the regression — the fold reading the static option's
    // `value()` before its binding was written.
    await flush(r.fixture);

    expect(renderedOptionIds()).toEqual(['add', 'apple', 'apricot', 'banana', 'cherry', 'date']);
  });

  it('makes the static option part of the navigable collection (index 0)', async () => {
    const r = renderHost(StaticOptionHost);
    const input = getInput();
    r.instance.open.set(true);
    await flush(r.fixture);

    // Auto-highlight seeds the first enabled option — the static sentinel.
    expect(input.getAttribute('aria-activedescendant')).toBe(getOption('add').id);

    // ArrowDown moves to the first @for option, proving the static option
    // occupies index 0 of the navigable collection.
    pressKey(input, 'ArrowDown');
    await flush(r.fixture);
    expect(input.getAttribute('aria-activedescendant')).toBe(getOption('apple').id);
  });

  it('commits the static option and resolves its label from the cache after close', async () => {
    const r = renderHost(StaticOptionHost);
    r.instance.open.set(true);
    await flush(r.fixture);

    getOption('add').click();
    await flush(r.fixture);

    expect(r.instance.value()).toEqual(['__add__']);
    // Single-mode activation closed the listbox, so the options unmounted. The
    // label still resolves through the persisted cache — proving the static
    // option folded in once its inputs were set.
    expect(selText(r.el)).toBe('Add new…');
  });

  it('keeps the static option mounted while the @for list filters', async () => {
    const r = renderHost(StaticOptionHost);
    const input = getInput();
    r.instance.open.set(true);
    await flush(r.fixture);

    typeInto(input, 'ap');
    await flush(r.fixture);

    expect(renderedOptionIds()).toEqual(['add', 'apple', 'apricot']);
  });

  it('re-folds the static option once its binding lands', async () => {
    const r = renderHost(StaticOptionHost);
    // Pre-select the sentinel before the listbox ever opens — cold cache.
    r.instance.value.set(['__add__']);
    await flush(r.fixture);
    expect(selText(r.el)).toBe('__add__');

    r.instance.open.set(true);
    await flush(r.fixture);
    // The static option registered, its `[value]` binding landed, and the
    // fold re-ran — the cache now resolves the real label.
    expect(selText(r.el)).toBe('Add new…');
  });
});

describe('ForCombobox object values', () => {
  afterEachOverlayCleanup();

  interface City {
    readonly id: string;
    readonly name: string;
  }

  const CITIES: readonly City[] = [
    { id: 'paris', name: 'Paris' },
    { id: 'berlin', name: 'Berlin' },
    { id: 'rome', name: 'Rome' },
  ];

  // Single-mode object host. Notice the directive class is not annotated
  // with an explicit `<City>` — the template-binding inference is enough
  // to specialize the model and the option `value` input to `City`.
  @Component({
    imports: [ForCombobox, ForComboboxInput, ForComboboxContent, ForComboboxOption],
    template: `
      <div
        forCombobox
        [(query)]="query"
        [(value)]="value"
        [(open)]="open"
        [compareWith]="equals"
        [itemToStringLabel]="toLabel"
      >
        <input forComboboxInput />
        @if (open()) {
          <div forComboboxContent>
            @for (it of CITIES; track it.id) {
              <div [attr.data-test-id]="it.id" forComboboxOption [value]="it">
                {{ it.name }}
              </div>
            }
          </div>
        }
      </div>
    `,
  })
  class ObjectHost {
    readonly query = signal('');
    readonly value = signal<readonly City[]>([]);
    readonly open = signal(false);
    readonly CITIES = CITIES;
    readonly equals = (a: City, b: City) => a.id === b.id;
    readonly toLabel = (it: City) => it.name;
  }

  it('activation commits the full object into [(value)]', async () => {
    const r = renderHost(ObjectHost);
    r.instance.open.set(true);
    await flush(r.fixture);

    document.querySelector<HTMLElement>('[data-test-id="berlin"]')!.click();
    await flush(r.fixture);

    expect(r.instance.value()).toEqual([{ id: 'berlin', name: 'Berlin' }]);
    // commitOnSelect wrote the resolved label into query (option label
    // falls back through itemToStringLabel because [label] is omitted).
    expect(r.instance.query()).toBe('Berlin');
    expect(r.instance.open()).toBe(false);
  });

  it('selectedItem exposes the sole selected object (single mode)', async () => {
    @Component({
      imports: [ForCombobox, ForComboboxInput, ForComboboxContent, ForComboboxOption],
      template: `
        <div
          forCombobox
          #cb="forCombobox"
          [(value)]="value"
          [(open)]="open"
          [compareWith]="equals"
          [itemToStringLabel]="toLabel"
        >
          <input forComboboxInput />
          @if (open()) {
            <div forComboboxContent>
              @for (it of CITIES; track it.id) {
                <div [attr.data-test-id]="it.id" forComboboxOption [value]="it">{{ it.name }}</div>
              }
            </div>
          }
        </div>
        <output data-testid="selected">{{ cb.selectedItem()?.name ?? 'none' }}</output>
      `,
    })
    class Host {
      readonly value = signal<readonly City[]>([]);
      readonly open = signal(false);
      readonly CITIES = CITIES;
      readonly equals = (a: City, b: City) => a.id === b.id;
      readonly toLabel = (it: City) => it.name;
    }

    const r = renderHost(Host);
    const selectedText = () =>
      r.el.querySelector<HTMLElement>('[data-testid="selected"]')!.textContent;
    await flush(r.fixture);
    expect(selectedText()).toBe('none');

    r.instance.open.set(true);
    await flush(r.fixture);
    document.querySelector<HTMLElement>('[data-test-id="rome"]')!.click();
    await flush(r.fixture);
    expect(selectedText()).toBe('Rome');
  });

  it('compareWith drives selection lookup (different reference, same id)', async () => {
    const r = renderHost(ObjectHost);
    // Pre-seed value with a NEW reference that has the same id as one of
    // the registered options. Without compareWith the option would
    // not be recognised as selected (=== fails on distinct refs).
    r.instance.value.set([{ id: 'paris', name: 'Paris' }]);
    r.instance.open.set(true);
    await flush(r.fixture);

    const paris = document.querySelector<HTMLElement>('[data-test-id="paris"]')!;
    expect(paris.getAttribute('data-state')).toBe('checked');

    const berlin = document.querySelector<HTMLElement>('[data-test-id="berlin"]')!;
    expect(berlin.getAttribute('data-state')).toBe('unchecked');
  });

  it('mirrors the object value into the hidden input via JSON.stringify by default', async () => {
    @Component({
      imports: [ForCombobox, ForComboboxInput],
      template: `
        <div forCombobox name="city" [(value)]="value" [compareWith]="equals">
          <input forComboboxInput />
        </div>
      `,
    })
    class Host {
      readonly value = signal<readonly City[]>([{ id: 'paris', name: 'Paris' }]);
      readonly equals = (a: City, b: City) => a.id === b.id;
    }

    const r = renderHost(Host);
    await flush(r.fixture);

    const inputs = Array.from(r.el.querySelectorAll<HTMLInputElement>('input[type=hidden]'));
    expect(inputs).toHaveLength(1);
    expect(inputs[0]!.name).toBe('city');
    expect(inputs[0]!.value).toBe(JSON.stringify({ id: 'paris', name: 'Paris' }));
  });

  it('honours a custom itemToFormValue (per-item id)', async () => {
    @Component({
      imports: [ForCombobox, ForComboboxInput],
      template: `
        <div
          forCombobox
          multiple
          name="cities"
          [(value)]="value"
          [compareWith]="equals"
          [itemToFormValue]="toForm"
        >
          <input forComboboxInput />
        </div>
      `,
    })
    class Host {
      readonly value = signal<readonly City[]>([CITIES[0]!, CITIES[1]!]);
      readonly equals = (a: City, b: City) => a.id === b.id;
      readonly toForm = (it: City) => it.id;
    }

    const r = renderHost(Host);
    await flush(r.fixture);

    const inputs = Array.from(r.el.querySelectorAll<HTMLInputElement>('input[type=hidden]'));
    expect(inputs.map((i) => i.value)).toEqual(['paris', 'berlin']);
    expect(inputs.every((i) => i.name === 'cities')).toBe(true);
  });

  describe('multi mode', () => {
    @Component({
      imports: [
        ForCombobox,
        ForComboboxInput,
        ForComboboxContent,
        ForComboboxOption,
        ForComboboxChips,
        ForComboboxChip,
        ForComboboxChipRemove,
      ],
      template: `
        <div
          forCombobox
          multiple
          [(query)]="query"
          [(value)]="value"
          [(open)]="open"
          [compareWith]="equals"
          [itemToStringLabel]="toLabel"
        >
          <div forComboboxChips>
            @for (chip of selectedFromCtx(); track chip.value.id) {
              <span forComboboxChip [value]="chip.value" [attr.data-test-chip]="chip.value.id">
                {{ chip.label }}
                <button forComboboxChipRemove [attr.data-test-remove]="chip.value.id">×</button>
              </span>
            }
            <input forComboboxInput />
          </div>
          @if (open()) {
            <div forComboboxContent>
              @for (it of CITIES; track it.id) {
                <div [attr.data-test-id]="it.id" forComboboxOption [value]="it">
                  {{ it.name }}
                </div>
              }
            </div>
          }
        </div>
      `,
    })
    class MultiObjectHost {
      readonly query = signal('');
      readonly value = signal<readonly City[]>([]);
      readonly open = signal(false);
      readonly CITIES = CITIES;
      readonly equals = (a: City, b: City) => a.id === b.id;
      readonly toLabel = (it: City) => it.name;
      readonly selectedFromCtx = computed(() =>
        this.value().map((v) => ({ value: v, label: v.name })),
      );
    }

    it('toggles object values in/out of [(value)] using compareWith', async () => {
      const r = renderHost(MultiObjectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      document.querySelector<HTMLElement>('[data-test-id="paris"]')!.click();
      await flush(r.fixture);
      expect(r.instance.value().map((c) => c.id)).toEqual(['paris']);

      document.querySelector<HTMLElement>('[data-test-id="berlin"]')!.click();
      await flush(r.fixture);
      expect(r.instance.value().map((c) => c.id)).toEqual(['paris', 'berlin']);

      // Toggling Paris off must locate it via id (the click hands a fresh
      // option-handle reference, so === would not find it).
      document.querySelector<HTMLElement>('[data-test-id="paris"]')!.click();
      await flush(r.fixture);
      expect(r.instance.value().map((c) => c.id)).toEqual(['berlin']);
    });

    it('renders one chip per selected object and removes via chip-remove', async () => {
      const r = renderHost(MultiObjectHost);
      r.instance.value.set([CITIES[0]!, CITIES[2]!]);
      await flush(r.fixture);

      expect(document.querySelector('[data-test-chip="paris"]')).not.toBeNull();
      expect(document.querySelector('[data-test-chip="rome"]')).not.toBeNull();
      expect(document.querySelector('[data-test-chip="berlin"]')).toBeNull();

      document.querySelector<HTMLButtonElement>('[data-test-remove="rome"]')!.click();
      await flush(r.fixture);
      expect(r.instance.value().map((c) => c.id)).toEqual(['paris']);
    });
  });

  describe('reactive updates', () => {
    it('an object value write reaches data-state', async () => {
      const r = renderHost(ObjectHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      r.instance.value.set([{ id: 'rome', name: 'Rome' }]);
      await flush(r.fixture);

      // data-state reflects membership in value() regardless of mode —
      // that's the canonical CSS hook. aria-selected follows the
      // activedescendant in single mode, so we stay off it here.
      const rome = document.querySelector<HTMLElement>('[data-test-id="rome"]')!;
      expect(rome.getAttribute('data-state')).toBe('checked');
    });
  });
});

describe('ForComboboxStatus', () => {
  afterEachOverlayCleanup();

  @Component({
    imports: [
      ForCombobox,
      ForComboboxInput,
      ForComboboxContent,
      ForComboboxOption,
      ForComboboxStatus,
    ],
    template: `
      <div forCombobox [(open)]="open" [(query)]="query">
        <input forComboboxInput />
        @if (open()) {
          <div forComboboxContent>
            <div data-test-id="status" forComboboxStatus #status="forComboboxStatus">
              @if (loading()) {
                Searching…
              } @else if (status.count() === 0) {
                No matches.
              } @else {
                {{ status.count() }} results.
              }
            </div>
            @for (it of filtered(); track it) {
              <div [attr.data-test-id]="it" forComboboxOption [value]="it" [label]="it">
                {{ it }}
              </div>
            }
          </div>
        }
      </div>
    `,
  })
  class StatusHost {
    readonly open = signal(true);
    readonly query = signal('');
    readonly loading = signal(false);
    readonly items = signal<readonly string[]>(['apple', 'apricot', 'banana']);
    readonly filtered = computed(() => {
      const q = this.query().toLowerCase();
      return this.items().filter((it) => it.includes(q));
    });
  }

  function statusEl(): HTMLElement {
    const el = document.querySelector<HTMLElement>('[data-test-id="status"]');
    if (!el) throw new Error('Status element not found.');
    return el;
  }

  it('declares role=status as its only live-region channel', async () => {
    const r = renderHost(StatusHost);
    await flush(r.fixture);
    const el = statusEl();

    expect(el.getAttribute('role')).toBe('status');
    expect(el.hasAttribute('aria-live')).toBe(false);
    expect(el.hasAttribute('aria-atomic')).toBe(false);
  });

  it('exposes a live count signal that reflects ctx.options().length', async () => {
    const r = renderHost(StatusHost);
    await flush(r.fixture);

    expect(statusEl().textContent?.trim()).toMatch(/^3 results\.$/);

    r.instance.query.set('ap');
    await flush(r.fixture);
    expect(statusEl().textContent?.trim()).toMatch(/^2 results\.$/);

    r.instance.query.set('zzz');
    await flush(r.fixture);
    expect(statusEl().textContent?.trim()).toMatch(/^No matches\.$/);
  });

  it('hosts the projected loading message when the consumer sets a loading flag', async () => {
    const r = renderHost(StatusHost);
    r.instance.loading.set(true);
    await flush(r.fixture);
    expect(statusEl().textContent?.trim()).toMatch(/^Searching…$/);
  });

  describe('virtualized listbox (#2146)', () => {
    @Component({
      imports: [
        ForCombobox,
        ForComboboxInput,
        ForComboboxContent,
        ForComboboxOption,
        ForComboboxStatus,
        ForComboboxVirtualized,
      ],
      template: `
        <div forCombobox forComboboxVirtualized [(open)]="open" [totalCount]="total()">
          <input forComboboxInput />
          @if (open()) {
            <div forComboboxContent>
              <div data-test-id="status" forComboboxStatus #status="forComboboxStatus">
                {{ status.count() }} results.
              </div>
              @for (index of window(); track index) {
                <div forComboboxOption [value]="'item-' + index" [label]="'Item ' + index">
                  Item {{ index }}
                </div>
              }
            </div>
          }
        </div>
      `,
    })
    class VirtualizedStatusHost {
      readonly open = signal(true);
      readonly total = signal(1000);
      readonly window = signal<readonly number[]>([0, 1, 2]);
    }

    it('counts the total results rather than the rendered window', async () => {
      const r = renderHost(VirtualizedStatusHost);
      await flush(r.fixture);

      expect(statusEl().textContent?.trim()).toBe('1000 results.');
    });

    it('keeps the announced count when the rendered window resizes', async () => {
      const r = renderHost(VirtualizedStatusHost);
      await flush(r.fixture);

      r.instance.window.set([0, 1, 2, 3]);
      await flush(r.fixture);
      expect(statusEl().textContent?.trim()).toBe('1000 results.');

      r.instance.total.set(40);
      await flush(r.fixture);
      expect(statusEl().textContent?.trim()).toBe('40 results.');
    });
  });

  it('throws when used outside [forCombobox]', () => {
    @Component({
      imports: [ForComboboxStatus],
      template: `<div forComboboxStatus></div>`,
    })
    class Orphan {}

    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    expect(() => TestBed.createComponent(Orphan)).toThrow(
      /\[forty-cdk\/combobox\] FORCDK-COMBOBOX-003: ForComboboxStatus must be used inside a \[forCombobox\] element\./,
    );
  });

  describe('reactive updates', () => {
    it('the status count tracks the option list', async () => {
      const r = renderHost(StatusHost);
      await flush(r.fixture);

      expect(statusEl().textContent?.trim()).toMatch(/^3 results\.$/);
      r.instance.items.set(['apple']);
      await flush(r.fixture);
      expect(statusEl().textContent?.trim()).toMatch(/^1 results\.$/);
    });
  });
});

describe('ForComboboxIndicator', () => {
  afterEachOverlayCleanup();

  @Component({
    imports: [
      ForCombobox,
      ForComboboxInput,
      ForComboboxContent,
      ForComboboxOption,
      ForComboboxIndicator,
    ],
    template: `
      <div forCombobox [(open)]="open" [(value)]="value">
        <input forComboboxInput />
        @if (open()) {
          <div forComboboxContent>
            <div data-test-id="apple" forComboboxOption value="apple" label="Apple">
              <span data-test-id="apple-ind" forComboboxIndicator>✓</span>
              Apple
            </div>
            <div data-test-id="banana" forComboboxOption value="banana" label="Banana">
              <span data-test-id="banana-ind" forComboboxIndicator class="consumer-flex">✓</span>
              Banana
            </div>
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

  it('hides while unselected and shows when the option enters value()', async () => {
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

  it('throws when used outside [forComboboxOption]', () => {
    @Component({
      imports: [ForComboboxIndicator],
      template: `<span forComboboxIndicator></span>`,
    })
    class Orphan {}

    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    expect(() => TestBed.createComponent(Orphan)).toThrow(
      /\[forty-cdk\/combobox\] FORCDK-COMBOBOX-006: ForComboboxIndicator must be used inside a \[forComboboxOption\] element\./,
    );
  });

  it('resolves a subclassed option via the re-provided FOR_COMBOBOX_OPTION token', async () => {
    @Directive({
      selector: '[testComboboxOption]',
      providers: [{ provide: FOR_COMBOBOX_OPTION, useExisting: TestComboboxOption }],
    })
    class TestComboboxOption extends ForComboboxOption {}

    @Component({
      imports: [
        ForCombobox,
        ForComboboxInput,
        ForComboboxContent,
        TestComboboxOption,
        ForComboboxIndicator,
      ],
      template: `
        <div forCombobox [(open)]="open" [(value)]="value">
          <input forComboboxInput />
          @if (open()) {
            <div forComboboxContent>
              <div data-test-id="apple" testComboboxOption value="apple" label="Apple">
                <span data-test-id="apple-ind" forComboboxIndicator>✓</span>
                Apple
              </div>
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
    it('flips indicator visibility on a value change', async () => {
      const r = renderHost(IndicatorHost);
      await flush(r.fixture);

      expect(indicator('apple-ind').hasAttribute('hidden')).toBe(true);
      r.instance.value.set(['apple']);
      await flush(r.fixture);
      expect(indicator('apple-ind').hasAttribute('hidden')).toBe(false);
    });
  });
});

describe('ForCombobox virtualization', () => {
  afterEachOverlayCleanup();

  // Synthetic 100-item source. Cherry at index 3 is disabled across all
  // tests so virtualized navigation has a stable disabled boundary.
  interface VItem {
    readonly id: string;
    readonly label: string;
    readonly disabled?: boolean;
  }
  const TOTAL = 100;
  const ITEMS: readonly VItem[] = Array.from({ length: TOTAL }, (_, i) => ({
    id: `item-${i}`,
    label: `Item ${i}`,
    disabled: i === 3,
  }));

  /**
   * Synthetic virtualizer host: renders only `[start, end)` of the source
   * array but exposes the full `totalCount` to the directive. Tracks
   * `(scrollToIndex)` emissions and lets tests advance the visible range.
   */
  @Component({
    imports: [
      ForCombobox,
      ForComboboxInput,
      ForComboboxContent,
      ForComboboxOption,
      ForComboboxVirtualized,
    ],
    template: `
      <div
        forCombobox
        forComboboxVirtualized
        [(query)]="query"
        [(value)]="value"
        [(open)]="open"
        [totalCount]="ITEMS.length"
        [visibleRange]="range()"
        (scrollToIndex)="onScrollToIndex($event)"
      >
        <input forComboboxInput />
        @if (open()) {
          <div forComboboxContent>
            @for (it of windowed(); track it.id) {
              <div
                [attr.data-test-id]="it.id"
                forComboboxOption
                [value]="it.id"
                [label]="it.label"
                [posInSet]="it.posInSet"
                [disabled]="!!it.disabled"
              >
                {{ it.label }}
              </div>
            }
          </div>
        }
      </div>
    `,
  })
  class VirtHost {
    readonly query = signal('');
    readonly value = signal<readonly string[]>([]);
    readonly open = signal(false);
    readonly ITEMS = ITEMS;
    readonly range = signal<readonly [number, number]>([0, 10]);
    readonly scrollToIndexCalls: number[] = [];

    readonly windowed = computed<readonly (VItem & { posInSet: number })[]>(() => {
      const [start, end] = this.range();
      return ITEMS.slice(start, end).map((it, i) => ({ ...it, posInSet: start + i }));
    });

    deferScroll = false;

    onScrollToIndex(idx: number): void {
      this.scrollToIndexCalls.push(idx);
      if (this.deferScroll) {
        return;
      }
      // Mimic a virtualizer: scroll the requested index into a 10-row
      // window centered around it.
      const start = Math.max(0, Math.min(ITEMS.length - 10, idx - 5));
      this.range.set([start, start + 10]);
    }
  }

  it('emits aria-setsize / aria-posinset on options only, never on the role=listbox container (issue #1145 item 10)', async () => {
    const r = renderHost(VirtHost);
    r.instance.open.set(true);
    await flush(r.fixture);

    const content = document.querySelector<HTMLElement>('[forComboboxContent]')!;
    expect(content.getAttribute('role')).toBe('listbox');
    expect(content.getAttribute('aria-setsize')).toBeNull();

    const item0 = document.querySelector<HTMLElement>('[data-test-id="item-0"]')!;
    expect(item0.getAttribute('aria-posinset')).toBe('1');
    expect(item0.getAttribute('aria-setsize')).toBe('100');

    const item5 = document.querySelector<HTMLElement>('[data-test-id="item-5"]')!;
    expect(item5.getAttribute('aria-posinset')).toBe('6');
  });

  describe('aria-posinset fallback (issue #1145 item 6)', () => {
    @Component({
      imports: [
        ForCombobox,
        ForComboboxInput,
        ForComboboxContent,
        ForComboboxOption,
        ForComboboxVirtualized,
      ],
      template: `
        <div forCombobox forComboboxVirtualized [(open)]="open" [totalCount]="100">
          <input forComboboxInput />
          @if (open()) {
            <div forComboboxContent>
              @for (row of rows; track row.id) {
                <div
                  [attr.data-test-id]="row.id"
                  forComboboxOption
                  [value]="row.id"
                  [label]="row.label"
                >
                  {{ row.label }}
                </div>
              }
            </div>
          }
        </div>
      `,
    })
    class VirtNoPosHost {
      readonly open = signal(false);
      readonly rows = [
        { id: 'row-a', label: 'Row A' },
        { id: 'row-b', label: 'Row B' },
      ];
    }

    it('emits null (not the window-relative DOM index) when virtualizing without an explicit posInSet', async () => {
      const r = renderHost(VirtNoPosHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const rowA = document.querySelector<HTMLElement>('[data-test-id="row-a"]')!;
      const rowB = document.querySelector<HTMLElement>('[data-test-id="row-b"]')!;
      expect(rowA.getAttribute('aria-posinset')).toBeNull();
      expect(rowB.getAttribute('aria-posinset')).toBeNull();
      expect(rowA.getAttribute('aria-setsize')).toBe('100');
    });
  });

  describe('picker-anatomy listbox container (issue #1145 item 10)', () => {
    @Component({
      imports: [
        ForCombobox,
        ForComboboxTrigger,
        ForComboboxInput,
        ForComboboxContent,
        ForComboboxList,
        ForComboboxOption,
        ForComboboxVirtualized,
      ],
      template: `
        <div
          forCombobox
          forComboboxVirtualized
          [(open)]="open"
          [totalCount]="ITEMS.length"
          [visibleRange]="range()"
        >
          <button forComboboxTrigger>Pick</button>
          @if (open()) {
            <div forComboboxContent>
              <input forComboboxInput />
              <div forComboboxList>
                @for (it of windowed(); track it.id) {
                  <div
                    [attr.data-test-id]="it.id"
                    forComboboxOption
                    [value]="it.id"
                    [label]="it.label"
                    [posInSet]="it.posInSet"
                    [disabled]="!!it.disabled"
                  >
                    {{ it.label }}
                  </div>
                }
              </div>
            </div>
          }
        </div>
      `,
    })
    class VirtPickerHost {
      readonly open = signal(false);
      readonly ITEMS = ITEMS;
      readonly range = signal<readonly [number, number]>([0, 10]);
      readonly windowed = computed<readonly (VItem & { posInSet: number })[]>(() => {
        const [start, end] = this.range();
        return ITEMS.slice(start, end).map((it, i) => ({ ...it, posInSet: start + i }));
      });
    }

    it('carries no aria-setsize on the role=listbox list; its options do', async () => {
      const r = renderHost(VirtPickerHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const list = document.querySelector<HTMLElement>('[forComboboxList]')!;
      expect(list.getAttribute('role')).toBe('listbox');
      expect(list.getAttribute('aria-setsize')).toBeNull();

      const item0 = document.querySelector<HTMLElement>('[data-test-id="item-0"]')!;
      expect(item0.getAttribute('aria-setsize')).toBe('100');
      expect(item0.getAttribute('aria-posinset')).toBe('1');
    });
  });

  it('navigation past the rendered window emits (scrollToIndex)', async () => {
    const r = renderHost(VirtHost);
    r.instance.open.set(true);
    await flush(r.fixture);
    // Auto-highlight has activeId on item-0. Visible window is [0, 10).
    const input = getInput();
    input.focus();

    // Press End → last enabled (index 99). Out of window → emits scrollToIndex.
    pressKey(input, 'End');
    await flush(r.fixture);
    expect(r.instance.scrollToIndexCalls).toContain(99);

    // The host advances the window to [89, 99]. Once item-99 mounts, the
    // pending pos resolves to its id.
    const item99 = document.querySelector<HTMLElement>('[data-test-id="item-99"]')!;
    expect(input.getAttribute('aria-activedescendant')).toBe(item99.id);
  });

  it('drops a pending off-window move when the consumer closes through [(open)]', async () => {
    const r = renderHost(VirtHost);
    r.instance.deferScroll = true;
    r.instance.open.set(true);
    await flush(r.fixture);
    const input = getInput();
    input.focus();

    pressKey(input, 'End');
    await flush(r.fixture);
    expect(r.instance.scrollToIndexCalls).toContain(99);
    expect(document.querySelector('[data-test-id="item-99"]')).toBeNull();

    r.instance.open.set(false);
    await flush(r.fixture);
    r.instance.range.set([90, 100]);
    r.instance.open.set(true);
    await flush(r.fixture);

    const item90 = document.querySelector<HTMLElement>('[data-test-id="item-90"]')!;
    expect(input.getAttribute('aria-activedescendant')).toBe(item90.id);
  });

  it('scrolling the active option out of view does not snap the window back to the top', async () => {
    const r = renderHost(VirtHost);
    r.instance.open.set(true);
    await flush(r.fixture);
    // Auto-highlight seeded item-0 in the initial [0, 10) window.
    const input = getInput();
    expect(input.getAttribute('aria-activedescendant')).toBe(
      document.querySelector<HTMLElement>('[data-test-id="item-0"]')!.id,
    );

    // Consumer scrolls: advance the rendered window so item-0 unmounts. This
    // clears the activedescendant and re-enters the auto-highlight branch.
    r.instance.scrollToIndexCalls.length = 0;
    r.instance.range.set([30, 40]);
    await flush(r.fixture);

    // The directive must not ask the consumer to scroll back to the top...
    expect(r.instance.scrollToIndexCalls).toEqual([]);
    // ...the window stays where the user left it...
    expect(document.querySelector('[data-test-id="item-0"]')).toBeNull();
    // ...and the highlight rides the topmost rendered row.
    const item30 = document.querySelector<HTMLElement>('[data-test-id="item-30"]')!;
    expect(input.getAttribute('aria-activedescendant')).toBe(item30.id);
  });

  it('in-window navigation skips disabled options and stays inside the visible range', async () => {
    const r = renderHost(VirtHost);
    r.instance.open.set(true);
    await flush(r.fixture);
    const input = getInput();
    input.focus();

    // Auto-highlight is item-0. ArrowDown three times: 0 → 1 → 2 → 4 (3 disabled).
    pressKey(input, 'ArrowDown');
    await flush(r.fixture);
    expect(input.getAttribute('aria-activedescendant')).toBe(
      document.querySelector<HTMLElement>('[data-test-id="item-1"]')!.id,
    );
    pressKey(input, 'ArrowDown');
    await flush(r.fixture);
    expect(input.getAttribute('aria-activedescendant')).toBe(
      document.querySelector<HTMLElement>('[data-test-id="item-2"]')!.id,
    );
    pressKey(input, 'ArrowDown');
    await flush(r.fixture);
    expect(input.getAttribute('aria-activedescendant')).toBe(
      document.querySelector<HTMLElement>('[data-test-id="item-4"]')!.id,
    );
    expect(r.instance.scrollToIndexCalls).toEqual([]);
  });

  // Off-window entry merging and the label cache's bounds are covered by
  // `combobox-snapshot.spec.ts` directly against `LabelCache` and
  // `mergeOffWindowEntries` (see `completionEntries` / `snapshotByPos and merged
  // label resolution`). Re-asserting via `directive.completionEntries()` from
  // this spec would duplicate that coverage AND reach into a directive-internal
  // signal — the headless contract is the DOM (`aria-activedescendant`, inline
  // autocomplete completion, etc.), not the cache shape.

  describe('inline autocomplete against off-window options (#1389 item 3)', () => {
    interface WItem {
      readonly id: string;
      readonly label: string;
      readonly disabled?: boolean;
    }
    const WORDS: readonly WItem[] = [
      { id: 'apple', label: 'Apple' },
      { id: 'banana', label: 'Banana' },
      { id: 'cherry', label: 'Cherry', disabled: true },
      { id: 'date', label: 'Date' },
      { id: 'elderberry', label: 'Elderberry' },
    ];

    @Component({
      imports: [
        ForCombobox,
        ForComboboxInput,
        ForComboboxContent,
        ForComboboxOption,
        ForComboboxVirtualized,
      ],
      template: `
        <div
          forCombobox
          forComboboxVirtualized
          [(query)]="query"
          [(value)]="value"
          [(open)]="open"
          [autocompleteMode]="'both'"
          [totalCount]="WORDS.length"
          [visibleRange]="range()"
        >
          <input forComboboxInput />
          @if (open()) {
            <div forComboboxContent>
              @for (it of windowed(); track it.id) {
                <div
                  [attr.data-test-id]="it.id"
                  forComboboxOption
                  [value]="it.id"
                  [label]="it.label"
                  [posInSet]="it.posInSet"
                  [disabled]="!!it.disabled"
                >
                  {{ it.label }}
                </div>
              }
            </div>
          }
        </div>
      `,
    })
    class VirtInlineHost {
      readonly query = signal('');
      readonly value = signal<readonly string[]>([]);
      readonly open = signal(false);
      readonly WORDS = WORDS;
      readonly range = signal<readonly [number, number]>([0, 3]);
      readonly windowed = computed<readonly (WItem & { posInSet: number })[]>(() => {
        const [start, end] = this.range();
        return WORDS.slice(start, end).map((it, i) => ({ ...it, posInSet: start + i }));
      });
    }

    it('completes against an enabled option scrolled out of the live window', async () => {
      const r = renderHost(VirtInlineHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      r.instance.range.set([3, 5]);
      await flush(r.fixture);
      expect(document.querySelector('[data-test-id="apple"]')).toBeNull();

      const input = getInput();
      input.focus();
      typeInto(input, 'app');
      await flush(r.fixture);

      expect(input.value).toBe('Apple');
      expect(input.selectionStart).toBe(3);
      expect(input.selectionEnd).toBe(5);
    });

    it('skips a disabled off-window option instead of completing to it', async () => {
      const r = renderHost(VirtInlineHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      r.instance.range.set([3, 5]);
      await flush(r.fixture);
      expect(document.querySelector('[data-test-id="cherry"]')).toBeNull();

      const input = getInput();
      input.focus();
      typeInto(input, 'che');
      await flush(r.fixture);

      expect(input.value).toBe('che');
    });
  });

  it('virtualized navigation works', async () => {
    const r = renderHost(VirtHost);
    r.instance.open.set(true);
    await flush(r.fixture);

    const input = getInput();
    input.focus();
    pressKey(input, 'End');
    await flush(r.fixture);

    expect(r.instance.scrollToIndexCalls.at(-1)).toBe(99);
    const item99 = document.querySelector<HTMLElement>('[data-test-id="item-99"]')!;
    expect(input.getAttribute('aria-activedescendant')).toBe(item99.id);
  });
});

describe('picker anatomy is reactive, not a construction-time snapshot (#1581)', () => {
  // Both pieces are gated so a test can decide, per pass, which of them exists.
  // The content is declared FIRST, so flipping both flags together mounts it
  // before the trigger registers — the ordering the picker anatomy used to be
  // frozen against.
  @Component({
    imports: [
      ForCombobox,
      ForComboboxInput,
      ForComboboxContent,
      ForComboboxList,
      ForComboboxTrigger,
    ],
    template: `
      <div
        forCombobox
        [(open)]="open"
        (autoFocusOnOpen)="onAutoFocusOnOpen()"
        (autoFocusOnClose)="onAutoFocusOnClose()"
      >
        @if (open()) {
          <div forComboboxContent>
            <input forComboboxInput data-test-id="picker-input" />
            <div forComboboxList></div>
          </div>
        }
        @if (showTrigger()) {
          <button forComboboxTrigger data-test-id="trigger"></button>
        }
      </div>
    `,
  })
  class PickerOrderHost {
    readonly open = signal(false);
    readonly showTrigger = signal(false);
    autoFocusOnOpenCount = 0;
    autoFocusOnCloseCount = 0;

    onAutoFocusOnOpen(): void {
      this.autoFocusOnOpenCount++;
    }

    onAutoFocusOnClose(): void {
      this.autoFocusOnCloseCount++;
    }
  }

  @Component({
    imports: [ForCombobox, ForComboboxInput, ForComboboxContent, ForComboboxOption],
    template: `
      <div
        forCombobox
        [(open)]="open"
        (autoFocusOnOpen)="onAutoFocusOnOpen()"
        (autoFocusOnClose)="onAutoFocusOnClose()"
      >
        <input forComboboxInput data-test-id="editable-input" />
        @if (open()) {
          <div forComboboxContent>
            <div forComboboxOption value="apple" label="Apple">Apple</div>
          </div>
        }
      </div>
    `,
  })
  class EditableHost {
    readonly open = signal(true);
    autoFocusOnOpenCount = 0;
    autoFocusOnCloseCount = 0;

    onAutoFocusOnOpen(): void {
      this.autoFocusOnOpenCount++;
    }

    onAutoFocusOnClose(): void {
      this.autoFocusOnCloseCount++;
    }
  }

  function pickerInput(): HTMLInputElement {
    return document.querySelector<HTMLInputElement>('[data-test-id="picker-input"]')!;
  }
  function pickerTrigger(): HTMLButtonElement {
    return document.querySelector<HTMLButtonElement>('[data-test-id="trigger"]')!;
  }

  afterEachOverlayCleanup();

  it('wires the whole focus bundle when the trigger registers after the content', async () => {
    const r = renderHost(PickerOrderHost);
    await flush(r.fixture);

    r.instance.open.set(true);
    r.instance.showTrigger.set(true);
    await flush(r.fixture);

    expect(document.activeElement).toBe(pickerInput());
    expect(r.instance.autoFocusOnOpenCount).toBe(1);

    r.instance.open.set(false);
    await flush(r.fixture);

    expect(document.activeElement).toBe(pickerTrigger());
    expect(r.instance.autoFocusOnCloseCount).toBe(1);
  });

  it('does not report the registration order as an authoring error', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const r = renderHost(PickerOrderHost);
    r.instance.open.set(true);
    await flush(r.fixture);

    r.instance.showTrigger.set(true);
    await flush(r.fixture);

    expect(warn).not.toHaveBeenCalled();
  });

  it('upgrades an already-open surface when the trigger arrives late', async () => {
    const r = renderHost(PickerOrderHost);
    r.instance.open.set(true);
    await flush(r.fixture);

    const input = pickerInput();
    input.focus();
    expect(r.instance.autoFocusOnOpenCount).toBe(0);
    const inputFocus = vi.spyOn(input, 'focus');

    r.instance.showTrigger.set(true);
    await flush(r.fixture);

    // The mount-time focus move is spent: a trigger arriving in a later pass
    // must not re-run it on a surface the user is already interacting with.
    expect(r.instance.open()).toBe(true);
    expect(inputFocus).not.toHaveBeenCalled();
    expect(r.instance.autoFocusOnOpenCount).toBe(0);

    r.instance.open.set(false);
    await flush(r.fixture);

    expect(document.activeElement).toBe(pickerTrigger());
    expect(r.instance.autoFocusOnCloseCount).toBe(1);
  });

  it('moves focus into the input on the next open after a late trigger', async () => {
    const r = renderHost(PickerOrderHost);
    r.instance.open.set(true);
    await flush(r.fixture);
    r.instance.showTrigger.set(true);
    await flush(r.fixture);
    r.instance.open.set(false);
    await flush(r.fixture);

    r.instance.open.set(true);
    await flush(r.fixture);

    expect(document.activeElement).toBe(pickerInput());
    expect(r.instance.autoFocusOnOpenCount).toBe(1);
  });

  it('leaves the editable anatomy with no imperative move and no hooks', async () => {
    const r = renderHost(EditableHost);
    await flush(r.fixture);

    const input = r.query<HTMLInputElement>('[data-test-id="editable-input"]')!;
    input.focus();

    r.instance.open.set(false);
    await flush(r.fixture);

    expect(document.activeElement).toBe(input);
    expect(r.instance.autoFocusOnOpenCount).toBe(0);
    expect(r.instance.autoFocusOnCloseCount).toBe(0);
  });
});

describe('ForCombobox inside a [forField]', () => {
  describe('editable anatomy', () => {
    @Component({
      imports: [
        ForCombobox,
        ForComboboxInput,
        ForField,
        ForLabel,
        ForFieldDescription,
        ForFieldError,
      ],
      template: `
        <div forField>
          <label forLabel data-test-id="label">Fruit</label>
          <div forCombobox [invalid]="invalid()">
            <input forComboboxInput data-test-id="input" />
          </div>
          <p forFieldDescription data-test-id="desc">Choose one.</p>
          <p forFieldError data-test-id="error">Required.</p>
        </div>
      `,
    })
    class FieldHost {
      readonly invalid = signal(false);
    }

    // Non-`<label>` label element forwards the click to the input via
    // `clickControl()` instead of the native `for` association.
    @Component({
      imports: [ForCombobox, ForComboboxInput, ForField, ForLabel],
      template: `
        <div forField>
          <span forLabel data-test-id="label">Fruit</span>
          <div forCombobox>
            <input forComboboxInput data-test-id="input" />
          </div>
        </div>
      `,
    })
    class SpanLabelHost {}

    const wrapper = (el: HTMLElement) => el.querySelector<HTMLElement>('[forCombobox]')!;
    const input = (el: HTMLElement) =>
      el.querySelector<HTMLInputElement>('[data-test-id="input"]')!;
    const label = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-test-id="label"]')!;

    it('lands aria-labelledby/aria-describedby on the input, not the wrapper', () => {
      const { el } = renderHost(FieldHost);
      const i = input(el);
      const w = wrapper(el);

      expect(i.getAttribute('aria-labelledby')).toBe(label(el).id);
      expect(i.getAttribute('aria-describedby')).toBe(
        el.querySelector('[data-test-id="desc"]')!.id,
      );
      expect(w.hasAttribute('aria-labelledby')).toBe(false);
      expect(w.hasAttribute('aria-describedby')).toBe(false);
    });

    it('points the label `for` at the input id', () => {
      const { el } = renderHost(FieldHost);
      expect(label(el).getAttribute('for')).toBe(input(el).id);
    });

    it('focuses the input when the label is clicked', () => {
      const { el } = renderHost(SpanLabelHost);
      const i = input(el);

      label(el).click();
      expect(document.activeElement).toBe(i);
    });

    describe('pressing the label inside a focusable container (issue #2010)', () => {
      @Component({
        imports: [...BASE_IMPORTS, ForField, ForLabel],
        template: `
          <div role="dialog" tabindex="-1" aria-label="Filter">
            <div forField>
              <span forLabel data-test-id="label">Fruit</span>
              <div forCombobox [open]="open()" (openChange)="onOpenChange($event)">
                <input forComboboxInput data-test-id="input" />
                @if (open()) {
                  <div forComboboxContent>
                    <div forComboboxOption value="apple">Apple</div>
                  </div>
                }
              </div>
            </div>
          </div>
        `,
      })
      class EditableFilterHost {
        readonly open = signal(false);
        readonly openChanges: boolean[] = [];
        onOpenChange(open: boolean): void {
          this.openChanges.push(open);
          this.open.set(open);
        }
      }

      afterEachOverlayCleanup();

      it('focuses the input and leaves an open listbox open', async () => {
        const r = renderHost(EditableFilterHost);
        r.instance.open.set(true);
        await flush(r.fixture);
        input(r.el).focus();

        pressWithMouse(label(r.el));
        await flush(r.fixture);

        expect(r.instance.openChanges).toEqual([]);
        expect(document.querySelector('[forComboboxContent]')).not.toBeNull();
        expect(document.activeElement).toBe(input(r.el));
      });
    });

    it('targets aria-errormessage at the error on the input while invalid', async () => {
      const r = renderHost(FieldHost);
      const i = input(r.el);
      const error = r.el.querySelector<HTMLElement>('[data-test-id="error"]')!;

      expect(i.hasAttribute('aria-errormessage')).toBe(false);
      r.instance.invalid.set(true);
      await flush(r.fixture);

      expect(i.getAttribute('aria-errormessage')).toBe(error.id);
      expect(i.getAttribute('aria-describedby')).toContain(error.id);
    });
  });

  describe('picker anatomy (issue #1942)', () => {
    const PICKER_FIELD_IMPORTS = [
      ForCombobox,
      ForComboboxTrigger,
      ForComboboxContent,
      ForComboboxInput,
      ForComboboxList,
      ForField,
      ForLabel,
    ];

    @Component({
      host: { 'data-fixture': 'picker-field-host' },
      imports: PICKER_FIELD_IMPORTS,
      template: `
        <div forField>
          <span forLabel data-test-id="label">Fruit</span>
          <div forCombobox [(open)]="open">
            <button forComboboxTrigger data-test-id="trigger">Pick a fruit</button>
            @if (open()) {
              <div forComboboxContent>
                <input forComboboxInput data-test-id="input" />
                <div forComboboxList></div>
              </div>
            }
          </div>
        </div>
      `,
    })
    class PickerFieldHost {
      readonly open = signal(false);
    }

    @Component({
      host: { 'data-fixture': 'native-label-picker-field-host' },
      imports: PICKER_FIELD_IMPORTS,
      template: `
        <div forField>
          <label forLabel data-test-id="label">Fruit</label>
          <div forCombobox [(open)]="open">
            <button forComboboxTrigger data-test-id="trigger">Pick a fruit</button>
            @if (open()) {
              <div forComboboxContent>
                <input forComboboxInput data-test-id="input" />
                <div forComboboxList></div>
              </div>
            }
          </div>
        </div>
      `,
    })
    class NativeLabelPickerFieldHost {
      readonly open = signal(false);
    }

    const labelOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-test-id="label"]')!;
    const triggerOf = (el: HTMLElement) =>
      el.querySelector<HTMLButtonElement>('[data-test-id="trigger"]')!;
    const wrapperOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[forCombobox]')!;
    const pickerInput = () => document.querySelector<HTMLInputElement>('[data-test-id="input"]');
    const idHolders = (id: string) => document.querySelectorAll(`[id="${id}"]`);

    afterEachOverlayCleanup();

    it('names the trigger while the panel keeps the input unmounted', async () => {
      const r = renderHost(PickerFieldHost);
      await flush(r.fixture);

      expect(pickerInput()).toBeNull();
      expect(triggerOf(r.el).getAttribute('aria-labelledby')).toBe(labelOf(r.el).id);
      expect(wrapperOf(r.el).hasAttribute('aria-labelledby')).toBe(false);
    });

    it('points the label `for` at the trigger while the panel is closed', async () => {
      const r = renderHost(NativeLabelPickerFieldHost);
      await flush(r.fixture);

      const trigger = triggerOf(r.el);
      expect(trigger.id).not.toBe('');
      expect(labelOf(r.el).getAttribute('for')).toBe(trigger.id);
    });

    it('opens the listbox and focuses the input when the label is clicked', async () => {
      const r = renderHost(PickerFieldHost);
      await flush(r.fixture);

      labelOf(r.el).click();
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(document.activeElement).toBe(pickerInput());
    });

    it('migrates the association onto the input on open, leaving one id holder', async () => {
      const r = renderHost(PickerFieldHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const input = pickerInput()!;
      expect(input.getAttribute('aria-labelledby')).toBe(labelOf(r.el).id);
      expect(triggerOf(r.el).hasAttribute('aria-labelledby')).toBe(false);
      expect(idHolders(input.id)).toHaveLength(1);
    });

    it('hands the association back to the trigger when the panel closes', async () => {
      const r = renderHost(PickerFieldHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      r.instance.open.set(false);
      await flush(r.fixture);

      const trigger = triggerOf(r.el);
      expect(trigger.getAttribute('aria-labelledby')).toBe(labelOf(r.el).id);
      expect(idHolders(trigger.id)).toHaveLength(1);
    });

    it('moves focus-on-error to the trigger while the panel is closed', async () => {
      const r = renderHost(PickerFieldHost);
      await flush(r.fixture);
      const combobox = r.fixture.debugElement
        .query(By.directive(ForCombobox))
        .injector.get(ForCombobox);

      combobox.focus();

      expect(document.activeElement).toBe(triggerOf(r.el));
    });

    describe('pressing the label inside a focusable container (issue #2010)', () => {
      @Component({
        host: { 'data-fixture': 'span-label-picker-filter-host' },
        imports: PICKER_FIELD_IMPORTS,
        template: `
          <div role="dialog" tabindex="-1" aria-label="Filter">
            <div forField>
              <span forLabel data-test-id="label">Fruit</span>
              <div forCombobox [open]="open()" (openChange)="onOpenChange($event)">
                <button forComboboxTrigger data-test-id="trigger">Pick a fruit</button>
                @if (open()) {
                  <div forComboboxContent>
                    <input forComboboxInput data-test-id="input" />
                    <div forComboboxList></div>
                  </div>
                }
              </div>
            </div>
          </div>
        `,
      })
      class SpanLabelPickerFilterHost {
        readonly open = signal(false);
        readonly openChanges: boolean[] = [];
        onOpenChange(open: boolean): void {
          this.openChanges.push(open);
          this.open.set(open);
        }
      }

      @Component({
        host: { 'data-fixture': 'native-label-picker-filter-host' },
        imports: PICKER_FIELD_IMPORTS,
        template: `
          <div role="dialog" tabindex="-1" aria-label="Filter">
            <div forField>
              <label forLabel data-test-id="label">Fruit</label>
              <div forCombobox [open]="open()" (openChange)="onOpenChange($event)">
                <button forComboboxTrigger data-test-id="trigger">Pick a fruit</button>
                @if (open()) {
                  <div forComboboxContent>
                    <input forComboboxInput data-test-id="input" />
                    <div forComboboxList></div>
                  </div>
                }
              </div>
            </div>
          </div>
        `,
      })
      class NativeLabelPickerFilterHost {
        readonly open = signal(false);
        readonly openChanges: boolean[] = [];
        onOpenChange(open: boolean): void {
          this.openChanges.push(open);
          this.open.set(open);
        }
      }

      @Component({
        imports: PICKER_FIELD_IMPORTS,
        template: `
          <div role="dialog" tabindex="-1" aria-label="Filter">
            <div forField>
              <div forLabel>
                <span data-test-id="text">Fruit</span>
                <div forCombobox [open]="open()" (openChange)="onOpenChange($event)">
                  <button forComboboxTrigger data-test-id="trigger">Pick a fruit</button>
                  @if (open()) {
                    <div forComboboxContent>
                      <input forComboboxInput data-test-id="input" />
                      <div forComboboxList></div>
                    </div>
                  }
                </div>
              </div>
            </div>
          </div>
        `,
      })
      class WrappingLabelPickerFilterHost {
        readonly open = signal(false);
        readonly openChanges: boolean[] = [];
        onOpenChange(open: boolean): void {
          this.openChanges.push(open);
          this.open.set(open);
        }
      }

      for (const [shape, host] of [
        ['a non-<label> [forLabel]', SpanLabelPickerFilterHost],
        ['a native <label forLabel>', NativeLabelPickerFilterHost],
      ] as const) {
        it(`toggles through the trigger once per press of ${shape}, open or closed`, async () => {
          const r = renderHost(host);
          await flush(r.fixture);
          const press = async () => {
            pressWithMouse(labelOf(r.el));
            await flush(r.fixture);
          };

          await press();
          expect(r.instance.openChanges).toEqual([true]);
          expect(document.activeElement).toBe(pickerInput());

          await press();
          expect(r.instance.openChanges).toEqual([true, false]);
          expect(pickerInput()).toBeNull();
          expect(document.activeElement).toBe(triggerOf(r.el));

          await press();
          expect(r.instance.openChanges).toEqual([true, false, true]);
          expect(document.activeElement).toBe(pickerInput());
        });
      }

      it('toggles once when the trigger inside a wrapping label is pressed', async () => {
        const r = renderHost(WrappingLabelPickerFilterHost);
        await flush(r.fixture);
        const text = r.el.querySelector<HTMLElement>('[data-test-id="text"]')!;
        const press = async (target: HTMLElement) => {
          pressWithMouse(target);
          await flush(r.fixture);
        };

        await press(text);
        expect(r.instance.openChanges).toEqual([true]);

        await press(triggerOf(r.el));
        expect(r.instance.openChanges).toEqual([true, false]);

        await press(triggerOf(r.el));
        expect(r.instance.openChanges).toEqual([true, false, true]);

        await press(text);
        expect(r.instance.openChanges).toEqual([true, false, true, false]);
        expect(document.activeElement).toBe(triggerOf(r.el));
      });
    });

    describe('with a consumer-set id on the trigger (issue #1954)', () => {
      @Component({
        imports: PICKER_FIELD_IMPORTS,
        template: `
          <div forField>
            <label forLabel data-test-id="label">Fruit</label>
            <div forCombobox [(open)]="open">
              <button forComboboxTrigger id="my-trigger" data-test-id="trigger">
                Pick a fruit
              </button>
              @if (open()) {
                <div forComboboxContent>
                  <input forComboboxInput data-test-id="input" />
                  <div forComboboxList></div>
                </div>
              }
            </div>
          </div>
        `,
      })
      class ConsumerIdPickerFieldHost {
        readonly open = signal(false);
      }

      @Component({
        imports: [ForCombobox, ForComboboxInput],
        template: `
          <div forCombobox>
            <input forComboboxInput />
          </div>
        `,
      })
      class EditableIdSequenceHost {}

      it('resolves the label `for` to the trigger while the panel is closed', async () => {
        const r = renderHost(ConsumerIdPickerFieldHost);
        await flush(r.fixture);

        const label = labelOf(r.el) as HTMLLabelElement;
        expect(label.getAttribute('for')).toBe('my-trigger');
        expect(label.control).toBe(triggerOf(r.el));
      });

      it('leaves the consumer id on the trigger and still names it', async () => {
        const r = renderHost(ConsumerIdPickerFieldHost);
        await flush(r.fixture);

        const trigger = triggerOf(r.el);
        expect(trigger.id).toBe('my-trigger');
        expect(trigger.getAttribute('aria-labelledby')).toBe(labelOf(r.el).id);
        expect(idHolders('my-trigger')).toHaveLength(1);
      });

      it('hands the label `for` to the input on open and back on close', async () => {
        const r = renderHost(ConsumerIdPickerFieldHost);
        r.instance.open.set(true);
        await flush(r.fixture);

        const input = pickerInput()!;
        const label = labelOf(r.el) as HTMLLabelElement;
        expect(label.getAttribute('for')).toBe(input.id);
        expect(idHolders(input.id)).toHaveLength(1);

        r.instance.open.set(false);
        await flush(r.fixture);

        expect(label.getAttribute('for')).toBe('my-trigger');
        expect(label.control).toBe(triggerOf(r.el));
        expect(idHolders('my-trigger')).toHaveLength(1);
      });

      it('mints no id for the editable anatomy, which has no trigger', () => {
        const r = renderHost(EditableIdSequenceHost);
        const combobox = r.fixture.debugElement
          .query(By.directive(ForCombobox))
          .injector.get(ForCombobox);
        const counterOf = (id: string) => Number(id.slice(id.lastIndexOf('-') + 1));

        expect(counterOf(combobox.contentId())).toBe(counterOf(combobox.inputId()) + 1);
        expect(counterOf(combobox.listId())).toBe(counterOf(combobox.inputId()) + 2);
      });
    });
  });
});

describe('ForCombobox unwritten option value (issue #1601)', () => {
  afterEachOverlayCleanup();

  @Component({
    imports: [ForCombobox, ForComboboxInput, ForComboboxContent, ForComboboxOption],
    template: `
      <div
        forCombobox
        [(open)]="open"
        [(value)]="value"
        [multiple]="true"
        [compareWith]="compareWith"
        [itemToStringLabel]="itemToStringLabel"
      >
        <input forComboboxInput />
        @if (open()) {
          <div forComboboxContent>
            <div forComboboxOption value="apple" data-test-id="apple">apple</div>
          </div>
        }
      </div>
    `,
  })
  class BoundHost {
    readonly open = signal(true);
    readonly value = signal<readonly string[]>(['apple']);
    readonly compareWith = vi.fn((a: string, b: string) => a === b);
    readonly itemToStringLabel = vi.fn((v: string) => v);
  }

  @Component({
    imports: [ForCombobox, ForComboboxInput, ForComboboxContent, ForComboboxOption],
    template: `
      <div
        forCombobox
        [(open)]="open"
        [(value)]="value"
        [multiple]="true"
        [compareWith]="compareWith"
        [itemToStringLabel]="itemToStringLabel"
      >
        <input forComboboxInput />
        @if (open()) {
          <div forComboboxContent>
            <div forComboboxOption value="apple" data-test-id="apple">apple</div>
            <div forComboboxOption data-test-id="pending">pending</div>
          </div>
        }
      </div>
    `,
  })
  class UnboundOptionHost {
    readonly open = signal(true);
    readonly value = signal<readonly string[]>(['apple']);
    readonly compareWith = vi.fn((a: string, b: string) => a === b);
    readonly itemToStringLabel = vi.fn((v: string) => v);
  }

  it('fails loudly when an option carries no value binding at all', () => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(UnboundOptionHost);

    expect(() => fixture.detectChanges()).toThrowError(
      /\[forty-cdk\/combobox\] FORCDK-CORE-010: \[forComboboxOption\] has no \[value\] binding/,
    );
  });

  it('hands the sentinel to neither compareWith nor itemToStringLabel once the dev assert is gone', async () => {
    vi.stubGlobal('ngDevMode', false);
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(UnboundOptionHost);
    fixture.detectChanges();
    await flush(fixture);

    const { compareWith, itemToStringLabel } = fixture.componentInstance;
    expect(compareWith).toHaveBeenCalled();
    expect(compareWith.mock.calls.flat().some(isUnset)).toBe(false);
    expect(itemToStringLabel.mock.calls.flat().some(isUnset)).toBe(false);
  });

  it('ignores a handle whose value is the sentinel instead of committing it', async () => {
    const r = renderHost(BoundHost);
    await flush(r.fixture);
    const combobox = r.fixture.debugElement
      .query(By.directive(ForCombobox))
      .injector.get(ForCombobox);
    r.instance.compareWith.mockClear();
    r.instance.itemToStringLabel.mockClear();

    combobox.activate({
      host: document.createElement('div'),
      id: signal('pending'),
      value: computed(() => unsetInput<string>()),
      label: signal('pending'),
      disabled: signal(false),
      posInSet: signal<number | null>(null),
    });
    await flush(r.fixture);

    expect(r.instance.value()).toEqual(['apple']);
    expect(r.instance.compareWith.mock.calls.flat().some(isUnset)).toBe(false);
    expect(r.instance.itemToStringLabel.mock.calls.flat().some(isUnset)).toBe(false);
  });
});
