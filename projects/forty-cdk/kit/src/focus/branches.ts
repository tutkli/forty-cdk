import { resolveTreeExpandCollapse } from 'forty-cdk/core';

import type { Move } from './focus';

/**
 * The hierarchy {@link branches} moves through.
 *
 * @experimental It can change in any version.
 */
export interface BranchesOptions {
  /** Axis the list runs along. The arrows of the other one move between levels. */
  readonly axis?: () => 'horizontal' | 'vertical';
  /** Index of the item another one hangs from, or `-1`. */
  readonly parentOf: (index: number) => number;
  /** Whether the item shows what hangs from it, or `null` when nothing can. */
  readonly isOpen: (index: number) => boolean | null;
  /** Opens or closes the item at `index`. */
  readonly setOpen: (index: number, open: boolean) => void;
}

/**
 * Movement between the levels of a hierarchy listed in depth-first order. Forward opens a closed item
 * and enters an open one; back closes an open item, else goes to its parent. A disabled item is moved
 * from, but neither opened nor closed.
 *
 * @experimental It can change in any version.
 */
export function branches({ axis, parentOf, isOpen, setOpen }: BranchesOptions): Move {
  return (event, { at, entries, dir }) => {
    const intent = resolveTreeExpandCollapse(event, { orientation: axis?.() ?? 'vertical', dir });
    if (!intent) {
      return undefined;
    }
    if (at < 0) {
      return null;
    }
    const open = isOpen(at);
    const { disabled } = entries[at]!;
    if (intent === 'expand') {
      if (open === false && !disabled) {
        setOpen(at, true);
      }
      return open ? firstChild(at) : null;
    }
    if (open && !disabled) {
      setOpen(at, false);
      return null;
    }
    const parent = parentOf(at);
    return parent < 0 ? null : parent;

    function firstChild(index: number): number | null {
      for (let next = index + 1; next < entries.length && parentOf(next) >= index; next++) {
        if (parentOf(next) === index && !entries[next]!.disabled) {
          return next;
        }
      }
      return null;
    }
  };
}
