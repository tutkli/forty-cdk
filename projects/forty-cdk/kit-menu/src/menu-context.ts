import { inject, InjectionToken, type InjectOptions } from '@angular/core';

import { assertRootContext, orphanContextError } from 'forty-cdk/core';

import type { MenuRoot } from './menu-root';

/**
 * The menu a piece belongs to, or how to find it when several share one place in the template.
 *
 * Provide it with `useExisting`, naming the root itself or a subclass of it.
 *
 * @experimental It can change in any version.
 */
export const FOR_MENU_CONTEXT = new InjectionToken<MenuRoot | (() => MenuRoot | null)>(
  'FOR_MENU_CONTEXT',
);

/**
 * The menu around the element being constructed, or `null`.
 *
 * Internal kit tier — exported from `forty-cdk/kit-menu` for the library's own entry points, with no
 * semver guarantee.
 *
 * @experimental It can change in any version.
 */
export function findMenu(options: InjectOptions = {}): MenuRoot | null {
  const found = inject(FOR_MENU_CONTEXT, { ...options, optional: true });
  return typeof found === 'function' ? found() : found;
}

/** The menu around the element being constructed. */
export function injectMenu(piece: string): MenuRoot {
  const menu = findMenu();
  if (!menu) {
    throw orphanContextError({
      code: 'FORCDK-KIT-MENU-001',
      piece,
      root: '[forMenu], [forDropdownMenu], [forContextMenu], [forMenubar], or [forMenuSub]',
      token: 'FOR_MENU_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-menu',
    token: 'FOR_MENU_CONTEXT',
    root: '[forMenu], [forDropdownMenu], [forContextMenu], [forMenubar], or [forMenuSub]',
    piece,
    probe: () => menu.popup.show,
  });
  return menu;
}
