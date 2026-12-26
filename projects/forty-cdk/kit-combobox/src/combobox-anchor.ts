import { Directive } from '@angular/core';

import { registerHandle } from 'forty-cdk/core';

import { host } from 'forty-cdk/kit';
import { injectCombobox } from './combobox-context';

/**
 * Places the options against this element instead of the input or the trigger.
 *
 * @experimental It can change in any version.
 */
@Directive({ selector: '[forComboboxAnchor]', exportAs: 'forComboboxAnchor' })
export class ForComboboxAnchor {
  constructor() {
    const { anchor } = injectCombobox('ForComboboxAnchor').popup;
    registerHandle(
      host().element,
      (element) => anchor.register(element),
      (element) => anchor.unregister(element),
    );
  }
}
