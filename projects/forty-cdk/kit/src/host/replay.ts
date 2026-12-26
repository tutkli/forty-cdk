import { Directive } from '@angular/core';

import { host } from './host';

/**
 * Hands the traits of an element the clicks and keys made before hydration, when the application
 * enables event replay. Add it to the `hostDirectives` of a directive whose traits handle those
 * events; several directives of one element can.
 *
 * @experimental It can change in any version.
 */
@Directive({
  host: {
    '(click)': 'replay($event)',
    '(keydown)': 'replay($event)',
    '(keyup)': 'replay($event)',
  },
})
export class ReplayedEvents {
  readonly #host = host();

  protected replay(event: Event): void {
    this.#host.replay(event);
  }
}
