import { Directive } from '@angular/core';

import { registerA11yDescription } from 'forty-cdk/core';

import { injectPopover } from './popover-context';

/**
 * A text that describes the popover, announced after its name.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forPopoverDescription]',
  exportAs: 'forPopoverDescription',
  host: { '[id]': 'id' },
})
export class ForPopoverDescription {
  private readonly id = registerA11yDescription(
    injectPopover('ForPopoverDescription'),
    'for-popover-description',
  );
}
