import { inject, InjectionToken, type Signal } from '@angular/core';

import { assertRootContext, orphanContextError } from 'forty-cdk/core';

import type { Items } from 'forty-cdk/kit';

/**
 * What a `[forRadioGroup]` shares with the pieces inside it.
 *
 * @experimental It can change in any version.
 */
export interface ForRadioGroupContext {
  /** The checked value. */
  readonly value: Signal<string | null>;
  /** Whether the group, or a fieldset around it, is disabled. */
  readonly effectiveDisabled: Signal<boolean>;
  /** Whether the value can be read but not changed. */
  readonly readonly: Signal<boolean>;
  /** Axis the group runs along. */
  readonly orientation: Signal<'horizontal' | 'vertical'>;
  /** The radios of the group. A custom radio joins with `item(group.radios, …)`. */
  readonly radios: Items<string>;
}

/**
 * DI token for the group, provided by `[forRadioGroup]`.
 *
 * Provide it with `useExisting`, naming the root itself or a subclass of it.
 *
 * @experimental It can change in any version.
 */
export const FOR_RADIO_GROUP_CONTEXT = new InjectionToken<ForRadioGroupContext>(
  'FOR_RADIO_GROUP_CONTEXT',
);

export function injectRadioGroupContext(piece: string): ForRadioGroupContext {
  const context = inject(FOR_RADIO_GROUP_CONTEXT, { optional: true });
  if (!context) {
    throw orphanContextError({
      code: 'FORCDK-KIT-RADIO-GROUP-001',
      piece,
      root: '[forRadioGroup]',
      token: 'FOR_RADIO_GROUP_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-radio-group',
    token: 'FOR_RADIO_GROUP_CONTEXT',
    root: '[forRadioGroup]',
    piece,
    probe: () => context.radios.keyedAt,
  });
  return context;
}
