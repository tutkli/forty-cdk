import { Directive } from '@angular/core';

import { registerA11yName } from 'forty-cdk/core';

import { injectPopover } from './popover-context';

/**
 * The visible title of the popover, which names it.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forPopoverTitle]',
  exportAs: 'forPopoverTitle',
  host: { '[id]': 'id' },
})
export class ForPopoverTitle {
  private readonly id = registerA11yName(injectPopover('ForPopoverTitle'), 'for-popover-title');
}
