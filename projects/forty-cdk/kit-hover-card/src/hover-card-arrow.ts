import { Directive } from '@angular/core';

import { registerHandle } from 'forty-cdk/core';

import { host } from 'forty-cdk/kit';
import { injectHoverCard } from './hover-card-context';

/**
 * An arrow that points at the trigger. Write it inside the content, and give it its size and look.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forHoverCardArrow]',
  exportAs: 'forHoverCardArrow',
  host: { 'aria-hidden': 'true', 'data-hover-card-arrow': '' },
})
export class ForHoverCardArrow {
  constructor() {
    const slot = injectHoverCard('ForHoverCardArrow').arrow;
    registerHandle(
      host().element,
      (element) => slot.register(element),
      (element) => slot.unregister(element),
    );
  }
}
