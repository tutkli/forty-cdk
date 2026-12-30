import { Directive } from '@angular/core';

import { registerHandle } from 'forty-cdk/core';

import { host } from 'forty-cdk/kit';
import { injectPopover } from './popover-context';

/**
 * The element inside the content that takes focus on open. When it cannot, `initialFocus` decides.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forPopoverInitialFocus]',
  exportAs: 'forPopoverInitialFocus',
})
export class ForPopoverInitialFocus {
  constructor() {
    const slot = injectPopover('ForPopoverInitialFocus').focusTarget;
    registerHandle(
      host().element,
      (element) => slot.register(element),
      (element) => slot.unregister(element),
    );
  }
}
