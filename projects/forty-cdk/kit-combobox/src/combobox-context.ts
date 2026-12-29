import { computed, inject, InjectionToken, type Signal } from '@angular/core';

import { assertRootContext, orphanContextError, unresolvedRootError } from 'forty-cdk/core';

import type { PopupReason } from 'forty-cdk/kit';
import type { ForCombobox } from './combobox';

export type { ForComboboxOpenHighlight } from 'forty-cdk/defaults';

/**
 * What the pieces of a Combobox read from its root.
 *
 * @experimental It can change in any version.
 */
export type ForComboboxContext<T = unknown> = ForCombobox<T>;

/**
 * The root of the Combobox a piece belongs to.
 *
 * Provide it with `useExisting`, naming the root itself or a subclass of it.
 *
 * @experimental It can change in any version.
 */
export const FOR_COMBOBOX_CONTEXT = new InjectionToken<ForComboboxContext>('FOR_COMBOBOX_CONTEXT');

/**
 * How the input completes what the user types.
 *
 * @experimental It can change in any version.
 */
export type ForComboboxAutocomplete = 'none' | 'list' | 'inline' | 'both';

/**
 * The option the list opens on.
 *
 * @experimental It can change in any version.
 */
export type ForComboboxInitialFocus = 'first' | 'last' | 'selected';

/**
 * Why a combobox closed, as `popup.closedBy()` says it. Besides the reasons of every popup:
 *
 * - `'select'`: an option was chosen.
 * - `'programmatic'`: `closeOverlay()` or `toggle()` closed it.
 *
 * @experimental It can change in any version.
 */
export type ForComboboxCloseReason = Exclude<PopupReason, 'hover'> | 'select' | 'programmatic';

/** The Combobox around the element being constructed. */
export function injectCombobox<T = unknown>(piece: string): ForCombobox<T> {
  const combobox = inject(FOR_COMBOBOX_CONTEXT, { optional: true });
  if (!combobox) {
    throw orphanContextError({
      code: 'FORCDK-KIT-COMBOBOX-003',
      piece,
      root: '[forCombobox]',
      token: 'FOR_COMBOBOX_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-combobox',
    token: 'FOR_COMBOBOX_CONTEXT',
    root: '[forCombobox]',
    piece,
    probe: () => combobox.popup.show,
  });
  return combobox as unknown as ForCombobox<T>;
}

/** The Combobox given explicitly, else the one around the element. */
export function injectComboboxOr<T>(explicit: () => ForCombobox<T> | ''): Signal<ForCombobox<T>> {
  const around = inject(FOR_COMBOBOX_CONTEXT, { optional: true });
  return computed(() => {
    const combobox = explicit() || (around as unknown as ForCombobox<T> | null);
    if (!combobox) {
      throw unresolvedRootError({
        code: 'FORCDK-KIT-COMBOBOX-004',
        trigger: '[forComboboxTrigger]',
        root: '[forCombobox]',
        token: 'FOR_COMBOBOX_CONTEXT',
        exportAs: 'forCombobox',
      });
    }
    assertRootContext({
      entryPoint: 'kit-combobox',
      token: 'FOR_COMBOBOX_CONTEXT',
      root: '[forCombobox]',
      piece: 'ForComboboxTrigger',
      probe: () => combobox.popup.show,
    });
    return combobox;
  });
}
