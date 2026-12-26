import { effect, untracked } from '@angular/core';

import { pressFocusesDescendant, preventPointerFocus } from 'forty-cdk/core';

import { activate, host, pointerFocus } from 'forty-cdk/kit';
import type { ForCombobox } from './combobox';

/**
 * Lets the pointer highlight and select the options of `combobox` while the element is the one with
 * the options, without taking focus from the input.
 */
export function pressesOptions<T>(combobox: ForCombobox<T>): void {
  const self = host();
  const { highlight, options } = combobox;
  const when = (): boolean => combobox.listbox() === self;
  activate(options, (value) => combobox.activate(value), {
    when: () => when() && !combobox.readonly(),
  });
  pointerFocus(options, highlight, when);
  preventPointerFocus(
    (event) => !pressFocusesDescendant(event, self.element) || options.indexAt(event.target) >= 0,
  );
  effect(() => {
    const active = when() && highlight.host();
    if (active && !active.element.matches(':hover')) {
      untracked(() => highlight.reveal(options.at()));
    }
  });
}
