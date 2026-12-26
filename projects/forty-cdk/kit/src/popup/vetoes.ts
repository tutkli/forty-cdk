import type { OutputEmitterRef } from '@angular/core';

import { createVetoableNativeEvent, type VetoableNativeEvent } from 'forty-cdk/core';

import type { Cause } from './cause';

/**
 * An output that lets the application prevent what is about to happen.
 *
 * @experimental It can change in any version.
 */
export type VetoChannel<E extends Event> = Pick<OutputEmitterRef<VetoableNativeEvent<E>>, 'emit'>;

/**
 * The cancelable outputs of a popup that `Escape` and what happens outside close.
 *
 * @experimental It can change in any version.
 */
export interface Vetoes {
  /** Whether it closes when nothing is prevented. */
  readonly dismissible: () => boolean;
  /** `Escape` was pressed. */
  readonly escapeKeyDown: VetoChannel<KeyboardEvent>;
  /** The pointer was pressed outside. */
  readonly pointerDownOutside: VetoChannel<PointerEvent>;
  /** Focus went outside. */
  readonly focusOutside: VetoChannel<FocusEvent>;
  /** Either of the two before, after its own output. */
  readonly interactOutside: VetoChannel<PointerEvent | FocusEvent>;
}

/**
 * Emits the output that belongs to `why`, and returns whether the popup may close.
 *
 * @experimental It can change in any version.
 */
export function mayClose(why: Cause | null, outputs: Vetoes): boolean {
  const { escapeKeyDown, pointerDownOutside, focusOutside, interactOutside } = outputs;
  const ask = <E extends Event>(...channels: VetoChannel<E>[]): boolean => {
    const veto = createVetoableNativeEvent(why!.event as E);
    channels.forEach((channel) => channel.emit(veto));
    return !veto.defaultPrevented && outputs.dismissible();
  };
  switch (why?.reason) {
    case 'escape':
      return ask(escapeKeyDown);
    case 'pointerDownOutside':
      return ask<PointerEvent>(pointerDownOutside, interactOutside);
    case 'focusOutside':
      return ask<FocusEvent>(focusOutside, interactOutside);
    default:
      return true;
  }
}
