import { Directive, input } from '@angular/core';

import { leavesControl } from 'forty-cdk/core';

import { host, opens, ReplayedEvents, role, typeahead } from 'forty-cdk/kit';
import type { ForTimePicker } from './time-picker';
import { injectTimePickerOr } from './time-picker-context';

/**
 * Opens and closes the list of times. While closed, the arrows, `Home` and `End` open it, and typing
 * selects the time that matches.
 *
 * With `anatomy="field"` it is a plain button, and it needs a name of its own.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTimePickerTrigger]',
  exportAs: 'forTimePickerTrigger',
  hostDirectives: [ReplayedEvents],
  host: {
    '[attr.data-disabled]': 'picker().effectiveDisabled() ? "" : null',
    '[attr.data-readonly]': 'picker().effectiveReadonly() ? "" : null',
  },
})
export class ForTimePickerTrigger<D = unknown> {
  private readonly self = host();
  /** The TimePicker it opens, for a trigger outside it. Default: the one around it. */
  readonly forTimePickerTrigger = input<ForTimePicker<D> | ''>('');
  private readonly picker = injectTimePickerOr(() => this.forTimePickerTrigger());

  constructor() {
    const { picker, self } = this;
    role(
      'combobox',
      {
        readonly: () => picker().effectiveReadonly(),
        required: () => picker().required(),
        invalid: () => picker().invalid(),
        busy: () => picker().pending(),
      },
      () => !picker().adoptsField(),
    );
    self.attr('disabled', () => (picker().effectiveDisabled() ? '' : null));
    opens(() => picker().popup, {
      has: 'listbox',
      keys: ['ArrowDown', 'ArrowUp', 'Home', 'End'],
    });
    typeahead(() => picker().times, {
      when: () => !picker().effectiveDisabled() && !picker().effectiveReadonly(),
      from: () =>
        picker()
          .slots()
          .findIndex(({ selected }) => selected),
      onMatch: (index) => picker().select(picker().slots()[index]!.value),
    });
    self.on('focusout', (event) => {
      if (leavesControl(event, [self.element, ...picker().touchBoundaries()])) {
        picker().markTouched();
      }
    });
  }
}
