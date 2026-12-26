import { isUnset, moveIndex } from 'forty-cdk/core';

import { type Items, worker } from '../items/items';

/**
 * How {@link removeOnKeys} behaves.
 *
 * @experimental It can change in any version.
 */
export interface RemoveOptions {
  /** Whether the items can be removed now. */
  readonly when?: () => boolean;
  /** Takes the user on when there is no other item to go to, as to a field after the list. */
  readonly emptied?: () => void;
}

/**
 * Runs `run` with the item the user is on when they press `Backspace` or `Delete`. The user goes to
 * the item before it, or else to the one after it. A disabled item is never removed.
 *
 * @experimental It can change in any version.
 */
export function removeOnKeys<T>(
  list: Items<T>,
  run: (value: T, event: KeyboardEvent) => void,
  { when = () => true, emptied }: RemoveOptions = {},
): void {
  worker(list).on('keydown', (event) => {
    const at = list.keyedAt(event.target);
    const entries = list.entries();
    const entry = entries[at];
    const removes = event.key === 'Backspace' || event.key === 'Delete';
    if (!removes || !entry || entry.disabled || isUnset(entry.value) || !when()) {
      return false;
    }
    const beside = (step: 'prev' | 'next'): number | null =>
      moveIndex(at, entries.length, step, { isDisabled: (index) => entries[index]!.disabled });
    const next = beside('prev') ?? beside('next');
    if (next !== null) {
      list.goTo(next);
    }
    run(entry.value, event);
    if (next === null) {
      emptied?.();
    }
    return true;
  });
}
