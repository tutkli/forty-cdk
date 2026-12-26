import { inject, InjectionToken, type Signal } from '@angular/core';

import { orphanContextError } from 'forty-cdk/core';

/**
 * Coordination contract owned by `[forMenuRadioGroup]`. Radio items inject
 * it to read selection state and request a value change. Independent from
 * the parent menu's context so radio items can compose without the radio
 * group needing to know about menu internals (and vice versa).
 *
 * @experimental It can change in any version.
 */
export interface ForMenuRadioGroupContext {
  /**
   * The selected value, or `null` when nothing is selected, as a read-only
   * signal. Mutate it through `select` or the root's `[(value)]` binding
   * rather than writing it directly.
   */
  readonly value: Signal<string | null>;
  /** Whether `value` is the checked one. */
  isSelected(value: string): boolean;
  /** Checks the item of `value`. */
  select(value: string): void;
}

/**
 * The radio group an item of a menu is in.
 *
 * @experimental It can change in any version.
 */
export const FOR_MENU_RADIO_GROUP_CONTEXT = new InjectionToken<ForMenuRadioGroupContext>(
  'FOR_MENU_RADIO_GROUP_CONTEXT',
);

export function injectMenuRadioGroupContext(piece: string): ForMenuRadioGroupContext {
  const ctx = inject(FOR_MENU_RADIO_GROUP_CONTEXT, { optional: true });
  if (!ctx) {
    throw orphanContextError({
      code: 'FORCDK-KIT-MENU-004',
      piece,
      root: '[forMenuRadioGroup]',
      token: 'FOR_MENU_RADIO_GROUP_CONTEXT',
    });
  }
  return ctx;
}
