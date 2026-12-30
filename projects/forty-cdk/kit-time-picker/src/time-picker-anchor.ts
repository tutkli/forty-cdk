import { Directive } from '@angular/core';

import { registerHandle } from 'forty-cdk/core';

import { host } from 'forty-cdk/kit';
import { injectTimePicker } from './time-picker-context';

/**
 * The element the list are placed against, when it is not the trigger.
 *
 * @experimental It can change in any version.
 */
@Directive({ selector: '[forTimePickerAnchor]', exportAs: 'forTimePickerAnchor' })
export class ForTimePickerAnchor {
  constructor() {
    const { anchor } = injectTimePicker('ForTimePickerAnchor').popup;
    registerHandle(
      host().element,
      (element) => anchor.register(element),
      (element) => anchor.unregister(element),
    );
  }
}
