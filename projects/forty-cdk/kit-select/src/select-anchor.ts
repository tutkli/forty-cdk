import { Directive } from '@angular/core';

import { registerHandle } from 'forty-cdk/core';

import { host } from 'forty-cdk/kit';
import { injectSelect } from './select-context';

/**
 * The element the options are placed against, when it is not the trigger.
 *
 * @experimental It can change in any version.
 */
@Directive({ selector: '[forSelectAnchor]', exportAs: 'forSelectAnchor' })
export class ForSelectAnchor {
  constructor() {
    const { anchor } = injectSelect('ForSelectAnchor').popup;
    registerHandle(
      host().element,
      (element) => anchor.register(element),
      (element) => anchor.unregister(element),
    );
  }
}
