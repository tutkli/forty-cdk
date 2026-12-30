import { booleanAttribute, computed, Directive, input, type InputSignal } from '@angular/core';

import { accessibleTextContent, assertInputBound, type Unset, unsetInput } from 'forty-cdk/core';

import { host, item, role } from 'forty-cdk/kit';
import { injectTimePicker } from './time-picker-context';
import { slotSearch } from './slot-search';

/**
 * One time of the list. Typing finds it with or without the leading zero of its hour.
 *
 * @experimental It can change in any version.
 * @typeParam D The adapter's date-time type.
 */
@Directive({
  selector: '[forTimePickerOption]',
  exportAs: 'forTimePickerOption',
  host: {
    '[attr.data-state]': 'selected() ? "checked" : "unchecked"',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-highlighted]': 'highlighted() ? "" : null',
  },
})
export class ForTimePickerOption<D = unknown> {
  readonly #self = host();
  readonly #picker = injectTimePicker<D>('ForTimePickerOption');

  /** The time it selects: the `value` of one of the `slots()` of the root. Required. */
  readonly value: InputSignal<D | Unset> = input(unsetInput<D>());
  /** Whether it cannot be selected. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Whether it is selected. */
  readonly selected = computed(() => this.#picker.isSelected(this.value()));
  /** Whether it or the whole TimePicker is disabled. */
  readonly effectiveDisabled = computed(() => this.disabled() || this.#picker.effectiveDisabled());
  /** Whether the user is on it, by pointer or by keyboard. */
  readonly highlighted = computed(() => this.#picker.highlight.host() === this.#self);

  constructor() {
    assertInputBound(this.value, 'kit-time-picker', '[forTimePickerOption]', 'value');
    const text = computed(() => accessibleTextContent(this.#self.element).trim());
    role('option', { selected: () => this.selected() });
    item(this.#picker.options, {
      value: () => this.value(),
      disabled: () => this.disabled(),
      text,
      search: () => slotSearch(text()),
    });
  }
}
