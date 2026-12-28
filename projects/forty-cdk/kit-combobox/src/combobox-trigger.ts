import { Directive, input } from '@angular/core';

import { host, opens, ReplayedEvents, role } from 'forty-cdk/kit';
import type { ForCombobox } from './combobox';
import { injectComboboxOr } from './combobox-context';

/**
 * A button that opens a surface with the input inside.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forComboboxTrigger]',
  exportAs: 'forComboboxTrigger',
  hostDirectives: [ReplayedEvents],
  host: {
    '[attr.data-disabled]': 'combobox().effectiveDisabled() ? "" : null',
    '[attr.data-readonly]': 'combobox().readonly() ? "" : null',
  },
})
export class ForComboboxTrigger<T = unknown> {
  private readonly self = host();
  /** The Combobox it opens, for a trigger outside it. Default: the one around it. */
  readonly forComboboxTrigger = input<ForCombobox<T> | ''>('');
  private readonly combobox = injectComboboxOr(() => this.forComboboxTrigger());

  constructor() {
    const { combobox, self } = this;
    role('combobox', {
      readonly: () => combobox().readonly(),
      required: () => combobox().required(),
      invalid: () => combobox().invalid(),
      busy: () => combobox().pending(),
    });
    self.attr('disabled', () => (combobox().effectiveDisabled() ? '' : null));
    const seed = (last: boolean): void => {
      const { open, opensOn, value } = combobox();
      if (!open()) {
        opensOn.set(last && value().length === 0 ? 'last' : 'selected');
      }
    };
    self.on('click', () => seed(false));
    self.on('keydown', ({ key }) => seed(key === 'ArrowUp'));
    opens(() => combobox().popup, { has: 'dialog', keys: ['ArrowDown', 'ArrowUp'] });
  }
}
