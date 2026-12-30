import { Directive } from '@angular/core';

import { registerHandle } from 'forty-cdk/core';

import { host } from 'forty-cdk/kit';
import { injectPopover } from './popover-context';

/**
 * An arrow that points at the trigger. Write it inside the content, and give it its size and look.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forPopoverArrow]',
  exportAs: 'forPopoverArrow',
  host: { 'aria-hidden': 'true', 'data-popover-arrow': '' },
})
export class ForPopoverArrow {
  constructor() {
    const slot = injectPopover('ForPopoverArrow').arrow;
    registerHandle(
      host().element,
      (element) => slot.register(element),
      (element) => slot.unregister(element),
    );
  }
}
