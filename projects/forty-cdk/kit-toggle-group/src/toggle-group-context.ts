import { inject, InjectionToken, type Signal } from '@angular/core';

import { assertRootContext, orphanContextError } from 'forty-cdk/core';

import type { Items } from 'forty-cdk/kit';

/**
 * What a `[forToggleGroup]` shares with its items.
 *
 * @experimental It can change in any version.
 */
export interface ForToggleGroupContext {
  /** Values of the pressed items. */
  readonly value: Signal<readonly string[]>;
  /** Axis the items run along. */
  readonly orientation: Signal<'horizontal' | 'vertical'>;
  /** The items, in DOM order. */
  readonly items: Items<string>;
  /** The list around the group that has the tab stop, such as the one of a toolbar, or `null`. */
  readonly outer: Items<never> | null;
}

/**
 * DI token for the group, provided by `[forToggleGroup]`.
 *
 * Provide it with `useExisting`, naming the root itself or a subclass of it.
 *
 * @experimental It can change in any version.
 */
export const FOR_TOGGLE_GROUP_CONTEXT = new InjectionToken<ForToggleGroupContext>(
  'FOR_TOGGLE_GROUP_CONTEXT',
);

export function injectToggleGroupContext(piece: string): ForToggleGroupContext {
  const context = inject(FOR_TOGGLE_GROUP_CONTEXT, { optional: true });
  if (!context) {
    throw orphanContextError({
      code: 'FORCDK-KIT-TOGGLE-GROUP-001',
      piece,
      root: '[forToggleGroup]',
      token: 'FOR_TOGGLE_GROUP_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-toggle-group',
    token: 'FOR_TOGGLE_GROUP_CONTEXT',
    root: '[forToggleGroup]',
    piece,
    probe: () => context.items.keyedAt,
  });
  return context;
}
