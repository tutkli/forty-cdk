import { booleanAttribute, computed, Directive, inject, input, model, signal } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';

import {
  FormUiControlBase,
  injectHiddenInput,
  injectNativeFormResetToInitial,
  injectReflectedDirection,
  injectTextDirection,
  isUnset,
  leavesControl,
  type WritingDirection,
} from 'forty-cdk/core';
import { FOR_TOGGLE_DEFAULTS } from 'forty-cdk/defaults';

import {
  activate,
  host,
  items,
  type Items,
  late,
  linear,
  OUTER_ITEMS,
  ReplayedEvents,
  role,
  rovingFocus,
} from 'forty-cdk/kit';
import { FOR_TOGGLE_GROUP_CONTEXT, type ForToggleGroupContext } from './toggle-group-context';

/**
 * A group of toggle buttons that keeps the values of the pressed ones, and implements
 * `FormValueControl<readonly string[]>`, so it works with `[formField]`. Inside a `[forToolbar]` of
 * the kit its items share the tab stop and the arrows of the toolbar.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forToggleGroup]',
  exportAs: 'forToggleGroup',
  hostDirectives: [ReplayedEvents],
  host: {
    '[attr.data-orientation]': 'orientation()',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-required]': 'required() ? "" : null',
    '[attr.data-readonly]': 'readonly() ? "" : null',
    '[attr.dir]': 'reflectedDir()',
  },
  providers: [{ provide: FOR_TOGGLE_GROUP_CONTEXT, useExisting: ForToggleGroup }],
})
export class ForToggleGroup
  extends FormUiControlBase
  implements FormValueControl<readonly string[]>, ForToggleGroupContext
{
  private readonly self = host();

  readonly #defaults = inject(FOR_TOGGLE_DEFAULTS);

  /** Values of the pressed items: one at most, unless `multiple`. */
  readonly value = model<readonly string[]>([]);

  /** Accessible name. A static `aria-label` wins over it. */
  readonly ariaLabel = input<string | null>(null);

  /** Whether several items can be pressed at once. */
  readonly multiple = input(false, { transform: booleanAttribute });

  /** Whether pressing the pressed item releases it. It does not apply to `multiple`. */
  readonly deselectable = input(this.#defaults.deselectable, { transform: booleanAttribute });

  /** Axis of the arrows, unless a toolbar decides it. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');

  /** Reading direction. Default: the one inherited from the nearest `dir`. */
  readonly _dirInput = input<WritingDirection | null>(null, { alias: 'dir' });
  /** The resolved reading direction. */
  readonly dir = injectTextDirection(this._dirInput);
  private readonly reflectedDir = injectReflectedDirection(this._dirInput);

  /** Whether the arrows wrap around at the ends. */
  readonly loop = input(this.#defaults.loop, { transform: booleanAttribute });

  /** The list around this one that has the tab stop, such as the one of a toolbar, or `null`. */
  readonly outer = inject(OUTER_ITEMS, { optional: true });

  readonly #entered = signal(false);

  /** The items, in DOM order. */
  readonly items: Items<string> = items<string>({
    start: () => (this.#entered() ? null : this.firstPressed()),
    disabled: () => this.effectiveDisabled() || (this.outer?.disabled() ?? false),
  });
  private readonly firstPressed = computed(() => {
    const pressed = this.items
      .entries()
      .find(({ value, disabled }) => !disabled && !isUnset(value) && this.value().includes(value));
    return pressed && !isUnset(pressed.value) ? pressed.value : null;
  });

  constructor() {
    super();
    role('group', {
      label: () => this.ariaLabel(),
      disabled: () => this.effectiveDisabled(),
      invalid: () => this.invalid(),
      busy: () => this.pending(),
    });
    if (!this.outer) {
      const move = linear({ axis: () => this.orientation(), loop: () => this.loop() });
      rovingFocus(this.items, move, { dir: () => this.dir() });
    }
    this.self.on('focus', () => this.#entered.set(true));
    activate(this.items, (value) => this.toggle(value));

    this.self.on('focusout', (event) => {
      if (leavesControl(event, [this.self.element])) {
        this.markTouched();
      }
    });
    injectHiddenInput({
      name: computed(() => this.name()),
      values: computed(() => this.value()),
      disabled: this.effectiveDisabled,
      required: computed(() => this.required()),
      focus: () => this.focus(),
    });
    injectNativeFormResetToInitial(late(() => this.value));
  }

  /**
   * Presses or releases an item, unless the group is disabled or read-only. A press goes through it, so
   * a subclass can override it to decide.
   */
  toggle(value: string): void {
    const current = this.value();
    const pressed = current.includes(value);
    const stays = pressed && !this.multiple() && !this.deselectable();
    if (this.effectiveDisabled() || this.readonly() || stays) {
      return;
    }
    const others = this.multiple() ? current.filter((other) => other !== value) : [];
    this.value.set(pressed ? others : [...others, value]);
  }

  /** Focuses the first pressed item, else the first enabled one. Does nothing while disabled. */
  override focus(options?: FocusOptions): void {
    if (!this.effectiveDisabled()) {
      const pressed = this.items.indexOf(this.firstPressed());
      const at = this.items.entries().findIndex(({ disabled }) => !disabled);
      this.items.hostAt(pressed < 0 ? at : pressed)?.element.focus(options);
    }
  }
}
