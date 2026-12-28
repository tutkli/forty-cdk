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
import { injectSelect } from './select-context';

/**
 * The option a piece such as `[forSelectIndicator]` belongs to.
 *
 * @experimental It can change in any version.
 */
export const FOR_SELECT_OPTION = new InjectionToken<ForSelectOption>('FOR_SELECT_OPTION');

/**
 * One option of a Select.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forSelectOption]',
  exportAs: 'forSelectOption',
  host: {
    '[attr.data-state]': 'selected() ? "checked" : "unchecked"',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-highlighted]': 'highlighted() ? "" : null',
  },
  providers: [{ provide: FOR_SELECT_OPTION, useExisting: ForSelectOption }],
})
export class ForSelectOption<T = string> {
  readonly #self = host();
  readonly #select = injectSelect<T>('ForSelectOption');

  /** The value it selects. Required. */
  readonly value: InputSignal<T | Unset> = input(unsetInput<T>());
  /** Whether it cannot be selected. For a value of `items`, `isItemDisabled` says it instead. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * What typing looks for. Default: `itemToLabel`, else the text it shows. With `items`,
   * `itemToTextValue` says it instead.
   */
  readonly textValue = input<string>('');

  /** Whether it is selected. */
  readonly selected = computed(() => {
    const value = this.value();
    return !isUnset(value) && this.#select.isSelected(value);
  });
  /** Whether it or the whole Select is disabled. */
  readonly effectiveDisabled = computed(() => {
    const { effectiveDisabled, items, options } = this.#select;
    const entry = items() && options.entries()[options.indexOf(this.value())];
    return entry ? entry.disabled : this.disabled() || effectiveDisabled();
  });
  /** Whether the user is on it, by pointer or by keyboard. */
  readonly highlighted = computed(() => this.#select.highlight.host() === this.#self);

  constructor() {
    assertInputBound(this.value, 'kit-select', '[forSelectOption]', 'value');
    const { items, options } = this.#select;
    role('option', {
      selected: () => this.selected(),
      posinset: () => (items() && options.indexOf(this.value()) + 1) || null,
      setsize: () => (items() ? options.entries().length : null),
    });
    item(options, {
      value: () => this.value(),
      disabled: () => this.disabled(),
      text: computed(() => accessibleTextContent(this.#self.element).trim()),
      search: () => {
        const value = this.value();
        return (
          this.textValue() || (isUnset(value) ? '' : (this.#select.itemToLabel()?.(value) ?? ''))
        );
      },
    });
  }
}
