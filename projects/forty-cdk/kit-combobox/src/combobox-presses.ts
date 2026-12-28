import { effect, untracked } from '@angular/core';

import { pressFocusesDescendant, preventPointerFocus, type Unset } from 'forty-cdk/core';

import { activate, host, type Host, pointerFocus } from 'forty-cdk/kit';
import type { ForCombobox } from './combobox';

/**
 * Lets the pointer highlight and select the options of `combobox` while the element is the one with
 * the options, without taking focus from the input.
 */
export function pressesOptions<T>(combobox: ForCombobox<T>): void {
  const self = host();
  const { highlight, options } = combobox;
  const when = (): boolean => combobox.listbox() === self;
  activate(options, (value, event) => combobox.activate(value, options.indexAt(event)), {
    when: () => when() && !combobox.readonly(),
  });
  pointerFocus(options, highlight, when);
  preventPointerFocus(
    (event) => !pressFocusesDescendant(event, self.element) || options.indexAt(event) >= 0,
  );
  let revealed: { readonly value: T | Unset; readonly query: string } | null = null;
  const revealOnce = ({ element }: Host): void => {
    const at = options.at();
    const query = combobox.query();
    const isSame = revealed?.query === query && options.indexOf(revealed.value) === at;
    revealed = { value: options.entries()[at]!.value, query };
    if (!isSame && !element.matches(':hover')) {
      highlight.reveal(at);
    }
  };
  effect(() => {
    const active = when() && highlight.host();
    if (active) {
      untracked(() => revealOnce(active));
    }
  });
}
