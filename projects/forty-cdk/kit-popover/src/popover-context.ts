import { computed, inject, InjectionToken, type Signal } from '@angular/core';

import { assertRootContext, orphanContextError, unresolvedRootError } from 'forty-cdk/core';

import type { PopupReason } from 'forty-cdk/kit';
import type { ForPopover } from './popover';

/**
 * What the pieces of a Popover read from its root.
 *
 * @experimental It can change in any version.
 */
export type ForPopoverContext = ForPopover;

/**
 * The root of the Popover a piece belongs to.
 *
 * Provide it with `useExisting`, naming the root itself or a subclass of it.
 *
 * @experimental It can change in any version.
 */
export const FOR_POPOVER_CONTEXT = new InjectionToken<ForPopoverContext>('FOR_POPOVER_CONTEXT');

/**
 * Why a popover closed, as `popup.closedBy()` says it. Besides the reasons of every popup:
 *
 * - `'programmatic'`: `[forPopoverClose]`, `close()` or `toggle()` closed it.
 *
 * @experimental It can change in any version.
 */
export type ForPopoverCloseReason = Exclude<PopupReason, 'hover'> | 'programmatic';

/** The Popover around the element being constructed. */
export function injectPopover(piece: string): ForPopover {
  const popover = inject(FOR_POPOVER_CONTEXT, { optional: true });
  if (!popover) {
    throw orphanContextError({
      code: 'FORCDK-KIT-POPOVER-001',
      piece,
      root: '[forPopover]',
      token: 'FOR_POPOVER_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-popover',
    token: 'FOR_POPOVER_CONTEXT',
    root: '[forPopover]',
    piece,
    probe: () => popover.popup.show,
  });
  return popover;
}

/** The Popover given explicitly, else the one around the element. */
export function injectPopoverOr(explicit: () => ForPopover | ''): Signal<ForPopover> {
  const around = inject(FOR_POPOVER_CONTEXT, { optional: true });
  return computed(() => {
    const popover = explicit() || around;
    if (!popover) {
      throw unresolvedRootError({
        code: 'FORCDK-KIT-POPOVER-002',
        trigger: '[forPopoverTrigger]',
        root: '[forPopover]',
        token: 'FOR_POPOVER_CONTEXT',
        exportAs: 'forPopover',
      });
    }
    assertRootContext({
      entryPoint: 'kit-popover',
      token: 'FOR_POPOVER_CONTEXT',
      root: '[forPopover]',
      piece: 'ForPopoverTrigger',
      probe: () => popover.popup.show,
    });
    return popover;
  });
}
