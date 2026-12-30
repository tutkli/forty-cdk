import {
  booleanAttribute,
  computed,
  Directive,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  type Provider,
  type Signal,
  signal,
  type Type,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';

import {
  type AdoptedField,
  assertTimeCapable,
  composeWithTime,
  createSingleSlot,
  FOR_PICKER_SOURCE_HOST,
  FOR_TIME_FIELD_HOST,
  FOR_TIME_VALUE_SOURCE,
  fortyError,
  injectDateAdapter,
  injectHiddenInput,
  injectNativeFormResetToInitial,
  injectReflectedDirection,
  injectTextDirection,
  injectVetoableEmitter,
  isUnset,
  secondsOfDay,
  serializeISOTime,
  timeSentinel,
  type Unset,
  unsetInput,
  type VetoableEvent,
  type VetoableNativeEvent,
  type WritingDirection,
} from 'forty-cdk/core';
import { AnchoredFormValueControlBase } from 'forty-cdk/core-anchored';
import { warnIfOpenWithoutContent } from 'forty-cdk/core-overlay';
import { type TimeCapableDateAdapter } from 'forty-cdk/date-adapter';
import { FOR_TIME_PICKER_DEFAULTS } from 'forty-cdk/defaults';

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
} from 'forty-cdk/kit';
import {
  applySlotSelection,
  type BaseTimeSlot,
  buildBaseTimeSlots,
  type ForTimeSlot,
  selectedSlotSeconds,
  type TimePickerGranularity,
} from './build-time-slots';
import { slotSearch } from './slot-search';
import {
  FOR_TIME_PICKER_CONTEXT,
  type ForTimePickerAnatomy,
  type ForTimePickerCloseReason,
  type ForTimePickerInitialFocus,
} from './time-picker-context';

/**
 * Root of a time picker: a list with the times of the day, every {@link step} minutes. It implements
 * the [WAI-ARIA listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/) and
 * `FormValueControl<D | null>`, so it works with `[formField]`.
 *
 * It needs a date adapter that has times, such as the one of `provideNativeDateAdapter()`.
 *
 * With `anatomy="field"`, a `[forTimeField]` inside is the control: it shows and edits the value, and
 * takes the label, the validity and focus. The trigger is then a plain button that opens the list.
 *
 * @experimental It can change in any version.
 * @typeParam D The adapter's immutable date-time type.
 */
