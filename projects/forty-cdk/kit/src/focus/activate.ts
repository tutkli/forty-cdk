import { isUnset } from 'forty-cdk/core';

import { pressesWithSpace } from '../host/order';
import { type Items, worker } from '../items/items';

/**
 * What {@link activate} takes as a press.
 *
 * @experimental It can change in any version.
 */
export interface ActivateOptions {
  /** Keys that press the item the user is on. Default: `Enter` and `Space`. */
  readonly keys?: readonly string[];
  /** Whether this event presses anything. */
  readonly when?: (event: Event) => boolean;
  /** Whether a key presses as it goes down, for items that do not behave as buttons. */
  readonly onKeyDown?: boolean;
}

/**
 * Runs `run` with the item the user presses, by pointer or keyboard. `Space` and `Enter` are
 * synthesized on elements that are not native buttons; a disabled item is never run.
 *
 * @experimental It can change in any version.
 */
export function activate<T>(
  list: Items<T>,
  run: (value: T, event: MouseEvent | KeyboardEvent) => void,
  { keys = ['Enter', ' '], when = () => true, onKeyDown = false }: ActivateOptions = {},
): void {
  const self = worker(list);
  if ((typeof ngDevMode === 'undefined' || ngDevMode) && keys.includes(' ')) {
    pressesWithSpace(self);
  }
  let pressed: HTMLElement | null = null;
  const pressable = (event: KeyboardEvent): HTMLElement | null => {
    const element = list.hostAt(list.indexAt(event.target))?.element;
    return element && element === event.target && element.localName !== 'button' ? element : null;
  };
  const isDisabled = (element: HTMLElement): boolean =>
    list.entries()[list.indexAt(element)]?.disabled ?? true;

  self.on('click', (event) => {
    const entry = list.entries()[list.indexAt(event.target)];
    if (!entry || entry.disabled || isUnset(entry.value) || !when(event)) {
      return false;
    }
    run(entry.value, event);
    return true;
  });
  self.on('keydown', (event) => {
    if (!keys.includes(event.key) || !when(event)) {
      return false;
    }
    const atOnce = onKeyDown || list.indexAt(event.target) < 0;
    const held = atOnce && list.entries()[list.keyedAt(event.target)];
    if (held) {
      if (!held.disabled && !isUnset(held.value)) {
        run(held.value, event);
      }
      return true;
    }
    const element = pressable(event);
    if (!element) {
      return false;
    }
    if (event.key === ' ') {
      pressed = isDisabled(element) ? null : element;
      return true;
    }
    if (isDisabled(element)) {
      return false;
    }
    element.click();
    return true;
  });
  self.on('keyup', (event) => {
    if (event.key !== ' ' || !pressed || pressed !== event.target) {
      return false;
    }
    const element = pressed;
    pressed = null;
    element.click();
    return true;
  });
  self.on('blur', () => {
    pressed = null;
  });
}
