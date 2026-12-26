import { Directive, inject, input } from '@angular/core';

import {
  hostAriaLabel,
  hostButtonType,
  preventPointerFocus,
  reflectDisabled,
  resolveTextInput,
} from 'forty-cdk/core';
import { FOR_COMBOBOX_DEFAULTS } from 'forty-cdk/defaults';

import { host } from 'forty-cdk/kit';
import { injectCombobox } from './combobox-context';

/**
 * A button beside the input that shows and hides the options.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forComboboxToggle]',
  exportAs: 'forComboboxToggle',
  host: {
    '[attr.type]': 'buttonType()',
    tabindex: '-1',
    '[attr.aria-label]': 'resolvedAriaLabel()',
    '[attr.aria-expanded]': 'combobox.open() ? "true" : "false"',
    '[attr.aria-controls]': 'combobox.open() ? combobox.listbox()?.id : null',
    '[attr.data-state]': 'combobox.open() ? "open" : "closed"',
    '[attr.data-disabled]': 'combobox.effectiveDisabled() ? "" : null',
  },
})
export class ForComboboxToggle {
  private readonly buttonType = hostButtonType();
  private readonly combobox = injectCombobox('ForComboboxToggle');
  readonly #defaults = inject(FOR_COMBOBOX_DEFAULTS);
  /** Accessible name. Default: the one in the defaults. */
  readonly ariaLabel = input<string | null>();
  private readonly resolvedAriaLabel = hostAriaLabel(
    () => resolveTextInput(this.ariaLabel(), this.#defaults.toggleAriaLabel) || null,
  );

  constructor() {
    const { combobox } = this;
    const self = host();
    combobox.keepInside(self.element);
    reflectDisabled(combobox.effectiveDisabled);
    preventPointerFocus();
    self.on('click', () => {
      if (combobox.effectiveDisabled()) {
        return;
      }
      if (combobox.open()) {
        combobox.closeOverlay();
      } else {
        combobox.openOverlay('selected');
        combobox.input()?.focus();
      }
    });
  }
}
