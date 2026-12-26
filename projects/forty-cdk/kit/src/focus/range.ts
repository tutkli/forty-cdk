import type { WritableSignal } from '@angular/core';

import {
  appendMissing,
  isUnset,
  membership,
  moveIndex,
  resolveListNavigation,
  type Unset,
  unsetInput,
  type WritingDirection,
} from 'forty-cdk/core';

import { type Items, worker } from '../items/items';

/**
 * How several items are selected together.
 *
 * @experimental It can change in any version.
 */
export interface Selection<T> {
  /** Selects them too. */
  add(values: readonly T[]): void;
  /** Deselects them when all are selected, else selects them. */
  toggle(values: readonly T[]): void;
}

/**
 * The selection held in `value`, where `compareWith` says whether two values are the same.
 *
 * @experimental It can change in any version.
 */
export function selectionOf<T>(
  value: WritableSignal<readonly T[]>,
  compareWith: () => (a: T, b: T) => boolean,
): Selection<T> {
  const add = (values: readonly T[]): void =>
    value.set(appendMissing(value(), values, compareWith()));
  return {
    add,
    toggle: (values) => {
      if (values.every(membership(value(), compareWith()))) {
        const isTarget = membership(values, compareWith());
        value.set(value().filter((selected) => !isTarget(selected)));
      } else {
        add(values);
      }
    },
  };
}

/**
 * How {@link rangeSelection} selects.
 *
 * @experimental It can change in any version.
 */
export interface RangeSelectionOptions<T> {
  /** The selection it changes. */
  readonly selection: Selection<T>;
  /** Whether several items can be selected now. */
  readonly when: () => boolean;
  /** The arrows that extend the selection. */
  readonly axis: () => 'horizontal' | 'vertical';
  /** Reading direction. */
  readonly dir: () => WritingDirection;
  /** Takes the user to an item. Default: {@link Items.goTo}. */
  readonly goTo?: (index: number) => void;
}

/**
 * Selects several items from the keyboard: `Shift` with an arrow toggles the next one, `Shift+Space`
 * selects from the last item pressed, `Ctrl+A` selects all or none, and `Ctrl+Shift` with `Home` or
 * `End` selects up to that end. Apply it before the traits that move focus or press items.
 *
 * @experimental It can change in any version.
 */
export function rangeSelection<T>(list: Items<T>, options: RangeSelectionOptions<T>): void {
  const self = worker(list);
  const { selection, when, axis, dir, goTo = list.goTo } = options;
  let anchor: T | Unset = unsetInput<T>();

  const enabledIn = (from: number, to: number): T[] =>
    list
      .entries()
      .slice(Math.min(from, to), Math.max(from, to) + 1)
      .filter((entry) => !entry.disabled)
      .map((entry) => entry.value)
      .filter((candidate): candidate is T => !isUnset(candidate));

  const anchorAt = (index: number): void => {
    const entry = list.entries()[index];
    if (entry && !entry.disabled) {
      anchor = entry.value;
    }
  };

  self.on('click', (event) => anchorAt(list.indexAt(event.target)));
  self.on('keydown', (event) => {
    const at = list.keyedAt(event.target);
    if (at < 0 || !when() || list.disabled() || event.altKey) {
      return false;
    }
    const { key, shiftKey } = event;
    if (key === 'Enter' || (key === ' ' && !shiftKey)) {
      anchorAt(at);
      return false;
    }
    const entries = list.entries();
    const last = entries.length - 1;
    const isDisabled = (index: number): boolean => entries[index]!.disabled;
    if (event.ctrlKey || event.metaKey) {
      if (!shiftKey && key.toLowerCase() === 'a') {
        const all = enabledIn(0, last);
        if (all.length > 0) {
          selection.toggle(all);
        }
        return true;
      }
      if (shiftKey && (key === 'Home' || key === 'End')) {
        const edge = moveIndex(at, last + 1, key === 'Home' ? 'first' : 'last', { isDisabled });
        if (edge !== null) {
          goTo(edge);
          selection.add(enabledIn(at, edge));
        }
        return true;
      }
      return false;
    }
    if (shiftKey && key === ' ') {
      const start = list.indexOf(anchor);
      selection.add(enabledIn(start < 0 ? at : start, at));
      return true;
    }
    const action = shiftKey
      ? resolveListNavigation(event, { orientation: axis(), dir: dir() })
      : null;
    if (action !== 'next' && action !== 'prev') {
      return false;
    }
    if (isUnset(anchor)) {
      anchorAt(at);
    }
    const next = moveIndex(at, last + 1, action, { isDisabled });
    if (next !== null) {
      goTo(next);
      selection.toggle(enabledIn(next, next));
    }
    return true;
  });
}
