import { Directive } from '@angular/core';

import { injectControlName, registerHandle } from 'forty-cdk/core';

import { host, ReplayedEvents, role } from 'forty-cdk/kit';
import { injectCombobox } from './combobox-context';
import { pressesOptions } from './combobox-presses';

/**
 * The options, when the surface holds something else beside them, such as the input, or is not a
 * `[forComboboxContent]`.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forComboboxList]',
  exportAs: 'forComboboxList',
  hostDirectives: [ReplayedEvents],
  host: { tabindex: '-1' },
})
export class ForComboboxList {
  constructor() {
    const combobox = injectCombobox('ForComboboxList');
    const self = host();
    void self.id;
    registerHandle(
      self,
      () => combobox.list.set(self),
      () => combobox.list.update((current) => (current === self ? null : current)),
    );
    pressesOptions(combobox);
    const inputName = injectControlName(combobox.input, () => combobox.popup.holder()?.id ?? null);
    role('listbox', {
      label: () => combobox.ariaLabel() || inputName.label(),
      labelledby: () => (combobox.ariaLabel() ? null : inputName.labelledBy()),
      multiselectable: combobox.multiple,
    });
  }
}
