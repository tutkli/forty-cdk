import { InjectionToken } from '@angular/core';

import type { MenuRoot } from 'forty-cdk/kit-menu';

/**
 * The menu a `[forContextMenuTrigger]` opens.
 *
 * Provide it with `useExisting`, naming the root itself or a subclass of it.
 *
 * @experimental It can change in any version.
 */
export const FOR_CONTEXT_MENU_CONTEXT = new InjectionToken<MenuRoot>('FOR_CONTEXT_MENU_CONTEXT');
