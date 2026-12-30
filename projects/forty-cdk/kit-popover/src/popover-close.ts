import { Directive } from '@angular/core';

import { hostButtonType } from 'forty-cdk/core';

import { host, ReplayedEvents } from 'forty-cdk/kit';
import { injectPopover } from './popover-context';

/**
 * A button that closes the popover, also when it is not `dismissible`.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forPopoverClose]',
  exportAs: 'forPopoverClose',
  hostDirectives: [ReplayedEvents],
  host: { '[attr.type]': 'buttonType()' },
})
export class ForPopoverClose {
  private readonly buttonType = hostButtonType();

  constructor() {
    const popover = injectPopover('ForPopoverClose');
    host().on('click', () => popover.close());
  }
}
