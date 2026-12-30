import { computed, inject, InjectionToken, type Signal } from '@angular/core';

import { assertRootContext, orphanContextError, unresolvedRootError } from 'forty-cdk/core';

import type { PopupReason } from 'forty-cdk/kit';
import type { ForTooltip } from './tooltip';

/**
 * What the pieces of a Tooltip read from its root.
 *
 * @experimental It can change in any version.
 */
export type ForTooltipContext = ForTooltip;

/**
 * The root of the Tooltip a piece belongs to.
 *
 * Provide it with `useExisting`, naming the root itself or a subclass of it.
 *
 * @experimental It can change in any version.
 */
export const FOR_TOOLTIP_CONTEXT = new InjectionToken<ForTooltipContext>('FOR_TOOLTIP_CONTEXT');

/**
 * Why a tooltip closed, as `popup.closedBy()` says it:
 *
 * - `'press'`: its trigger was pressed.
 * - `'escape'`: `Escape` was pressed.
 * - `'hover'`: the pointer left the trigger and the content.
 * - `'focusOutside'`: focus left the trigger.
 * - `'scroll'`: what contains the trigger scrolled.
 * - `'disabled'`: it was disabled while open.
 * - `'programmatic'`: `hide()` closed it.
 *
 * @experimental It can change in any version.
 */
export type ForTooltipCloseReason =
  | Extract<PopupReason, 'press' | 'escape' | 'hover' | 'focusOutside'>
  | 'scroll'
  | 'disabled'
  | 'programmatic';

/** The Tooltip around the element being constructed. */
export function injectTooltip(piece: string): ForTooltip {
  const tooltip = inject(FOR_TOOLTIP_CONTEXT, { optional: true });
  if (!tooltip) {
    throw orphanContextError({
      code: 'FORCDK-KIT-TOOLTIP-001',
      piece,
      root: '[forTooltip]',
      token: 'FOR_TOOLTIP_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-tooltip',
    token: 'FOR_TOOLTIP_CONTEXT',
    root: '[forTooltip]',
    piece,
    probe: () => tooltip.popup.show,
  });
  return tooltip;
}

/** The Tooltip given explicitly, else the one around the element. */
export function injectTooltipOr(explicit: () => ForTooltip | ''): Signal<ForTooltip> {
  const around = inject(FOR_TOOLTIP_CONTEXT, { optional: true });
  return computed(() => {
    const tooltip = explicit() || around;
    if (!tooltip) {
      throw unresolvedRootError({
        code: 'FORCDK-KIT-TOOLTIP-002',
        trigger: '[forTooltipTrigger]',
        root: '[forTooltip]',
        token: 'FOR_TOOLTIP_CONTEXT',
        exportAs: 'forTooltip',
      });
    }
    assertRootContext({
      entryPoint: 'kit-tooltip',
      token: 'FOR_TOOLTIP_CONTEXT',
      root: '[forTooltip]',
      piece: 'ForTooltipTrigger',
      probe: () => tooltip.popup.show,
    });
    return tooltip;
  });
}
