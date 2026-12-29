import { inject, InjectionToken, type Signal } from '@angular/core';

import { assertRootContext, orphanContextError, type WritingDirection } from 'forty-cdk/core';

import type { Items } from 'forty-cdk/kit';
import type { MenuOwner } from 'forty-cdk/kit-menu';
import type { ForMenubarTrigger } from './menubar-trigger';

/**
 * What a `[forMenubar]` shares with its triggers.
 *
 * @experimental It can change in any version.
 */
export interface ForMenubarContext extends MenuOwner {
  /** Value of the trigger whose menu is open, or `null`. */
  readonly value: Signal<string | null>;
  /** Axis the triggers run along. */
  readonly orientation: Signal<'horizontal' | 'vertical'>;
  /** Reading direction. */
  readonly dir: Signal<WritingDirection>;
  /** Whether the arrows go on from the other end. */
  readonly loop: Signal<boolean>;
  /** Whether no trigger can be used. */
  readonly disabled: Signal<boolean>;
  /** The triggers, in DOM order. */
  readonly triggers: Items<ForMenubarTrigger>;
  /** The trigger whose menu is open, or `null`. */
  readonly active: Signal<ForMenubarTrigger | null>;
  /** Opens the menu of the trigger with this value, or closes the open one with `null`. */
  setOpen(value: string | null): void;
  /** Opens the menu beside the open one on its first item, when there is an enabled one. */
  openBeside(direction: 'next' | 'prev', event?: Event): void;
}

/**
 * DI token for the menubar, provided by `[forMenubar]`.
 *
 * Provide it with `useExisting`, naming the root itself or a subclass of it.
 *
 * @experimental It can change in any version.
 */
export const FOR_MENUBAR_CONTEXT = new InjectionToken<ForMenubarContext>('FOR_MENUBAR_CONTEXT');

/** The menubar around the element being constructed. */
export function injectMenubar(piece: string): ForMenubarContext {
  const bar = inject(FOR_MENUBAR_CONTEXT, { optional: true });
  if (!bar) {
    throw orphanContextError({
      code: 'FORCDK-KIT-MENUBAR-001',
      piece,
      root: '[forMenubar]',
      token: 'FOR_MENUBAR_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-menubar',
    token: 'FOR_MENUBAR_CONTEXT',
    root: '[forMenubar]',
    piece,
    probe: () => bar.openBeside,
  });
  return bar;
}
