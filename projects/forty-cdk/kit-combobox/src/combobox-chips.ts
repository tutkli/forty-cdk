import { Directive, inject, input } from '@angular/core';

import { resolveTextInput } from 'forty-cdk/core';
import { FOR_COMBOBOX_DEFAULTS } from 'forty-cdk/defaults';

import { linear, removeOnKeys, ReplayedEvents, role, rovingFocus } from 'forty-cdk/kit';
import { injectCombobox } from './combobox-context';

/**
 * The selected values of a `multiple` Combobox as chips, with the input after them.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forComboboxChips]',
  exportAs: 'forComboboxChips',
  hostDirectives: [ReplayedEvents],
})
export class ForComboboxChips {
  readonly #defaults = inject(FOR_COMBOBOX_DEFAULTS);
  /** Accessible name. Default: the one in the defaults. `null` leaves it without one. */
  readonly ariaLabel = input<string | null>();

  constructor() {
    const combobox = injectCombobox('ForComboboxChips');
    const { chips, dir } = combobox;
    const toInput = (): void => combobox.input()?.focus();
    role('group', {
      label: () => resolveTextInput(this.ariaLabel(), this.#defaults.chipsAriaLabel),
    });
    removeOnKeys(chips, (value) => combobox.removeValue(value), {
      when: () => !combobox.readonly(),
      emptied: toInput,
    });
    rovingFocus(chips, linear({ axis: () => 'horizontal', ends: false, past: toInput }), { dir });
  }
}
