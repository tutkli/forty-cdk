import { computed, type Signal, signal } from '@angular/core';

import { createPointerSuppression, injectPointerMove } from 'forty-cdk/core';

import { host, type Host } from '../host/host';
import type { Items } from '../items/items';

/**
 * The item of a list the user is on, by pointer or else by focus.
 *
 * @experimental It can change in any version.
 */
export interface Highlight {
  /** The element of that item. */
  readonly host: Signal<Host | undefined>;
  /** Records that the pointer is over the item at `index`, or over none. */
  point(index: number | null): void;
  /** Ignores the pointer for some 200 ms, so that what moves under it does not take the highlight. */
  hold(): void;
  /** Whether the pointer is being ignored. */
  held(): boolean;
  /** Scrolls the item at `index` into view, holding the pointer. */
  reveal(index: number): void;
  /** Takes the user to the item at `index`, holding the pointer. */
  goTo(index: number): void;
}

/**
 * Creates the highlight of `list`.
 *
 * @experimental It can change in any version.
 */
export function highlight<T>(list: Items<T>): Highlight {
  const pointed = signal<Host | null>(null);
  const suppression = createPointerSuppression();
  const hold = (): void => {
    suppression.suppress();
    pointed.set(null);
  };
  return {
    host: computed(() => {
      const part = pointed();
      const entry = part && list.entries()[list.indexAt(part.element)];
      return entry && !entry.disabled ? part : list.hostAt(list.at());
    }),
    point: (index) => {
      if (index === null) {
        pointed.set(null);
      } else if (!suppression.isSuppressed()) {
        pointed.set(list.hostAt(index) ?? null);
      }
    },
    hold,
    held: () => suppression.isSuppressed(),
    reveal: (index) => {
      hold();
      list.reveal(index);
    },
    goTo: (index) => {
      hold();
      list.goTo(index);
    },
  };
}

/**
 * Moves `highlighted` to the item under the pointer, and back when an item takes focus. Focus does
 * not move: the keyboard still acts on the focused item.
 *
 * @experimental It can change in any version.
 */
export function pointerHighlight<T>(list: Items<T>, highlighted: Highlight): void {
  const self = host();
  injectPointerMove((event) => {
    const index = list.indexAt(event.target);
    if (index >= 0 && !list.entries()[index]!.disabled) {
      highlighted.point(index);
    }
  });
  self.on('pointerleave', () => highlighted.point(null));
  self.on('focus', () => highlighted.point(null));
}

/**
 * Makes the item under the pointer the one the keyboard acts on, for a list with `virtualFocus`.
 * `when` says whether it is now.
 *
 * @experimental It can change in any version.
 */
export function pointerFocus<T>(
  list: Items<T>,
  highlighted: Highlight,
  when: () => boolean = () => true,
): void {
  injectPointerMove((event) => {
    if (!when()) {
      return;
    }
    const index = list.indexAt(event.target);
    if (index >= 0 && !list.entries()[index]!.disabled && !highlighted.held()) {
      list.focused(index);
    }
  });
}
