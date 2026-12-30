import { Directive, input } from '@angular/core';

import { peekTrigger } from 'forty-cdk/kit';
import type { ForHoverCard } from './hover-card';
import { injectHoverCardOr } from './hover-card-context';

/**
 * The link or the name the card is about. It opens with the pointer over it or with keyboard focus.
 *
 * @experimental It can change in any version.
 */
@Directive({ selector: '[forHoverCardTrigger]', exportAs: 'forHoverCardTrigger' })
export class ForHoverCardTrigger {
  /** The HoverCard it opens, for a trigger outside it. Default: the one around it. */
  readonly forHoverCardTrigger = input<ForHoverCard | ''>('');
  readonly #card = injectHoverCardOr(() => this.forHoverCardTrigger());

  constructor() {
    peekTrigger(
      () => this.#card().peek,
      () => this.canOpen(),
    );
  }

  /**
   * Whether the user can open the card from this trigger. Override it in a subclass, for example
   * while there is nothing to preview. It is asked each time, and does not close one that is open.
   */
  protected canOpen(): boolean {
    return true;
  }
}
