import { Directive, inject } from '@angular/core';

import { orphanContextError } from 'forty-cdk/core';

import { FOR_COMBOBOX_OPTION, type ForComboboxOption } from './combobox-option';

/**
 * Visibility helper inside a `[forComboboxOption]`. The directive flips a
 * `[hidden]` host binding so the consumer can keep the checkmark / icon
 * inline without extra `@if` glue:
 *
 * ```html
 * <div forComboboxOption value="apple">
 *   <span forComboboxIndicator>✓</span>
 *   Apple
 * </div>
 * ```
 *
 * Reflects the parent option's `data-state` (`"checked" | "unchecked"`) so
 * the consumer can also style it from CSS. Visibility while unselected is
 * enforced with an inline `display: none` (which beats any author `display`
 * rule a consumer applies via a class) in addition to the `hidden` attribute
 * that removes it from the a11y tree.
 *
 * In multi mode the indicator follows membership in `value()`, matching the
 * option's own `data-state` semantics (a checkmark per selected option).
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forComboboxIndicator]',
  exportAs: 'forComboboxIndicator',
  host: {
    'aria-hidden': 'true',
    '[attr.data-state]': 'option.selected() ? "checked" : "unchecked"',
    '[hidden]': '!option.selected()',
    '[style.display]': 'option.selected() ? null : "none"',
  },
})
export class ForComboboxIndicator {
  private readonly option = injectParentOption();
}

function injectParentOption(): ForComboboxOption {
  const option = inject(FOR_COMBOBOX_OPTION, { optional: true });
  if (!option) {
    throw orphanContextError({
      code: 'FORCDK-KIT-COMBOBOX-006',
      piece: 'ForComboboxIndicator',
      root: '[forComboboxOption]',
      token: 'FOR_COMBOBOX_OPTION',
    });
  }
  return option;
}
