import { computed, Directive, input, type InputSignal } from '@angular/core';

import { assertInputBound, isUnset, type Unset, unsetInput } from 'forty-cdk/core';

import { dismisses, host, member, ReplayedEvents } from 'forty-cdk/kit';
import { injectCombobox } from './combobox-context';

/**
 * One selected value, inside `[forComboboxChips]`. `Tab` skips it: `Backspace` in the empty input
 * reaches the last one, the arrows go from one to the next, and `Backspace` or `Delete` remove it.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forComboboxChip]',
  exportAs: 'forComboboxChip',
  hostDirectives: [ReplayedEvents],
  host: {
    tabindex: '-1',
    '[attr.data-value]': 'dataValue()',
    '[attr.data-disabled]': 'combobox.effectiveDisabled() ? "" : null',
  },
})
export class ForComboboxChip<T = string> {
  private readonly combobox = injectCombobox<T>('ForComboboxChip');

  /** The selected value it stands for. Required. */
  readonly value: InputSignal<T | Unset> = input(unsetInput<T>());

  /** The label of its value. */
  readonly label = computed(() => {
    const value = this.value();
    if (isUnset(value)) {
      return '';
    }
    const { compareWith, itemToStringLabel, selected } = this.combobox;
    const same = compareWith();
    return (
      selected().find((entry) => same(entry.value, value))?.label ?? itemToStringLabel()(value)
    );
  });

  private readonly dataValue = computed(() => {
    const value = this.value();
    if (isUnset(value)) {
      return null;
    }
    return typeof value === 'string' ? value : this.combobox.itemToFormValue()(value);
  });

  constructor() {
    assertInputBound(this.value, 'kit-combobox', '[forComboboxChip]', 'value');
    const { combobox } = this;
    const { chips, popup } = combobox;
    const self = host();
    combobox.keepInside(self.element);
    member(chips, { value: () => this.value() });
    self.on('keydown', (event) => {
      if (event.key !== 'Escape' || combobox.effectiveDisabled()) {
        return false;
      }
      const dismissed = dismisses(popup, event);
      if (!popup.open() && !combobox.button()) {
        combobox.input()?.focus();
      }
      return dismissed || !popup.open();
    });
  }
}
