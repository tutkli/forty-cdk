import { Directive, input } from '@angular/core';

import { fromSurfaceIn, hostDescribedBy } from 'forty-cdk/core';

import { host, peekTrigger } from 'forty-cdk/kit';
import type { ForTooltip } from './tooltip';
import { injectTooltipOr } from './tooltip-context';

/**
 * The element the tooltip describes. It opens with the pointer over it or with keyboard focus, and
 * closes when pressed. Use one that takes focus, such as a button.
 *
 * @experimental It can change in any version.
 */
@Directive({ selector: '[forTooltipTrigger]', exportAs: 'forTooltipTrigger' })
export class ForTooltipTrigger {
  /** The Tooltip it opens, for a trigger outside it. Default: the one around it. */
  readonly forTooltipTrigger = input<ForTooltip | ''>('');
  readonly #tooltip = injectTooltipOr(() => this.forTooltipTrigger());

  constructor() {
    const self = host();
    peekTrigger(
      () => this.#tooltip().peek,
      () => this.canOpen() && this.#tooltip().adds(self.element),
    );
    hostDescribedBy(() => {
      const { popup } = this.#tooltip();
      return popup.open() && popup.trigger() === self ? (popup.surface()?.id ?? null) : null;
    });
    const press = (event: Event): void => {
      if (fromSurfaceIn(self.element, event)) {
        return;
      }
      const { peek, popup } = this.#tooltip();
      peek.cancel();
      if (popup.open()) {
        popup.hide('press', event);
      }
    };
    self.on('pointerdown', press);
    self.on('click', press);
  }

  /**
   * Whether the user can open the tooltip from this trigger. Override it in a subclass, for example
   * while there is no message. It is asked each time, and does not close one that is open.
   */
  protected canOpen(): boolean {
    return true;
  }
}
