import { computed, inject, InjectionToken, type Signal } from '@angular/core';

import { assertRootContext, orphanContextError, unresolvedRootError } from 'forty-cdk/core';

import type { PopupReason } from 'forty-cdk/kit';
import type { ForHoverCard } from './hover-card';

/**
 * What the pieces of a HoverCard read from its root.
 *
 * @experimental It can change in any version.
 */
export type ForHoverCardContext = ForHoverCard;

/**
 * The root of the HoverCard a piece belongs to.
 *
 * Provide it with `useExisting`, naming the root itself or a subclass of it.
 *
 * @experimental It can change in any version.
 */
export const FOR_HOVER_CARD_CONTEXT = new InjectionToken<ForHoverCardContext>(
  'FOR_HOVER_CARD_CONTEXT',
);

/**
 * Why a card closed, as `popup.closedBy()` says it:
 *
 * - `'escape'`: `Escape` was pressed.
 * - `'tab'`: `Tab` left the content.
 * - `'hover'`: the pointer left the trigger and the content.
 * - `'focusOutside'`: focus left the trigger and the content.
 * - `'scroll'`: what contains the trigger scrolled.
 * - `'disabled'`: it was disabled while open.
 * - `'programmatic'`: `hide()` closed it.
 *
 * @experimental It can change in any version.
 */
export type ForHoverCardCloseReason =
  | Extract<PopupReason, 'escape' | 'tab' | 'hover' | 'focusOutside'>
  | 'scroll'
  | 'disabled'
  | 'programmatic';

/** The HoverCard around the element being constructed. */
export function injectHoverCard(piece: string): ForHoverCard {
  const card = inject(FOR_HOVER_CARD_CONTEXT, { optional: true });
  if (!card) {
    throw orphanContextError({
      code: 'FORCDK-KIT-HOVER-CARD-001',
      piece,
      root: '[forHoverCard]',
      token: 'FOR_HOVER_CARD_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-hover-card',
    token: 'FOR_HOVER_CARD_CONTEXT',
    root: '[forHoverCard]',
    piece,
    probe: () => card.popup.show,
  });
  return card;
}

/** The HoverCard given explicitly, else the one around the element. */
export function injectHoverCardOr(explicit: () => ForHoverCard | ''): Signal<ForHoverCard> {
  const around = inject(FOR_HOVER_CARD_CONTEXT, { optional: true });
  return computed(() => {
    const card = explicit() || around;
    if (!card) {
      throw unresolvedRootError({
        code: 'FORCDK-KIT-HOVER-CARD-002',
        trigger: '[forHoverCardTrigger]',
        root: '[forHoverCard]',
        token: 'FOR_HOVER_CARD_CONTEXT',
        exportAs: 'forHoverCard',
      });
    }
    assertRootContext({
      entryPoint: 'kit-hover-card',
      token: 'FOR_HOVER_CARD_CONTEXT',
      root: '[forHoverCard]',
      piece: 'ForHoverCardTrigger',
      probe: () => card.popup.show,
    });
    return card;
  });
}
