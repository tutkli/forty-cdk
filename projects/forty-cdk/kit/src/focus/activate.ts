import { isUnset } from 'forty-cdk/core';

import { standingFor } from '../host/around';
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
 * synthesized on elements that are not native buttons, except `Enter` on a link, which the browser
 * presses itself, so that `Ctrl`, `Shift` and `Meta` open it elsewhere. A disabled item is never run.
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
    const element = list.hostAt(list.keyedAt(event))?.element;
    return element && element.localName !== 'button' ? element : null;
  };
  const isDisabled = (element: HTMLElement): boolean =>
    list.entries()[list.indexAt(element)]?.disabled ?? true;

  self.on('click', (event) => {
    const entry = list.entries()[list.indexAt(event)];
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
    const atOnce = onKeyDown || list.indexAt(event) < 0;
    const held = atOnce && list.entries()[list.keyedAt(event)];
    if (held) {
      if (!held.disabled && !isUnset(held.value)) {
        run(held.value, event);
      }
      return true;
    }
    const element = pressable(event);
    const onLink = [...standingFor(event)].some((part) => part.matches('a[href]'));
    if (!element || (event.key === 'Enter' && onLink)) {
      return false;
    }
    const enabled = !isDisabled(element);
    if (event.key === ' ') {
      pressed = enabled ? element : null;
      return true;
    }
    if (enabled) {
      element.click();
    }
    return enabled;
  });
  self.on('keyup', (event) => {
    if (event.key !== ' ' || !pressed || pressable(event) !== pressed) {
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
