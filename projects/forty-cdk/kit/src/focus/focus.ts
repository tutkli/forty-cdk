import { afterEveryRender, DOCUMENT, inject, signal } from '@angular/core';

import {
  composedClosest,
  injectTextDirection,
  isHistoryChord,
  isUnset,
  moveIndex,
  resolveActiveElement,
  resolveEventTarget,
  resolveListNavigation,
  SURFACE_SELECTOR,
  type WritingDirection,
} from 'forty-cdk/core';

import { host } from '../host/host';
import { type Entry, holdFocus, type Items, keysOf, worker } from '../items/items';

/**
 * Where a key press starts from.
 *
 * @experimental It can change in any version.
 */
export interface Place {
  /** Index of the item the user is on, or `-1`. */
  readonly at: number;
  /** The items of the list. */
  readonly entries: readonly Entry<unknown>[];
  /** Reading direction. */
  readonly dir: WritingDirection;
}

/**
 * Turns a key into the index to go to: `undefined` when the key is not a movement, `null` when it is
 * one with nowhere to go.
 *
 * @experimental It can change in any version.
 */
export type Move = (event: KeyboardEvent, place: Place) => number | null | undefined;

/**
 * How {@link linear} moves.
 *
 * @experimental It can change in any version.
 */
export interface LinearOptions {
  /** The arrows that move. Default `'both'`. */
  readonly axis?: () => 'horizontal' | 'vertical' | 'both';
  /** Whether moving past an end goes on from the other. */
  readonly loop?: () => boolean;
  /** Whether `PageUp` and `PageDown` go to the ends. */
  readonly pageKeys?: boolean;
  /** Whether `Home` and `End` go to the ends. Default `true`. */
  readonly ends?: boolean;
  /** Whether disabled items can be reached. */
  readonly reachDisabled?: boolean;
  /** Takes the user on from the last item, as to a field after the list. Not with `loop`. */
  readonly past?: () => void;
}

/**
 * One-dimensional movement with the arrows, `Home` and `End`.
 *
 * @experimental It can change in any version.
 */
export function linear(options: LinearOptions = {}): Move {
  const { axis, loop, pageKeys, ends = true, reachDisabled = false, past } = options;
  return (event, { at, entries, dir }) => {
    const action = resolveListNavigation(event, { orientation: axis?.() ?? 'both', dir, pageKeys });
    if (!action || (!ends && (action === 'first' || action === 'last'))) {
      return undefined;
    }
    const nowhere = at < 0 && (action === 'next' || action === 'prev');
    const target = nowhere ? (action === 'next' ? 'first' : 'last') : action;
    const next = moveIndex(Math.max(at, 0), entries.length, target, {
      loop: loop?.() ?? false,
      isDisabled: reachDisabled ? undefined : (index) => entries[index]!.disabled,
    });
    if (next === null && action === 'next') {
      past?.();
    }
    return next;
  };
}

/**
 * Movement with `Tab` and `Shift+Tab`, on from each end to the other, for elements that keep the user
 * among them. Disabled ones are skipped.
 *
 * @experimental It can change in any version.
 */
export function tabRing(): Move {
  return (event, { at, entries }) => {
    if (event.key !== 'Tab' || event.ctrlKey || isHistoryChord(event)) {
      return undefined;
    }
    return moveIndex(at, entries.length, event.shiftKey ? 'prev' : 'next', {
      loop: true,
      isDisabled: (index) => entries[index]!.disabled,
    });
  };
}

/**
 * Movement by the first of `moves` that knows the key.
 *
 * @experimental It can change in any version.
 */
export function either(...moves: readonly Move[]): Move {
  return (event, place) => {
    for (const move of moves) {
      const next = move(event, place);
      if (next !== undefined) {
        return next;
      }
    }
    return undefined;
  };
}

/**
 * How the keyboard moves through a list.
 *
 * @experimental It can change in any version.
 */
export interface RovingFocusOptions<T> {
  /** Reading direction. Default: the one inherited from the document. */
  readonly dir?: () => WritingDirection;
  /** Called with the enabled item the keyboard moved to, for a selection that follows focus. */
  readonly onMove?: (value: T) => void;
  /** Takes the user to an item. Default: {@link Items.goTo}. */
  readonly goTo?: (index: number) => void;
  /** Whether the keyboard moves through the list now. */
  readonly when?: () => boolean;
}

/**
 * Moves DOM focus through the list from the keyboard and keeps a single tab stop in it.
 *
 * @experimental It can change in any version.
 */
export function rovingFocus<T>(
  list: Items<T>,
  move: Move = linear(),
  options: RovingFocusOptions<T> = {},
): void {
  const self = worker(list);
  const document = inject(DOCUMENT);
  let arrivals = 0;
  let holding: Element | null = null;
  self.on('focus', (event) => {
    holding = resolveEventTarget(event) as Element;
    const index = list.indexAt(event);
    if (index >= 0) {
      arrivals++;
      list.focused(index);
    } else if (event.target !== self.element) {
      list.focused(null);
    }
  });
  self.on('focusout', (event) => {
    const left = arrivals;
    const target = resolveEventTarget(event);
    queueMicrotask(() => {
      if (!target?.isConnected) {
        return;
      }
      holding = holding === target ? null : holding;
      if (left === arrivals) {
        list.focused(null);
      }
    });
  });
  moveOnKeys(list, move, options);
  const enter = (): HTMLElement | undefined =>
    options.when?.() === false ? undefined : list.entryHost()?.element;
  afterEveryRender(() => {
    const departed = holding;
    if (!departed || departed.isConnected) {
      return;
    }
    holding = null;
    const left = arrivals;
    const next = composedClosest(departed, SURFACE_SELECTOR) ? undefined : enter();
    queueMicrotask(() => {
      const focused = resolveActiveElement(document);
      const lost = !focused || focused === document.body || focused === document.documentElement;
      if (lost && next?.isConnected && enter() === next) {
        next.focus();
      }
      if (left === arrivals) {
        list.focused(null);
      }
    });
  });
}

/**
 * Keeps DOM focus on the element while the keyboard moves through the list, whose items need not be
 * mounted.
 *
 * @experimental It can change in any version.
 */
export function virtualFocus<T>(
  list: Items<T>,
  move: Move = linear(),
  options: RovingFocusOptions<T> = {},
): void {
  const { when = () => true } = options;
  holdFocus(list, when);
  host().state('aria-activedescendant', () =>
    when() ? (list.hostAt(list.at())?.id ?? null) : null,
  );
  moveOnKeys(list, move, options);
}

/**
 * Moves through the list from the keyboard and nothing else. Apply it to each element of a list that
 * no single element contains.
 *
 * @experimental It can change in any version.
 */
export function moveOnKeys<T>(
  list: Items<T>,
  move: Move,
  {
    dir = injectTextDirection(signal(null)),
    onMove,
    goTo = list.goTo,
    when,
  }: RovingFocusOptions<T> = {},
): void {
  const isForList = keysOf(() => list);
  worker(list).on('keydown', (event) => {
    if (when?.() === false || !isForList(event) || list.disabled()) {
      return false;
    }
    const at = list.keyedAt(event);
    const entries = list.entries();
    const next = move(event, { at, entries, dir: dir() });
    if (next === undefined) {
      return false;
    }
    if (next !== null) {
      goTo(next);
      const { value, disabled } = entries[next]!;
      if (!disabled && !isUnset(value)) {
        onMove?.(value);
      }
    }
    return true;
  });
}
