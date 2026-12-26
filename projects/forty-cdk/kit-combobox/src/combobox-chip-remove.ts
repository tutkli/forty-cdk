import { computed, Directive, inject } from '@angular/core';

import { hostButtonType, isUnset, orphanContextError, reflectDisabled } from 'forty-cdk/core';
import { FOR_COMBOBOX_DEFAULTS } from 'forty-cdk/defaults';

import { host, ReplayedEvents } from 'forty-cdk/kit';
import { ForComboboxChip } from './combobox-chip';
import { injectCombobox } from './combobox-context';

/**
 * The button that removes the `[forComboboxChip]` it is in, for the pointer. The `chipRemoveLabel`
 * of the defaults names it after the label of the chip.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forComboboxChipRemove]',
  exportAs: 'forComboboxChipRemove',
  hostDirectives: [ReplayedEvents],
  host: {
    '[attr.type]': 'buttonType()',
    tabindex: '-1',
    '[attr.aria-label]': 'ariaLabel()',
  },
})
export class ForComboboxChipRemove {
  private readonly buttonType = hostButtonType();
  readonly #defaults = inject(FOR_COMBOBOX_DEFAULTS);
  readonly #chip = inject<ForComboboxChip<unknown>>(ForComboboxChip, { optional: true });
  private readonly ariaLabel = computed(() => this.#defaults.chipRemoveLabel(this.#chip!.label()));

  constructor() {
    const combobox = injectCombobox('ForComboboxChipRemove');
    const chip = this.#chip;
    if (!chip) {
      throw orphanContextError({
        code: 'FORCDK-KIT-COMBOBOX-002',
        piece: 'ForComboboxChipRemove',
        root: '[forComboboxChip]',
        token: 'ForComboboxChip',
      });
    }
    const disabled = computed(() => combobox.effectiveDisabled() || combobox.readonly());
    reflectDisabled(disabled);
    host().on('click', (event) => {
      if (disabled()) {
        return false;
      }
      event.stopPropagation();
      const value = chip.value();
      if (!isUnset(value)) {
        combobox.removeValue(value);
      }
      combobox.input()?.focus();
      return true;
    });
  }
}