@Directive({
  selector: '[forTimePicker]',
  exportAs: 'forTimePicker',
  host: {
    '[attr.data-state]': 'open() ? "open" : "closed"',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-readonly]': 'effectiveReadonly() ? "" : null',
    '[attr.dir]': 'reflectedDir()',
  },
  providers: provideForTimePicker(ForTimePicker),
})
export class ForTimePicker<D>
  extends AnchoredFormValueControlBase
  implements FormValueControl<D | null>
{
  readonly #defaults = inject(FOR_TIME_PICKER_DEFAULTS);
  protected readonly positioningDefaults = this.#defaults;
  readonly #pickerSource = inject(FOR_PICKER_SOURCE_HOST, { optional: true });
  readonly #element = host().element;

  /** Whether the value cannot change, because of `readonly` or of the DatePicker it is in. */
  readonly effectiveReadonly = computed(
    () => this.readonly() || (this.#pickerSource?.readonly() ?? false),
  );
  /** The date adapter. It throws when the one provided has no times. */
  readonly adapter: TimeCapableDateAdapter<D> = assertTimeCapable(
    injectDateAdapter<D>('ForTimePicker', { scope: 'kit-time-picker' }),
    'ForTimePicker',
    { scope: 'kit-time-picker' },
  );

  /** The selected time, or `null`. */
  readonly value = model<D | null>(null);
  readonly #value = late(() => this.value);
  /** Whether the list is shown. */
  readonly open = model<boolean>(false);
  /** The earliest time of day that can be selected. */
  readonly minTime = input<D | null>(null);
  /** The latest time of day that can be selected. */
  readonly maxTime = input<D | null>(null);
  /** Whole minutes between two times of the list. At least 1. */
  readonly step = input(30, { transform: numberAttribute });
  /**
   * The smallest unit in which the value and a time of the list have to match. When several times
   * share it, only the one the value falls in is selected.
   */
  readonly granularity = input<TimePickerGranularity>('minute');
  /** 12 or 24 hours. Default: the one of `provideForTimePickerDefaults`, else that of the locale. */
  readonly hourCycle = input<12 | 24 | null>(null);
  /** The hour cycle after the defaults, or `null` to follow the locale. */
  readonly resolvedHourCycle = computed(() => this.hourCycle() ?? this.#defaults.hourCycle);
  /** Which piece is the control: the trigger, or a `[forTimeField]` inside. */
  readonly anatomy = input<ForTimePickerAnatomy>('trigger');
  /** Whether a `[forTimeField]` inside is the control. */
  readonly adoptsField = computed(() => this.anatomy() === 'field');
  /** BCP 47 locale of the labels. Default: the one of the adapter. */
  readonly locale = input<string | null>(null);
  /** Whether selecting a time closes the list. */
  readonly closeOnSelect = input(true, { transform: booleanAttribute });
  /** Whether the page behind is inert while open. The list is then not placed next to the trigger. */
  readonly modal = input(false, { transform: booleanAttribute });
  /** Whether `Escape` and what happens outside close it. */
  readonly dismissible = input(true, { transform: booleanAttribute });
  /** Whether focus goes back to the trigger on close. */
  readonly returnFocus = input(true, { transform: booleanAttribute });
  /** Text shown while no time is selected. */
  readonly placeholder = input<string>('');
  /**
   * Format of the labels and of `[forTimePickerValue]`. Without `hour`, `minute` or `second`, it
   * shows them with two digits. The hour cycle applies unless `hour12` or `hourCycle` are here.
   */
  readonly formatOptions = input<Intl.DateTimeFormatOptions>({});
  /** Accessible name of the list. Default: the trigger. A static `aria-label` wins over it. */
  readonly ariaLabel = input<string | null>(null);
  /** Whether the arrows wrap around at the ends. */
  readonly loop = input(this.#defaults.loop, { transform: booleanAttribute });
  /** Axis of the times, which decides the arrows that move. */
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  /** Reading direction. Default: the one inherited from the nearest `dir`. */
  readonly _dirInput = input<WritingDirection | null>(null, { alias: 'dir' });
  /** The resolved reading direction. */
  readonly dir = injectTextDirection(this._dirInput);
  private readonly reflectedDir = injectReflectedDirection(this._dirInput);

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

  readonly #field = createSingleSlot<AdoptedField>({
    primitive: 'kit-time-picker',
    owner: '[forTimePicker]',
    claimant: '[forTimeField]',
  });
  readonly #sentinel = computed(() => timeSentinel(this.adapter));
  readonly #format = computed<Intl.DateTimeFormatOptions>(() => {
    const options = this.formatOptions();
    const cycle = this.resolvedHourCycle();
    const decidesCycle = options.hour12 !== undefined || options.hourCycle !== undefined;
    const decidesUnits = [options.hour, options.minute, options.second].some(
      (unit) => unit !== undefined,
    );
    return {
      ...options,
      ...(decidesUnits ? {} : { hour: '2-digit', minute: '2-digit' }),
      ...(!decidesUnits && this.granularity() === 'second' ? { second: '2-digit' } : {}),
      ...(cycle === null || decidesCycle ? {} : { hour12: cycle === 12 }),
    };
  });
  readonly #baseSlots = computed(() =>
    buildBaseTimeSlots({
      adapter: this.adapter,
      minTime: this.minTime(),
      maxTime: this.maxTime(),
      step: this.step(),
      formatOptions: this.#format(),
      locale: this.locale() ?? undefined,
    }),
  );
  readonly #selectedSeconds = computed(() => {
    const value = this.value();
    return value === null
      ? null
      : selectedSlotSeconds(this.adapter, value, this.step(), this.granularity());
  });

  /**
   * The times of the whole day, to render an option for each. Their `value` has no date of its own:
   * selecting one keeps the date of {@link value}.
   */
  readonly slots: Signal<readonly ForTimeSlot<D>[]> = linkedSignal<
    { base: readonly BaseTimeSlot<D>[]; selected: number | null },
    readonly ForTimeSlot<D>[]
  >({
    source: () => ({ base: this.#baseSlots(), selected: this.#selectedSeconds() }),
    computation: ({ base, selected }, previous) =>
      applySlotSelection(
        base,
        selected,
        previous?.source.base === base ? previous.value : undefined,
      ),
  }).asReadonly();
  /** The text of the value, or `null` when there is none. */
  readonly formattedValue = computed<string | null>(() => {
    const value = this.value();
    return value === null
      ? null
      : this.adapter.format(value, this.#format(), this.locale() ?? undefined);
  });

  /** The time it opens on, until it has opened. */
  readonly opensOn = signal<ForTimePickerInitialFocus>('selected');
  /** The relation between the triggers and the list. */
  readonly popup = popup<ForTimePickerCloseReason>(
    gate(
      late(() => this.open),
      (next) => (next ? this.#mayOpen() : this.#mayClose(cause())),
      () => this.opensOn.set('selected'),
    ),
    {
      primitive: 'kit-time-picker',
      owner: '[forTimePicker]',
      claimant: '[forTimePickerAnchor]',
    },
  );
  /** The options in the page, in the order of the DOM. */
  readonly options: Items<D> = items<D>({
    disabled: () => this.effectiveDisabled(),
    tabStop: () => false,
    start: () => {
      const entry = this.options
        .entries()
        .find(({ value, disabled }) => !disabled && this.isSelected(value));
      return entry ? entry.value : unsetInput<D>();
    },
  });
  /** All the times, for what is typed while the list is closed. */
  readonly times: Items<ForTimeSlot<D>> = items<ForTimeSlot<D>>({
    from: () => this.slots(),
    isDisabled: ({ disabled }) => disabled,
    text: ({ label }) => label,
    search: ({ label }) => slotSearch(label),
    tabStop: () => false,
  });
  /** The option the user is on, by pointer or by keyboard. */
  readonly highlight = highlight(this.options);

  constructor() {
    super();
    warnIfOpenWithoutContent({
      primitive: 'kit-time-picker',
      piece: '[forTimePickerContent]',
      condition: 'picker.open()',
      open: () => this.open(),
      content: computed(() => this.popup.surface()?.element ?? null),
    });
    injectHiddenInput({
      name: computed(() => this.name()),
      values: computed(() => {
        const value = this.value();
        return value === null ? [] : [serializeISOTime(this.adapter, value, this.granularity())];
      }),
      disabled: this.effectiveDisabled,
      required: computed(() => this.required()),
      focus: () => this.focus(),
    });
    injectNativeFormResetToInitial(this.#value, () => this.reset());
  }

  /** Whether `value` is the time of the list that is selected. */
  isSelected(value: D | Unset): boolean {
    const selected = this.#selectedSeconds();
    return selected !== null && !isUnset(value) && secondsOfDay(this.adapter, value) === selected;
  }

  /** Selects a time as if the user pressed it. */
  activate(value: D | Unset): void {
    if (this.effectiveDisabled() || this.effectiveReadonly() || isUnset(value)) {
      return;
    }
    this.select(value);
    if (this.closeOnSelect()) {
      this.popup.hide('select');
    }
  }

  /** Selects a time without closing the list, unless disabled or read-only. */
  select(value: D | Unset): void {
    if (!this.effectiveDisabled() && !this.effectiveReadonly() && !isUnset(value)) {
      this.value.set(composeWithTime(this.adapter, this.value() ?? this.#sentinel(), value));
    }
  }

  /** Shows the list, with the user on the given time. Does nothing while open or disabled. */
  openOverlay(on: ForTimePickerInitialFocus = 'selected'): void {
    if (!this.open()) {
      this.popup.show();
      if (this.open()) {
        this.opensOn.set(on);
      }
    }
  }

  /** Focuses the control: the trigger, or the field inside. Does nothing while disabled. */
  override focus(options?: FocusOptions): void {
    const control = this.adoptsField()
      ? assertFieldProjected(this.#field.value())
      : this.popup.trigger()?.element;
    if (!this.effectiveDisabled()) {
      control?.focus(options);
    }
  }

  /** Discards what is half typed in the field inside, if there is one. */
  override reset(): void {
    if (this.adoptsField()) {
      this.#field.value()?.reset();
    }
  }

  override markTouched(): void {
    super.markTouched();
  }

  /** The elements between which focus can go without leaving the control. */
  touchBoundaries(): readonly (Node | null)[] {
    return [this.#element, this.popup.surface()?.element ?? null];
  }

  protected override fieldLabelledElement(): HTMLElement | null {
    return this.adoptsField()
      ? (this.#field.value()?.element ?? null)
      : (this.popup.trigger()?.element ?? null);
  }

  protected override fieldLabelledElementId(): string | null {
    return this.adoptsField() ? null : (this.popup.trigger()?.id ?? null);
  }

  protected override inheritedDisabled(): boolean {
    return this.#pickerSource?.effectiveDisabled() ?? false;
  }

  private registerField(field: AdoptedField): void {
    this.#field.register(field);
  }

  private unregisterField(field: AdoptedField): void {
    this.#field.unregister(field);
  }

  private commitFieldValue(value: D | null): void {
    if (!this.effectiveReadonly() && !this.effectiveDisabled()) {
      this.value.set(value);
    }
  }

  private adoptCommit(value: D): void {
    this.#field.value()?.adoptCommit(value);
  }

  #mayOpen(): boolean {
    if (this.effectiveDisabled()) {
      return false;
    }
    if (this.adoptsField()) {
      assertFieldProjected(this.#field.value());
    }
    return true;
  }

  #mayClose(why: Cause | null): boolean {
    const closes = mayClose(why, this) && !(why?.reason === 'tab' && this.effectiveDisabled());
    if (closes && why?.reason.endsWith('Outside')) {
      this.markTouched();
    }
    return closes;
  }
}

function assertFieldProjected(field: AdoptedField | null): AdoptedField | null {
  if ((typeof ngDevMode === 'undefined' || ngDevMode) && field === null) {
    throw fortyError({
      code: 'FORCDK-KIT-TIME-PICKER-003',
      message: '[forTimePicker] has anatomy="field" but no [forTimeField] is projected inside it.',
      cause:
        'In the field anatomy the projected time field is the control the picker labels, ' +
        'focuses and shows its value in, so without one the value has nowhere to show.',
      fix: 'Project a [forTimeField] inside the [forTimePicker] element, or remove anatomy="field".',
    });
  }
  return field;
}

/**
 * The providers of a `[forTimePicker]`, for a directive that **subclasses** it. A subclass replaces
 * the inherited providers, and some of these tokens have no public name:
 *
 * ```ts
 * providers: provideForTimePicker(MyTimePicker),
 * ```
 *
 * A wrapper with `hostDirectives: [ForTimePicker]` does not need it.
 *
 * @experimental It can change in any version.
 */
export function provideForTimePicker<D = unknown>(root: Type<ForTimePicker<D>>): Provider[] {
  return [
    { provide: FOR_TIME_PICKER_CONTEXT, useExisting: root },
    { provide: FOR_TIME_VALUE_SOURCE, useExisting: root },
    { provide: FOR_TIME_FIELD_HOST, useExisting: root },
  ];
}
