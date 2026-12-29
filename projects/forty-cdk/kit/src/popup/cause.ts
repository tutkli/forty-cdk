import { computed, untracked, type WritableSignal } from '@angular/core';

/**
 * The reasons the kit closes a popup for:
 *
 * - `'press'`: its trigger was pressed.
 * - `'escape'`: `Escape` was pressed.
 * - `'tab'`: `Tab` left it.
 * - `'pointerDownOutside'`: a press started outside.
 * - `'focusOutside'`: focus went outside.
 * - `'hover'`: the pointer left it, when hovering opens it.
 *
 * @experimental It can change in any version.
 */
export type PopupReason =
  'press' | 'escape' | 'tab' | 'pointerDownOutside' | 'focusOutside' | 'hover';

/**
 * Why a popup closes: one of the reasons of the kit, or any other string of yours.
 *
 * @experimental It can change in any version.
 */
export type Reason = PopupReason | (string & {});

/**
 * Why a state is changing, and the event behind it.
 *
 * @experimental It can change in any version.
 */
export interface Cause {
  /** Why. */
  readonly reason: Reason;
  /** What the user did, when it was the user. */
  readonly event?: Event;
}

let current: Cause | null = null;

/**
 * The cause of the change in progress, or `null` when the application made it. Synchronous only.
 *
 * @experimental It can change in any version.
 */
export const cause = (): Cause | null => current;

/** Runs `change` with a cause that {@link cause} reports meanwhile. */
export function because(reason: Reason, event: Event | undefined, change: () => void): void {
  const outer = current;
  current = { reason, event };
  try {
    change();
  } finally {
    current = outer;
  }
}

/**
 * A view of `source` that writes only the values `allow` accepts, and then calls `written`.
 *
 * @experimental It can change in any version.
 */
export function gate<T>(
  source: WritableSignal<T>,
  allow: (next: T) => boolean,
  written?: (next: T) => void,
): WritableSignal<T> {
  return writable(
    () => source(),
    (next) => {
      if (untracked(() => allow(next))) {
        source.set(next);
        written?.(next);
      }
    },
  );
}

/**
 * The signal that `source` returns, looked up each time it is used: a subclass can declare it again.
 *
 * Internal kit tier — exported from `forty-cdk/kit` for the library's own entry points, with no
 * semver guarantee.
 *
 * @experimental It can change in any version.
 */
export function late<T>(source: () => WritableSignal<T>): WritableSignal<T> {
  return writable(
    () => source()(),
    (next) => source().set(next),
  );
}

/**
 * A writable signal over a value kept elsewhere: `read` finds it and `write` changes it.
 *
 * Internal kit tier — exported from `forty-cdk/kit` for the library's own entry points, with no
 * semver guarantee.
 *
 * @experimental It can change in any version.
 */
export function writable<T>(read: () => T, write: (next: T) => void): WritableSignal<T> {
  const view = computed(read);
  return Object.assign(view, {
    set: write,
    update: (change: (value: T) => T) => write(change(untracked(view))),
    asReadonly: () => view,
  }) as unknown as WritableSignal<T>;
}
