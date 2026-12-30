import { Directive } from '@angular/core';

import { registerHandle } from 'forty-cdk/core';

import { host } from 'forty-cdk/kit';
import { injectTooltip } from './tooltip-context';

/**
 * An arrow that points at the trigger. Write it inside the content, and give it its size and look.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTooltipArrow]',
  exportAs: 'forTooltipArrow',
  host: { 'aria-hidden': 'true', 'data-tooltip-arrow': '' },
})
export class ForTooltipArrow {
  constructor() {
    const slot = injectTooltip('ForTooltipArrow').arrow;
    registerHandle(
      host().element,
      (element) => slot.register(element),
      (element) => slot.unregister(element),
    );
  }
}
