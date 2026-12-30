import { Directive } from '@angular/core';

import { registerHandle } from 'forty-cdk/core';

import { host } from 'forty-cdk/kit';
import { injectPopover } from './popover-context';

/**
 * The element the popover is placed against, when it is not the trigger. A press on it is outside.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forPopoverAnchor]',
  exportAs: 'forPopoverAnchor',
})
export class ForPopoverAnchor {
  constructor() {
    const slot = injectPopover('ForPopoverAnchor').popup.anchor;
    registerHandle(
      host().element,
      (element) => slot.register(element),
      (element) => slot.unregister(element),
    );
  }
}
