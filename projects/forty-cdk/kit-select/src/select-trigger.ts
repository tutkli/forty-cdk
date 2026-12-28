import { Directive, input } from '@angular/core';

import { isUnset, leavesControl } from 'forty-cdk/core';

import { host, opens, ReplayedEvents, role, typeahead } from 'forty-cdk/kit';
import type { ForSelect } from './select';
import { injectSelectOr } from './select-context';

/**
 * Opens and closes the options. While closed, the arrows, `Home` and `End` open them, and typing
 * selects the option that matches unless `multiple`.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forSelectTrigger]',
  exportAs: 'forSelectTrigger',
  hostDirectives: [ReplayedEvents],
  host: {
    '[attr.data-disabled]': 'select().effectiveDisabled() ? "" : null',
    '[attr.data-readonly]': 'select().readonly() ? "" : null',
  },
})
export class ForSelectTrigger<T = unknown> {
  private readonly self = host();
  /** The Select it opens, for a trigger outside it. Default: the one around it. */
  readonly forSelectTrigger = input<ForSelect<T> | ''>('');
  private readonly select = injectSelectOr(() => this.forSelectTrigger());

  constructor() {
    const { select, self } = this;
    role('combobox', {
      readonly: () => select().readonly(),
      required: () => select().required(),
      invalid: () => select().invalid(),
      busy: () => select().pending(),
    });
    self.attr('disabled', () => (select().effectiveDisabled() ? '' : null));
    opens(() => select().popup, {
      has: 'listbox',
      keys: ['ArrowDown', 'ArrowUp', 'Home', 'End'],
    });
    typeahead(() => select().options, {
      when: () => !select().multiple() && !select().effectiveDisabled() && !select().readonly(),
      from: () =>
        select()
          .options.known()
          .findIndex(({ value }) => !isUnset(value) && select().isSelected(value)),
      onMatch: (index) => select().selectOnly(select().options.known()[index]!.value),
    });
    self.on('focusout', (event) => {
      if (leavesControl(event, [select().popup.surface()?.element, select().element])) {
        select().markTouched();
      }
    });
  }
}
