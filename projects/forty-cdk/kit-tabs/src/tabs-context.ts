import { inject, InjectionToken, type Signal } from '@angular/core';

import { assertRootContext, orphanContextError, type WritingDirection } from 'forty-cdk/core';
import type { TabsActivationMode } from 'forty-cdk/defaults';

import type { Items } from 'forty-cdk/kit';

export type { TabsActivationMode };

/**
 * What a `[forTabs]` shares with the pieces inside it.
 *
 * @experimental It can change in any version.
 */
export interface ForTabsContext {
  /** Value of the selected tab. */
  readonly value: Signal<string | null>;
  /** Whether no tab can be used. */
  readonly disabled: Signal<boolean>;
  /** Axis the tabs run along. */
  readonly orientation: Signal<'horizontal' | 'vertical'>;
  /** Reading direction. */
  readonly dir: Signal<WritingDirection>;
  /** Whether a tab is selected as it takes focus or when it is pressed. */
  readonly activationMode: Signal<TabsActivationMode>;
  /** Whether the arrows go on from the other end. */
  readonly loop: Signal<boolean>;
  /** The triggers. */
  readonly triggers: Items<string>;
  /** The panels, each paired with the trigger of the same value. */
  readonly panels: Items<string>;
  /** Selects a tab, unless the whole widget is disabled. */
  select(value: string): void;
}

/**
 * DI token for the tabs widget, provided by `[forTabs]`.
 *
 * Provide it with `useExisting`, naming the root itself or a subclass of it.
 *
 * @experimental It can change in any version.
 */
export const FOR_TABS_CONTEXT = new InjectionToken<ForTabsContext>('FOR_TABS_CONTEXT');

export function injectTabsContext(piece: string): ForTabsContext {
  const context = inject(FOR_TABS_CONTEXT, { optional: true });
  if (!context) {
    throw orphanContextError({
      code: 'FORCDK-KIT-TABS-001',
      piece,
      root: '[forTabs]',
      token: 'FOR_TABS_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-tabs',
    token: 'FOR_TABS_CONTEXT',
    root: '[forTabs]',
    piece,
    probe: () => context.triggers.keyedAt,
  });
  return context;
}
