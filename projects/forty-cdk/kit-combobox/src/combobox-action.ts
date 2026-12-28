import { afterNextRender, booleanAttribute, Directive, input, output, signal } from '@angular/core';

import { focusAfterPress, fortyError, hostButtonType } from 'forty-cdk/core';

import { activate, host, member, moveOnKeys, ReplayedEvents, tabRing } from 'forty-cdk/kit';
import { injectCombobox } from './combobox-context';

/**
 * A button beside the `[forComboboxList]`, such as "Create new…", that is not an option and never
 * changes the selection. While the options are shown, `Tab` moves between the input and the enabled
 * actions without closing.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forComboboxAction]',
  exportAs: 'forComboboxAction',
  hostDirectives: [ReplayedEvents],
  host: {
    role: 'button',
    '[id]': 'id()',
    '[attr.type]': 'buttonType()',
    tabindex: '-1',
    '[attr.aria-disabled]': 'disabled() ? "true" : null',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.data-highlighted]': 'focused() ? "" : null',
  },
})
export class ForComboboxAction {
  private readonly buttonType = hostButtonType();
  private readonly focused = signal(false);

  /** Whether it can be neither reached nor pressed. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * It was pressed. The options stay shown unless the application closes them, and then focus goes
   * back to the input or the trigger, unless the application moved it.
   */
  readonly activate = output<void>();

  /** Id of the button. Without one, it has the one in the template or a generated one. */
  readonly _idInput = input<string | null | undefined>(null, { alias: 'id' });
  /** The resolved id. */
  readonly id = host().followId(this._idInput);

  constructor() {
    const { effectiveDisabled, list, popup, ring } = injectCombobox('ForComboboxAction');
    const self = host();
    member<ForComboboxAction>(ring, { value: () => this, disabled: () => this.disabled() });
    moveOnKeys(ring, tabRing(), { when: popup.open });
    const press = (): void => {
      if (!effectiveDisabled()) {
        focusAfterPress(self.element);
        this.activate.emit();
      }
    };
    activate(ring, press, { onKeyDown: true, when: () => !this.disabled() });
    self.on('focus', () => this.focused.set(true));
    self.on('blur', () => this.focused.set(false));

    afterNextRender(() => {
      if (!list()) {
        throw fortyError({
          code: 'FORCDK-KIT-COMBOBOX-001',
          message:
            '[forComboboxAction] must sit inside a [forComboboxContent] that also contains a ' +
            '[forComboboxList].',
          cause:
            'Without a list, [forComboboxContent] carries role="listbox", so a role="button" action ' +
            'placed directly inside it is an invalid listbox child (aria-required-owned).',
          fix: 'Wrap the options in a <div forComboboxList> so the action becomes a sibling of the listbox.',
        });
      }
    });
  }
}
