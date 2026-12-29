import {
  booleanAttribute,
  computed,
  Directive,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';

import {
  defaultCompareWith,
  defaultItemToFormValue,
  injectHiddenInput,
  injectNativeFormResetToInitial,
  injectReflectedDirection,
  injectTextDirection,
  injectVetoableEmitter,
  isUnset,
  lookupByValue,
  selectionMembership,
  singleSelected,
  toggleInArray,
  type Unset,
  unsetInput,
  type VetoableEvent,
  type VetoableNativeEvent,
  type WritingDirection,
} from 'forty-cdk/core';
import { AnchoredFormValueControlBase } from 'forty-cdk/core-anchored';
import { warnIfOpenWithoutContent } from 'forty-cdk/core-overlay';
import { FOR_SELECT_DEFAULTS } from 'forty-cdk/defaults';

import {
  type Cause,
  cause,
  gate,
  highlight,
  host,
  type Items,
  items,
  late,
  mayClose,
  popup,
  selectionOf,
  type Total,
} from 'forty-cdk/kit';
import {
  FOR_SELECT_CONTEXT,
  type ForSelectCloseReason,
  type ForSelectInitialFocus,
} from './select-context';

/**
 * Root of the Select primitive, which implements the
 * [WAI-ARIA select-only combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/)
 * and `FormValueControl<readonly T[]>`, so it works with `[formField]`.
 *
 * `value` is always an array, with at most one element unless `multiple`.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forSelect]',
  exportAs: 'forSelect',
  host: {
    '[attr.data-state]': 'open() ? "open" : "closed"',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-readonly]': 'readonly() ? "" : null',
    '[attr.dir]': 'reflectedDir()',
  },
  providers: [{ provide: FOR_SELECT_CONTEXT, useExisting: ForSelect }],
})
export class ForSelect<T = string>
  extends AnchoredFormValueControlBase
  implements FormValueControl<readonly T[]>
{
  readonly #defaults = inject(FOR_SELECT_DEFAULTS);
  protected readonly positioningDefaults = this.#defaults;
  /** The root element. */
  readonly element = host().element;

  /** The selected values, in the order they were selected. */
  readonly value = model<readonly T[]>([]);
  /** Whether two values are the same option. */
  readonly compareWith = input<(a: T, b: T) => boolean>(defaultCompareWith);
  readonly #value = late(() => this.value);
  readonly #compareWith = computed(() => this.compareWith());
  /** The text a value has in a native form. */
  readonly itemToFormValue = input<(item: T) => string>(defaultItemToFormValue);
  /** The text shown for a value. Needed to show a preset object before the options first mount. */
  readonly itemToLabel = input<((item: T) => string) | undefined>(undefined);
  /**
   * The values of all the options, to mount only some of them or to know them while closed. DOM
   * focus then stays on `[forSelectContent]`. Whether there are any is read when it opens.
   */
  readonly items = input<readonly T[] | undefined>(undefined);
  /**
   * How many options there are when {@link items} has only the pages loaded so far: `'unknown'` if
   * nobody knows yet. Default: the ones in {@link items}.
   */
  readonly total = input<Total | undefined>(undefined);
  /** Whether one of {@link items} cannot be selected. */
  readonly isItemDisabled = input<(item: T) => boolean>(() => false);
  /** What typing looks for in one of {@link items}. Default: its label. */
  readonly itemToTextValue = input<((item: T) => string) | undefined>(undefined);
  /** The option at this index of {@link items} has to be shown, and it is not mounted. */
  readonly scrollToIndex = output<number>();
  /** The only selected value, or `null` when there is none or more than one. */
  readonly selected = singleSelected(this.#value);

  /** Whether the options are shown. */
  readonly open = model<boolean>(false);
  /** Whether several options can be selected. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Whether the page behind is inert while open. */
  readonly modal = input(false, { transform: booleanAttribute });
  /** How the surface is placed. */
  readonly position = input<'popper' | 'item-aligned'>('popper');
  /** Whether the arrows wrap around at the ends. */
  readonly loop = input(this.#defaults.loop, { transform: booleanAttribute });
  /** Axis of the options, which decides the arrows that move. */
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  /** Reading direction. Default: the one inherited from the nearest `dir`. */
  readonly _dirInput = input<WritingDirection | null>(null, { alias: 'dir' });
  /** The resolved reading direction. */
  readonly dir = injectTextDirection(this._dirInput);
  private readonly reflectedDir = injectReflectedDirection(this._dirInput);
  /** Whether moving with the keyboard selects, unless `multiple`. */
  readonly selectionFollowsFocus = input(this.#defaults.selectionFollowsFocus, {
    transform: (value: unknown) =>
      value == null ? this.#defaults.selectionFollowsFocus : booleanAttribute(value),
  });
  /** Text shown while nothing is selected. */
  readonly placeholder = input<string>('');
  /** Whether `Escape` and what happens outside close it. */
  readonly dismissible = input(true, { transform: booleanAttribute });
  /** Whether focus goes back to the trigger on close. */
  readonly returnFocus = input(true, { transform: booleanAttribute });
  /** Accessible name of the options. Default: the trigger. A static `aria-label` wins over it. */
  readonly ariaLabel = input<string | null>(null);

  /** `Escape` was pressed. `preventDefault()` keeps it open. */
  readonly escapeKeyDown = output<VetoableNativeEvent<KeyboardEvent>>();
  /** A press started outside. `preventDefault()` keeps it open. */
  readonly pointerDownOutside = output<VetoableNativeEvent<PointerEvent>>();
  /** Focus moved outside. `preventDefault()` keeps it open. */
  readonly focusOutside = output<VetoableNativeEvent<FocusEvent>>();
  /** Either of the two above. */
  readonly interactOutside = output<VetoableNativeEvent<PointerEvent | FocusEvent>>();
  /** It is about to take focus. `preventDefault()` leaves focus alone. */
  readonly autoFocusOnOpen = output<VetoableEvent>();
  /** It is about to return focus. `preventDefault()` leaves focus alone. */
  readonly autoFocusOnClose = output<VetoableEvent>();

  /** Emits {@link autoFocusOnOpen}, and returns whether it was prevented. */
  readonly vetoesOpenFocus = injectVetoableEmitter(this.autoFocusOnOpen);
  /** Emits {@link autoFocusOnClose}, and returns whether it was prevented. */
  readonly vetoesCloseFocus = injectVetoableEmitter(this.autoFocusOnClose);

  /** The option it opens on, until it has opened. */
  readonly opensOn = signal<ForSelectInitialFocus>('selected');
  /** The relation between the triggers and the surface. */
  readonly popup = popup<ForSelectCloseReason>(
    gate(
      late(() => this.open),
      (next) => (next ? !this.effectiveDisabled() : this.#mayClose(cause())),
      () => this.opensOn.set('selected'),
    ),
    { primitive: 'kit-select', owner: '[forSelect]', claimant: '[forSelectAnchor]' },
  );
  /** The options, in the order of `items` or else of the DOM. */
  readonly options: Items<T> = items<T>({
    from: () => this.items(),
    extras: true,
    compareWith: () => this.compareWith(),
    isDisabled: (value) => this.isItemDisabled()(value),
    text: (value) => this.#labelOf(value),
    search: (value) => this.itemToTextValue()?.(value) ?? this.#labelOf(value),
    scrollTo: (index) => this.scrollToIndex.emit(index),
    disabled: () => this.effectiveDisabled(),
    keep: () => !this.open(),
    remember: (value) => !this.items() && this.isSelected(value),
    tabStop: () => false,
    start: () => {
      const entry = this.options
        .entries()
        .find(({ value, disabled }) => !disabled && !isUnset(value) && this.isSelected(value));
      return entry ? entry.value : unsetInput<T>();
    },
  });
  /** The option the user is on, by pointer or by keyboard. */
  readonly highlight = highlight(this.options);
  readonly #isSelected = selectionMembership(this.#value, this.#compareWith);

  /** The texts of the selected values, in selection order. */
  readonly selectedLabels = computed<readonly string[]>(() => {
    const values = this.value();
    if (this.itemToLabel() || values.length === 0) {
      return values.map((value) => this.#labelOf(value));
    }
    const entryOf = lookupByValue(
      this.options.known().filter(({ value }) => !isUnset(value)),
      ({ value }) => value as T,
      this.compareWith(),
    );
    return values.map((value) => entryOf(value)?.text() ?? this.#labelOf(value));
  });

  constructor() {
    super();
    warnIfOpenWithoutContent({
      primitive: 'kit-select',
      piece: '[forSelectContent]',
      condition: 'select.open()',
      open: () => this.open(),
      content: computed(() => this.popup.surface()?.element ?? null),
    });
    injectHiddenInput<T>({
      name: computed(() => this.name()),
      values: this.#value,
      serialize: (item) => this.itemToFormValue()(item),
      disabled: this.effectiveDisabled,
      required: computed(() => this.required()),
      focus: () => this.focus(),
    });
    injectNativeFormResetToInitial(this.#value);
  }

  /** Whether `value` is selected. */
  isSelected(value: T): boolean {
    return this.#isSelected()(value);
  }

  /**
   * Where the option of a value is among all of them, loaded or not. `null` without {@link items},
   * or for a value that is not in the list.
   */
  positionOf(value: T | Unset): { readonly at: number; readonly of: Total } | null {
    const loaded = this.items();
    const index = this.options.indexOf(value);
    if (!loaded || index < 0) {
      return null;
    }
    const count = this.options.entries().length;
    const total = this.total() ?? loaded.length;
    if (total === 'unknown') {
      return { at: index + 1, of: total };
    }
    const missing = total - loaded.length;
    const isAfter = loaded.length > 0 && index >= this.options.indexOf(loaded[0]) + loaded.length;
    return { at: index + 1 + (isAfter ? missing : 0), of: count + missing };
  }

  /** Selects an option as if the user pressed it. */
  activate(value: T | Unset): void {
    if (this.effectiveDisabled() || this.readonly() || isUnset(value)) {
      return;
    }
    if (this.multiple()) {
      this.value.set(toggleInArray(this.value(), value, this.compareWith()));
      return;
    }
    this.selectOnly(value);
    this.popup.hide('select');
  }

  /**
   * Selects every enabled option, or deselects them when they all are. Only when `multiple` and not
   * read-only. Without {@link items}, it reaches the mounted options.
   */
  selectAll(): void {
    const values = this.options
      .entries()
      .flatMap(({ value, disabled }) => (disabled || isUnset(value) ? [] : [value]));
    if (this.multiple() && !this.readonly() && values.length > 0) {
      selectionOf(this.#value, this.#compareWith).toggle(values);
    }
  }

  /** Shows the options, with the user on the given one. Does nothing while open or disabled. */
  openOverlay(on: ForSelectInitialFocus = 'selected'): void {
    if (!this.open()) {
      this.popup.show();
      if (this.open()) {
        this.opensOn.set(on);
      }
    }
  }

  /** Makes `value` the whole selection, unless read-only. */
  selectOnly(value: T | Unset): void {
    const changes = !isUnset(value) && !(this.value().length === 1 && this.isSelected(value));
    if (changes && !this.readonly()) {
      this.value.set([value]);
    }
  }

  /** Focuses the trigger. Does nothing while disabled. */
  override focus(options?: FocusOptions): void {
    if (!this.effectiveDisabled()) {
      this.popup.trigger()?.element.focus(options);
    }
  }

  override markTouched(): void {
    super.markTouched();
  }

  protected override fieldLabelledElement(): HTMLElement | null {
    return this.popup.trigger()?.element ?? null;
  }

  protected override fieldLabelledElementId(): string | null {
    return this.popup.trigger()?.id ?? null;
  }

  #labelOf(value: T): string {
    const toLabel = this.itemToLabel();
    return toLabel?.(value) ?? (typeof value === 'string' ? value : this.itemToFormValue()(value));
  }

  #mayClose(why: Cause | null): boolean {
    const closes = mayClose(why, this) && !(why?.reason === 'tab' && this.effectiveDisabled());
    if (closes && why?.reason.endsWith('Outside')) {
      this.markTouched();
    }
    return closes;
  }
}
