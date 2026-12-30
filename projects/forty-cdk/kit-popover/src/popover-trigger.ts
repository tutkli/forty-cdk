import { booleanAttribute, computed, Directive, input } from '@angular/core';

import { hostButtonType, reflectDisabled } from 'forty-cdk/core';

import { host, ReplayedEvents, trigger } from 'forty-cdk/kit';
import type { ForPopover } from './popover';
import { injectPopoverOr } from './popover-context';

/**
 * The button that opens and closes the popover.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forPopoverTrigger]',
  exportAs: 'forPopoverTrigger',
  hostDirectives: [ReplayedEvents],
  host: {
    '[attr.type]': 'buttonType()',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
  },
})
export class ForPopoverTrigger {
  private readonly buttonType = hostButtonType();
  /** The Popover it opens, for a trigger outside it. Default: the one around it. */
  readonly forPopoverTrigger = input<ForPopover | ''>('');
  readonly #popover = injectPopoverOr(() => this.forPopoverTrigger());
  /** Whether this trigger neither opens nor closes it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Whether it or the popover is disabled. */
  readonly effectiveDisabled = computed(() => this.disabled() || this.#popover().disabled());

  constructor() {
    const self = host();
    trigger(() => this.#popover().popup, { has: 'dialog' });
    self.on('click', (event) => {
      if (this.effectiveDisabled()) {
        return false;
      }
      const { popup } = this.#popover();
      if (popup.open()) {
        popup.hide('press', event);
      } else {
        popup.show(event, self);
      }
      return true;
    });
    reflectDisabled(this.effectiveDisabled);
  }
}
