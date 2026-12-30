import { computed, Directive } from '@angular/core';

import { warnIfMountedWhileClosed } from 'forty-cdk/core-overlay';

import { arrow, beside, surface } from 'forty-cdk/kit';
import { injectHoverCard } from './hover-card-context';

/**
 * What the card shows. Render it inside `@if (card.open())`.
 *
 * It takes no focus when it opens. When it closes with focus in it, focus goes back to the trigger.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forHoverCardContent]',
  exportAs: 'forHoverCardContent',
  host: { '[attr.data-reduced-motion]': 'card.reducedMotion() ? "" : null' },
})
export class ForHoverCardContent {
  private readonly card = injectHoverCard('ForHoverCardContent');

  constructor() {
    const { card } = this;
    surface(card.popup, {
      place: (popup) =>
        beside({
          side: card.side,
          align: card.align,
          sideOffset: card.sideOffset,
          alignOffset: card.alignOffset,
          avoidCollisions: card.avoidCollisions,
          collisionPadding: card.collisionPadding,
          sticky: card.sticky,
          hideWhenDetached: card.hideWhenDetached,
          clipUntilPositioned: card.clipUntilPositioned,
          arrow: arrow(card.arrow.element, card.arrowPadding),
        })({ ...popup, reference: computed(() => popup.trigger()?.element ?? null) }),
      focus: () => null,
      restore: () => card.peek.hasFocus(),
      tabOut: () => false,
      passive: true,
    });
    card.peek.surface();
    warnIfMountedWhileClosed({
      primitive: 'kit-hover-card',
      piece: '[forHoverCardContent]',
      condition: 'card.open()',
      open: card.open,
    });
  }
}
