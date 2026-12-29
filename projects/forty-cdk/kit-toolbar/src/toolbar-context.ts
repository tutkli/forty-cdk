import { inject, InjectionToken, type Signal } from '@angular/core';

import { assertRootContext, orphanContextError } from 'forty-cdk/core';

import type { Items } from 'forty-cdk/kit';

/**
 * What a `[forToolbar]` shares with the pieces inside it.
 *
 * @experimental It can change in any version.
 */
export interface ForToolbarContext {
  /** Axis the controls run along. */
  readonly orientation: Signal<'horizontal' | 'vertical'>;
  /** Whether no control can be used. */
  readonly disabled: Signal<boolean>;
  /** The controls, in DOM order. A control of your own joins with `item(toolbar.items, …)`. */
  readonly items: Items<never>;
}

/**
 * DI token for the toolbar, provided by `[forToolbar]`.
 *
 * Provide it with `useExisting`, naming the root itself or a subclass of it. A subclass has
 * `provideForToolbar`, which does it.
 *
 * @experimental It can change in any version.
 */
export const FOR_TOOLBAR_CONTEXT = new InjectionToken<ForToolbarContext>('FOR_TOOLBAR_CONTEXT');

export function injectToolbarContext(piece: string): ForToolbarContext {
  const context = inject(FOR_TOOLBAR_CONTEXT, { optional: true });
  if (!context) {
    throw orphanContextError({
      code: 'FORCDK-KIT-TOOLBAR-001',
      piece,
      root: '[forToolbar]',
      token: 'FOR_TOOLBAR_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-toolbar',
    token: 'FOR_TOOLBAR_CONTEXT',
    root: '[forToolbar]',
    piece,
    probe: () => context.items.keyedAt,
  });
  return context;
}
