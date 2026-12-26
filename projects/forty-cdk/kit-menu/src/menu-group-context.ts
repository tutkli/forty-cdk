import { inject, InjectionToken } from '@angular/core';

import { orphanContextError } from 'forty-cdk/core';

/**
 * Coordination contract owned by `[forMenuGroup]` and `[forMenuRadioGroup]`.
 * `[forMenuGroupLabel]` registers its generated id so the group wires
 * `aria-labelledby`.
 *
 * @experimental It can change in any version.
 */
export interface ForMenuGroupContext {
  /** Names the group with the label of this id. */
  registerLabel(id: string): void;
  /** Forgets the label of this id. */
  unregisterLabel(id: string): void;
}

/**
 * The group a label of a menu is in.
 *
 * @experimental It can change in any version.
 */
export const FOR_MENU_GROUP_CONTEXT = new InjectionToken<ForMenuGroupContext>(
  'FOR_MENU_GROUP_CONTEXT',
);

export function injectMenuGroupContext(piece: string): ForMenuGroupContext {
  const ctx = inject(FOR_MENU_GROUP_CONTEXT, { optional: true });
  if (!ctx) {
    throw orphanContextError({
      code: 'FORCDK-KIT-MENU-002',
      piece,
      root: '[forMenuGroup] or [forMenuRadioGroup]',
      token: 'FOR_MENU_GROUP_CONTEXT',
    });
  }
  return ctx;
}
