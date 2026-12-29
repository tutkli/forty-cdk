import {
  afterNextRender,
  booleanAttribute,
  computed,
  DestroyRef,
  Directive,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';

import {
  defaultCompareWith,
  defaultItemToFormValue,
  foldTypeaheadText,
  IdGenerator,
  injectHiddenInput,
  injectNativeFormResetToInitial,
  injectReflectedDirection,
  injectTextDirection,
  injectVetoableEmitter,
  isUnset,
  leavesControl,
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
import { FOR_COMBOBOX_DEFAULTS, type ForComboboxOpenHighlight } from 'forty-cdk/defaults';

import {
  cause,
  gate,
  highlight,
  host,
  type Host,
  type Items,
  items,
  late,
  mayClose,
  popup,
  type Total,
} from 'forty-cdk/kit';
import type { ForComboboxAction } from './combobox-action';
import {
  FOR_COMBOBOX_CONTEXT,
  type ForComboboxAutocomplete,
  type ForComboboxCloseReason,
  type ForComboboxInitialFocus,
} from './combobox-context';

/**
 * Root of the Combobox primitive, which implements the
 * [WAI-ARIA combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) and
 * `FormValueControl<readonly T[]>`. What the user types is `query`, apart from `value`; filtering
 * the options by it is the application's.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forCombobox]',
  exportAs: 'forCombobox',
  host: {
    '[attr.data-state]': 'open() ? "open" : "closed"',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-readonly]': 'readonly() ? "" : null',
    '[attr.dir]': 'reflectedDir()',
  },
  providers: [{ provide: FOR_COMBOBOX_CONTEXT, useExisting: ForCombobox }],
})
export class ForCombobox<T = string>
  extends AnchoredFormValueControlBase
  implements FormValueControl<readonly T[]>
{
  readonly #defaults = inject(FOR_COMBOBOX_DEFAULTS);
  readonly #injector = inject(Injector);
  protected readonly positioningDefaults = this.#defaults;

  /** What the user has typed. */
  readonly query = model<string>('');
  /** The selected values, in the order they were selected. */
  readonly value = model<readonly T[]>([]);
  /** Whether two values are the same option. */
  readonly compareWith = input<(a: T, b: T) => boolean>(defaultCompareWith);
  readonly #value = late(() => this.value);
  readonly #compareWith = computed(() => this.compareWith());
  /** The text of a value whose option has no `[label]`, or has not been mounted. */
  readonly itemToStringLabel = input<(item: T) => string>((item) => String(item));
  /** The text a value has in a native form. */
  readonly itemToFormValue = input<(item: T) => string>(defaultItemToFormValue);
  /**
   * The values of all the options that match, each one once, to mount only some of them. An option
   * with another value, such as "Add new…", stays mounted before or after them.
   */
  readonly items = input<readonly T[] | undefined>(undefined);
  /**
   * How many options match when {@link items} has only the pages loaded so far: `'unknown'` if nobody
   * knows yet. Default: the ones in {@link items}.
   */
  readonly total = input<Total | undefined>(undefined);
  /** Whether one of {@link items} cannot be selected. */
  readonly isItemDisabled = input<(item: T) => boolean>(() => false);
  /** The option at this index of {@link items} has to be shown, and it is not mounted. */
  readonly scrollToIndex = output<number>();
  /** Whether the options are shown. */
  readonly open = model<boolean>(false);
  /** Whether several options can be selected. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Whether typing shows the options, completes the text, or both. */
  readonly autocompleteMode = input<ForComboboxAutocomplete>('list');
  /** Whether focusing the input opens the options. */
  readonly openOnFocus = input(false, { transform: booleanAttribute });
  /** Whether typing opens the options. */
  readonly openOnQuery = input(true, { transform: booleanAttribute });
  /** The option that opens highlighted. */
  readonly openHighlight = input<ForComboboxOpenHighlight>(this.#defaults.openHighlight);
  /** Whether selecting an option writes its label in the input, or clears it when `multiple`. */
  readonly commitOnSelect = input(true, { transform: booleanAttribute });
  /** Whether closing without selecting restores the label of the selection. */
  readonly restoreQueryOnClose = input(this.#defaults.restoreQueryOnClose, {
    transform: booleanAttribute,
  });
  /** Whether typing clears the selection, unless `multiple`. */
  readonly clearOnQueryChange = input(false, { transform: booleanAttribute });
  /** Whether an option is highlighted before the user moves to any. */
  readonly autoHighlight = input(true, { transform: booleanAttribute });
  /** Reading direction. Default: the one inherited from the nearest `dir`. */
  readonly _dirInput = input<WritingDirection | null>(null, { alias: 'dir' });
  /** The resolved reading direction. */
  readonly dir = injectTextDirection(this._dirInput);
  private readonly reflectedDir = injectReflectedDirection(this._dirInput);
  /** Whether the arrows wrap around at the ends. */
  readonly loop = input(this.#defaults.loop, { transform: booleanAttribute });
  /** Whether `Escape` and what happens outside close it. */
  readonly dismissible = input(true, { transform: booleanAttribute });
  /**
   * Whether focus goes back to the trigger, or to the input when there is none, on close. `Escape`
   * goes back to the input anyway.
   */
  readonly returnFocus = input(true, { transform: booleanAttribute });
  /** Accessible name of the options. Default: the input. */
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

  /** The text field. */
  readonly input = computed(
    () => (this.popup.holder()?.element as HTMLInputElement | undefined) ?? null,
  );
  /** The button that opens it, when the input is inside the surface. */
  readonly button = computed(() =>
    this.popup.triggers().length > 0 ? this.popup.trigger() : null,
  );
  /** The element around the options, when it is not the surface. */
  readonly list = signal<Host | null>(null);
  /** The element with the options. */
  readonly listbox = computed(() => this.list() ?? this.popup.surface());
  /** The option it opens on. */
  readonly opensOn = signal<ForComboboxInitialFocus>('first');
  readonly #inside = signal<readonly HTMLElement[]>([]);

  /** The relation between the input or the button and the surface. */
  readonly popup = popup<ForComboboxCloseReason>(
    gate(
      late(() => this.open),
      (next) => (next ? !this.effectiveDisabled() : this.#mayClose()),
      (next) => next || this.#closed(cause()?.reason),
    ),
    { primitive: 'kit-combobox', owner: '[forCombobox]', claimant: '[forComboboxAnchor]' },
  );
  readonly #round = computed(() => `${this.open()} ${this.query()}`);
  readonly #cleared = linkedSignal<string, boolean>({
    source: this.#round,
    computation: () => false,
  });
  /** The options, in the order of `items` or else of the DOM. */
  readonly options: Items<T> = items<T>({
    from: () => this.items(),
    extras: true,
    compareWith: () => this.compareWith(),
    isDisabled: (value) => this.isItemDisabled()(value),
    text: (value) => this.itemToStringLabel()(value),
    scrollTo: (index) => this.scrollToIndex.emit(index),
    disabled: () => this.effectiveDisabled(),
    keep: () => !this.open(),
    remember: (value) => this.isSelected(value),
    tabStop: () => false,
    whenGone: 'start',
    auto: () => this.autoHighlight() && this.open() && !this.#cleared(),
    resetOn: this.#round,
    start: () => {
      const on = this.opensOn();
      const enabled = this.options.entries().filter(({ disabled }) => !disabled);
      const entry =
        on === 'last'
          ? enabled.at(-1)
          : on === 'selected' &&
            enabled.find(({ value }) => !isUnset(value) && this.isSelected(value));
      return entry ? entry.value : unsetInput<T>();
    },
  });
  /** How many options match: {@link total} when it is a number, else the ones there are. */
  readonly results = computed(() => {
    const loaded = this.items();
    const total = this.total();
    return loaded && typeof total === 'number' ? total : (loaded ?? this.options.entries()).length;
  });
  /** The chips, each with the value it stands for. */
  readonly chips: Items<T> = items<T>({
    disabled: () => this.effectiveDisabled(),
    tabStop: () => false,
  });
  /** The input and the actions, among which `Tab` moves while there is an action to reach. */
  readonly ring: Items<ForComboboxAction> = items<ForComboboxAction>({ tabStop: () => false });
  /** Whether `Tab` can reach an action. */
  readonly hasActions = computed(() =>
    this.ring.entries().some(({ value, disabled }) => !isUnset(value) && !disabled),
  );
  /** The option `Enter` would select. */
  readonly highlight = highlight(this.options);
  readonly #ownInputId = inject(IdGenerator).next('for');
  /** Id of the text field, also while it is not mounted, for a `<label for>`. */
  readonly inputId = computed(() => this.popup.holder()?.id ?? this.#ownInputId);
  /** What the options are placed against. */
  readonly anchor = this.popup.reference;
  readonly #isSelected = selectionMembership(this.#value, this.#compareWith);

  /** The selected values with their labels, in selection order. */
  readonly selected = computed<readonly { value: T; label: string }[]>(() => {
    const values = this.value();
    if (values.length === 0) {
      return [];
    }
    const entryOf = lookupByValue(
      this.options.known().filter(({ value }) => !isUnset(value)),
      ({ value }) => value as T,
      this.compareWith(),
    );
    return values.map((value) => ({
      value,
      label: entryOf(value)?.text() ?? this.itemToStringLabel()(value),
    }));
  });
  /** The only selected value, or `null` when there is none or more than one. */
  readonly selectedItem = singleSelected(this.#value);

  constructor() {
    super();
    warnIfOpenWithoutContent({
      primitive: 'kit-combobox',
      piece: '[forComboboxContent]',
      condition: 'combobox.open()',
      open: () => this.open(),
      content: computed(() => this.listbox()?.element ?? null),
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
    injectNativeFormResetToInitial(late(() => this.query));
    host().on('focusout', (event) => {
      const surface = this.popup.surface()?.element;
      if (leavesControl(event, [this.input(), surface, ...this.#inside()])) {
        this.markTouched();
      }
    });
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

  /**
   * Selects an option as if the user pressed it. `at` is its index among `options`, for a value that
   * several of them have.
   */
  activate(value: T | Unset, at = this.options.indexOf(value)): void {
    if (this.#locked() || isUnset(value)) {
      return;
    }
    if (this.multiple()) {
      this.value.set(toggleInArray(this.value(), value, this.compareWith()));
      if (this.commitOnSelect()) {
        this.#write('');
      }
      if (at >= 0) {
        this.options.focused(at);
      }
      return;
    }
    if (this.value().length !== 1 || !this.isSelected(value)) {
      this.value.set([value]);
    }
    if (this.commitOnSelect() && !this.button()) {
      this.#write(this.selected()[0]!.label);
    }
    this.popup.hide('select');
  }

  /** Takes what the user typed, and opens the options when typing does. */
  type(query: string): void {
    this.setQuery(query);
    const shows = ['list', 'both'].includes(this.autocompleteMode());
    if (this.openOnQuery() && shows && query.length > 0) {
      this.openOverlay('first');
    }
  }

  /** Changes the query as if the user had typed it, without opening. */
  setQuery(query: string): void {
    this.query.set(query);
    if (this.clearOnQueryChange() && !this.multiple() && this.value().length > 0) {
      this.value.set([]);
    }
  }

  /** The label of the option that completes `typed`, the highlighted one first. */
  completionOf(typed: string): string | null {
    const { at, entries } = this.options;
    const active = entries()[at()];
    const known = active ? [active, ...entries()] : this.options.listed();
    const fits = known.find(
      (entry) => !entry.disabled && foldTypeaheadText(entry.text()).startsWith(typed),
    );
    return fits?.text() ?? null;
  }

  /** Removes one value from the selection. */
  removeValue(value: T): void {
    if (!this.#locked() && this.isSelected(value)) {
      const same = this.compareWith();
      this.value.set(this.value().filter((other) => !same(other, value)));
    }
  }

  /**
   * Empties the selection, and the query unless told otherwise. No option is highlighted until the
   * user moves or types.
   */
  clear(clearQuery = true): void {
    if (this.#locked()) {
      return;
    }
    this.value.set([]);
    if (clearQuery) {
      this.#write('');
    }
    this.#leaveOptions();
  }

  /** Shows the options. */
  openOverlay(on: ForComboboxInitialFocus = this.openHighlight()): void {
    if (!this.open()) {
      this.opensOn.set(on);
      this.popup.show();
    }
  }

  /** Hides the options. */
  closeOverlay(): void {
    this.popup.hide('programmatic');
  }

  /** Shows or hides the options. */
  toggle(): void {
    if (this.open()) {
      this.closeOverlay();
    } else {
      this.openOverlay(this.button() ? 'selected' : 'first');
    }
  }

  /** The elements outside the surface where a press does not close it. */
  inside(): readonly HTMLElement[] {
    return [
      ...this.popup.triggers().map(({ element }) => element),
      ...[this.input() ?? []].flat(),
      ...this.#inside(),
    ];
  }

  /** Makes a press on `element` not count as outside, until the caller is destroyed. */
  keepInside(element: HTMLElement): void {
    this.#inside.update((all) => [...all, element]);
    inject(DestroyRef).onDestroy(() =>
      this.#inside.update((all) => all.filter((other) => other !== element)),
    );
  }

  /** Forgets the search of a surface that is gone, however it closed. */
  unmounted(): void {
    this.#cleared.set(false);
    if (untracked(this.button)) {
      this.#write('');
    }
  }

  /** Focuses the input, or the button when there is one. Does nothing while disabled. */
  override focus(options?: FocusOptions): void {
    if (!this.effectiveDisabled()) {
      this.#entry()?.element.focus(options);
    }
  }

  override markTouched(): void {
    super.markTouched();
  }

  override reset(): void {
    afterNextRender(
      () => {
        this.#write(this.button() ? '' : this.#restored());
        this.#leaveOptions();
      },
      { injector: this.#injector },
    );
  }

  protected override fieldLabelledElement(): HTMLElement | null {
    return this.#entry()?.element ?? null;
  }

  protected override fieldActivationTarget(): HTMLElement | null {
    return this.button()?.element ?? null;
  }

  protected override fieldLabelledElementId(): string | null {
    return this.#entry()?.id ?? null;
  }

  readonly #entry = computed(() => this.popup.holder() ?? this.button());
  readonly #locked = computed(() => this.effectiveDisabled() || this.readonly());

  #restored(): string {
    return this.multiple() || !this.commitOnSelect() ? '' : (this.selected()[0]?.label ?? '');
  }

  #leaveOptions(): void {
    this.options.focused(null);
    this.#cleared.set(true);
  }

  #write(query: string): void {
    this.query.set(query);
    const element = this.input();
    if (element && element.value !== query) {
      element.value = query;
    }
  }

  #mayClose(): boolean {
    const why = cause();
    const closes = mayClose(why, this);
    if (closes && why?.reason.endsWith('Outside')) {
      this.markTouched();
    }
    return closes;
  }

  #closed(reason: string | undefined): void {
    untracked(() => {
      if (this.button()) {
        this.#write('');
      } else if (this.restoreQueryOnClose() && reason !== 'select') {
        this.#write(this.multiple() ? '' : (this.selected()[0]?.label ?? ''));
      }
      this.opensOn.set('first');
    });
  }
}
