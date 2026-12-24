import type { CollectionHandle } from '../collection/collection';
import {
  type ListNavigationAction,
  type ListNavigationOptions,
  moveIndex,
  resolveListNavigation,
} from '../keyboard-navigation/keyboard-navigation';
import type { RovingTabindex } from './roving-tabindex';
import { cancelDefault } from '../event-replay/event-replay';

/** Options for {@link rovingListTarget}. */
export interface RovingListTargetOptions {
  /** Wrap around at the ends. Default `false`. */
  loop?: boolean;
}

/**
 * Resolves the handle a 1D list-navigation action lands on **without skipping
 * disabled items** — the disabled-inclusive twin of `nextEnabledHandle`. Used
 * by roving primitives that keep disabled items keyboard-reachable per the
 * WAI-ARIA APG (a disabled control stays focusable so assistive tech announces
 * it; activation is guarded separately by the caller).
 *
 * `current` may be the currently focused host element or an explicit index.
 * When a host is passed it is located via its `host` property; a host not
 * present in `items` is treated as index `0`. When an index is passed it is
 * used verbatim (no clamp).
 *
 * Returns the resolved handle, or `null` when the list is empty or no target
 * exists in the requested direction (e.g. `loop=false` past the end).
 */
export function rovingListTarget<H extends CollectionHandle>(
  items: readonly H[],
  current: HTMLElement | number,
  action: ListNavigationAction,
  options: RovingListTargetOptions = {},
): H | null {
  if (items.length === 0) {
    return null;
  }
  let currentIndex: number;
  if (typeof current === 'number') {
    currentIndex = current;
  } else {
    const found = items.findIndex((item) => item.host === current);
    currentIndex = found < 0 ? 0 : found;
  }
  const next = moveIndex(currentIndex, items.length, action, { loop: options.loop ?? false });
  return next === null ? null : (items[next] ?? null);
}

/** Options for {@link selectionTabStop}. */
export interface SelectionTabStopOptions {
  /**
   * Whether this item is disabled. A disabled item never owns the Tab stop,
   * so it always resolves to `-1` (while staying arrow-reachable via
   * {@link rovingListTarget}).
   */
  disabled: boolean;
  /** Whether this item is the selected / current one. */
  selected: boolean;
  /** Whether some enabled item in the group is selected / current. */
  hasSelected: boolean;
  /** Whether this item is the first enabled entry-point fallback. */
  isFirstEnabled: boolean;
  /**
   * Whether every item of the group yields the Tab stop because a disabled item
   * holds DOM focus, so `Tab` leaves the group from it. Default `false`.
   */
  yields?: boolean;
}

/** Options for {@link rovingTabStop}. */
export interface RovingTabStopOptions extends SelectionTabStopOptions {
  /** The group's roving tracker. */
  roving: RovingTabindex;
  /** This item's host element (queried against the roving tracker). */
  host: HTMLElement;
}

/**
 * Computes the **selection-driven** half of the tab-stop ladder — the rungs a
 * group owns when its single Tab entry point is defined by its selection rather
 * than by which item the user last focused. Returns `0` (Tab entry point) or
 * `-1` (arrow-reachable only):
 *
 * - disabled, or the group yields to a focused disabled item → `-1`.
 * - selected / current → `0`.
 * - another item owns the current selection → `-1`.
 * - otherwise the first enabled item → `0`, else `-1`.
 *
 * The third rung is what keeps a selection pointing at a disabled or absent item from taking the
 * whole group out of the tab order.
 *
 * `[forRadio]` is the one caller that uses this alone. Selection follows focus
 * in the WAI-ARIA Radio Group pattern, so a radio group has no user-driven
 * roving pointer to consult — see {@link rovingTabStop} for the groups that do.
 */
export function selectionTabStop(options: SelectionTabStopOptions): 0 | -1 {
  const { disabled, selected, hasSelected, isFirstEnabled, yields } = options;
  if (disabled || yields === true) {
    return -1;
  }
  if (selected) {
    return 0;
  }
  if (hasSelected) {
    return -1;
  }
  return isFirstEnabled ? 0 : -1;
}

/**
 * Computes the roving-tabindex ladder shared by every roving list primitive:
 * {@link selectionTabStop}'s rungs with the user-driven roving pointer taking
 * precedence over them once any item has been focused.
 *
 * - disabled → `-1` (never the Tab entry point, but still arrow-reachable).
 * - the roving tracker owns the tab stop → `roving.tabindexFor(host)`.
 * - otherwise the selection rungs of {@link selectionTabStop}.
 */
export function rovingTabStop(options: RovingTabStopOptions): 0 | -1 {
  const { roving, host, ...selection } = options;
  if (selection.disabled) {
    return -1;
  }
  if (roving.hasActive()) {
    return roving.tabindexFor(host);
  }
  return selectionTabStop(selection);
}

/** Options for {@link navigateFromRovingItem}. */
export interface RovingItemNavigationOptions extends ListNavigationOptions {
  /**
   * Whether the whole group is disabled, which leaves every navigation key
   * unconsumed. The item's own disabled state is deliberately not an option.
   */
  groupDisabled: boolean;
  /** Moves focus from the item for the resolved action. */
  navigate: (action: ListNavigationAction) => void;
}

/**
 * Handles the list-navigation keys (arrows, `Home` / `End`, and `PageUp` /
 * `PageDown` when `pageKeys` is set) on a roving item: consumes the key and
 * hands the action to `navigate`. Returns whether the key was handled.
 *
 * Gated on the group only. A disabled item keeps focus, so an item that becomes
 * disabled while it holds focus must still let the keyboard user leave it;
 * every caller guards its own activation keys separately.
 */
export function navigateFromRovingItem(
  event: KeyboardEvent,
  options: RovingItemNavigationOptions,
): boolean {
  if (options.groupDisabled) {
    return false;
  }
  const action = resolveListNavigation(event, options);
  if (action === null) {
    return false;
  }
  cancelDefault(event);
  options.navigate(action);
  return true;
}

/** Options for {@link handleDisabledRovingItemKey}. */
export interface DisabledRovingItemKeyOptions extends RovingItemNavigationOptions {
  /**
   * Moves focus for a key no navigation action claimed, by typeahead or by an
   * item-specific move. Returns whether the key was handled.
   */
  typeahead: (event: KeyboardEvent) => boolean;
}

/**
 * Handles a key on an item that is disabled while it holds focus: the
 * list-navigation keys of {@link navigateFromRovingItem}, then `typeahead`.
 * Activation and commit keys are left unconsumed, so the caller handles
 * nothing else from a disabled item. Gated on the group only. Returns whether
 * the key was handled.
 */
export function handleDisabledRovingItemKey(
  event: KeyboardEvent,
  options: DisabledRovingItemKeyOptions,
): boolean {
  if (navigateFromRovingItem(event, options)) {
    return true;
  }
  if (options.groupDisabled) {
    return false;
  }
  return options.typeahead(event);
}
