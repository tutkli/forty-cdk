import { computed, inject, InjectionToken, type Signal } from '@angular/core';

import { assertRootContext, orphanContextError, unresolvedRootError } from 'forty-cdk/core';

import type { PopupReason } from 'forty-cdk/kit';
import type { ForSelect } from './select';

/**
 * What the pieces of a Select read from its root.
 *
 * @experimental It can change in any version.
 */
export type ForSelectContext<T = unknown> = ForSelect<T>;

/**
 * The option the user is on when the list opens. `'selected'` is the first one without a selection.
 *
 * @experimental It can change in any version.
 */
export type ForSelectInitialFocus = 'first' | 'last' | 'selected';

/**
 * The root of the Select a piece belongs to.
 *
 * Provide it with `useExisting`, naming the root itself or a subclass of it.
 *
 * @experimental It can change in any version.
 */
export const FOR_SELECT_CONTEXT = new InjectionToken<ForSelectContext>('FOR_SELECT_CONTEXT');

/**
 * Why a select closed, as `popup.closedBy()` says it. Besides the reasons of every popup:
 *
 * - `'select'`: an option was chosen.
 * - `'programmatic'`: your code closed it with this reason. The library never gives it.
 *
 * @experimental It can change in any version.
 */
export type ForSelectCloseReason = Exclude<PopupReason, 'hover'> | 'select' | 'programmatic';

/** The Select around the element being constructed. */
export function injectSelect<T = unknown>(piece: string): ForSelect<T> {
  const select = inject(FOR_SELECT_CONTEXT, { optional: true });
  if (!select) {
    throw orphanContextError({
      code: 'FORCDK-KIT-SELECT-001',
      piece,
      root: '[forSelect]',
      token: 'FOR_SELECT_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-select',
    token: 'FOR_SELECT_CONTEXT',
    root: '[forSelect]',
    piece,
    probe: () => select.popup.show,
  });
  return select as unknown as ForSelect<T>;
}

/** The Select given explicitly, else the one around the element. */
export function injectSelectOr<T>(explicit: () => ForSelect<T> | ''): Signal<ForSelect<T>> {
  const around = inject(FOR_SELECT_CONTEXT, { optional: true }) as unknown as ForSelect<T> | null;
  return computed(() => {
    const select = explicit() || around;
    if (!select) {
      throw unresolvedRootError({
        code: 'FORCDK-KIT-SELECT-002',
        trigger: '[forSelectTrigger]',
        root: '[forSelect]',
        token: 'FOR_SELECT_CONTEXT',
        exportAs: 'forSelect',
      });
    }
    assertRootContext({
      entryPoint: 'kit-select',
      token: 'FOR_SELECT_CONTEXT',
      root: '[forSelect]',
      piece: 'ForSelectTrigger',
      probe: () => select.popup.show,
    });
    return select;
  });
}
