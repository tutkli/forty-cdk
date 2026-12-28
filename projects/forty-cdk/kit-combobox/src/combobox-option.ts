import {
  booleanAttribute,
  computed,
  Directive,
  InjectionToken,
  input,
  type InputSignal,
} from '@angular/core';

import {
  accessibleTextContent,
  assertInputBound,
  isUnset,
  type Unset,
  unsetInput,
} from 'forty-cdk/core';

import { host, item, role } from 'forty-cdk/kit';
import { injectCombobox } from './combobox-context';

/**
 * The option a piece such as `[forComboboxIndicator]` belongs to.
 *
 * @experimental It can change in any version.
 */
export const FOR_COMBOBOX_OPTION = new InjectionToken<ForComboboxOption>('FOR_COMBOBOX_OPTION');

/**
 * One option of a Combobox.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forComboboxOption]',
  exportAs: 'forComboboxOption',
  host: {
    '[attr.data-state]': 'selected() ? "checked" : "unchecked"',
    '[attr.data-highlighted]': 'highlighted() ? "" : null',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
  },
  providers: [{ provide: FOR_COMBOBOX_OPTION, useExisting: ForComboboxOption }],
})
export class ForComboboxOption<T = string> {
  readonly #self = host();
  readonly #combobox = injectCombobox<T>('ForComboboxOption');

  /** The value it selects. Required. */
  readonly value: InputSignal<T | Unset> = input(unsetInput<T>());
  /**
   * The text it leaves in the input. Default: `itemToStringLabel`, or what it shows for a string
   * without `items`.
   */
  readonly label = input<string | null>(null);
  /** Whether it cannot be selected. For a value of `items`, `isItemDisabled` says it instead. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Whether it is selected. */
  readonly selected = computed(() => {
    const value = this.value();
    return !isUnset(value) && this.#combobox.isSelected(value);
  });
  /** Whether `Enter` would select it now. */
  readonly highlighted = computed(() => this.#combobox.highlight.host() === this.#self);
  /** Whether it or the whole Combobox is disabled. */
  readonly effectiveDisabled = computed(() => {
    const { effectiveDisabled, items, options } = this.#combobox;
    const entry = items() && options.entries()[options.indexOf(this.value())];
    return entry ? entry.disabled : this.disabled() || effectiveDisabled();
  });

  /** Its id: the one written in the template, else a generated one. */
  id(): string {
    return this.#self.id;
  }

  constructor() {
    assertInputBound(this.value, 'kit-combobox', '[forComboboxOption]', 'value');
    const { items, multiple, options, itemToStringLabel } = this.#combobox;
    role('option', {
      selected: () => (multiple() ? this.selected() : this.highlighted()),
      posinset: () => (items() && options.indexOf(this.value()) + 1) || null,
      setsize: () => (items() ? options.entries().length : null),
    });
    item(options, {
      value: () => this.value(),
      disabled: () => this.disabled(),
      label: () => this.label(),
      text: computed(() => {
        const value = this.value();
        const shown = () =>
          isUnset(value) || typeof value === 'string'
            ? accessibleTextContent(this.#self.element).trim()
            : itemToStringLabel()(value);
        return this.label() ?? shown();
      }),
    });
  }
}
