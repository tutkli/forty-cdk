import { Directive, DOCUMENT, effect, inject, untracked } from '@angular/core';

import {
  foldTypeaheadText,
  injectNativeFormReset,
  reflectDisabled,
  resolveActiveElement,
} from 'forty-cdk/core';

import {
  activate,
  controls,
  host,
  linear,
  member,
  moveOnKeys,
  ReplayedEvents,
  role,
  tabRing,
  virtualFocus,
} from 'forty-cdk/kit';
import { injectCombobox } from './combobox-context';

/**
 * The text field that filters the options and keeps focus while the user moves through them.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forComboboxInput]',
  exportAs: 'forComboboxInput',
  hostDirectives: [ReplayedEvents],
  host: {
    type: 'text',
    autocomplete: 'off',
    autocorrect: 'off',
    spellcheck: 'false',
    '[attr.readonly]': 'combobox.readonly() ? "" : null',
    '[attr.aria-autocomplete]': 'combobox.autocompleteMode()',
    '[attr.data-disabled]': 'combobox.effectiveDisabled() ? "" : null',
    '(compositionstart)': 'composing = true',
    '(compositionend)': 'onCompositionEnd()',
    '(input)': 'onInput($event)',
  },
})
export class ForComboboxInput {
  private readonly self = host();
  private readonly combobox = injectCombobox('ForComboboxInput');
  readonly #element = this.self.element as HTMLInputElement;
  protected composing = false;
  #completion: { readonly prefix: string; readonly label: string } | null = null;

  constructor() {
    const { combobox, self } = this;
    const { chips, hasActions, options, popup, ring } = combobox;
    self.takeId(untracked(combobox.inputId));
    role('combobox', {
      readonly: combobox.readonly,
      required: combobox.required,
      invalid: combobox.invalid,
      busy: combobox.pending,
    });
    reflectDisabled(combobox.effectiveDisabled);
    injectNativeFormReset(() => this.#element);
    controls(popup, { has: 'listbox', shows: combobox.list });
    const openOnFocus = (): void => {
      if (combobox.openOnFocus()) {
        combobox.openOverlay();
      }
    };
    self.on('focus', openOnFocus);
    self.on('blur', () => {
      if (!this.composing) {
        this.#accept();
      }
    });
    self.on('click', () => {
      this.#accept();
      openOnFocus();
    });
    self.on('keydown', ({ key }) => {
      if (popup.open() || (key !== 'ArrowDown' && key !== 'ArrowUp')) {
        return false;
      }
      const up = key === 'ArrowUp';
      const selected =
        combobox.openHighlight() === 'selected' && (!up || combobox.value().length > 0);
      combobox.openOverlay(selected ? 'selected' : up ? 'last' : 'first');
      return true;
    });
    virtualFocus(options, linear({ axis: () => 'vertical', loop: combobox.loop, pageKeys: true }), {
      when: popup.open,
      goTo: combobox.highlight.goTo,
    });
    activate(options, (value) => combobox.activate(value, options.at()), {
      keys: ['Enter'],
      when: popup.open,
    });
    self.on('keydown', ({ key }) => {
      const last = chips.entries().length - 1;
      const empty = this.#element.value === '' && combobox.multiple() && !combobox.readonly();
      if (key !== 'Backspace' || !empty || last < 0) {
        return false;
      }
      chips.goTo(last);
      return true;
    });
    member(ring);
    moveOnKeys(ring, tabRing(), { when: () => popup.open() && hasActions() });
    self.on('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter', 'Tab'].includes(event.key)) {
        this.#accept();
      }
      if (event.key === 'Tab' && !combobox.button()) {
        popup.hide('tab', event);
      }
    });
    const document = inject(DOCUMENT);
    let wasOpen = false;
    effect(() => {
      const query = combobox.query();
      const closing = wasOpen && !combobox.open();
      wasOpen = combobox.open();
      if (resolveActiveElement(document) !== this.#element || closing) {
        this.#show(query);
      }
    });
  }

  protected onCompositionEnd(): void {
    this.composing = false;
    this.#read(true);
  }

  protected onInput(event: Event): void {
    const { inputType, isComposing } = event as InputEvent;
    if (!this.composing) {
      this.#read(!isComposing && !(inputType ?? '').startsWith('delete'));
    }
  }

  #read(completes: boolean): void {
    const { combobox } = this;
    if (combobox.effectiveDisabled() || combobox.readonly()) {
      return;
    }
    const { value } = this.#element;
    const caret = this.#element.selectionStart ?? value.length;
    const inline = ['inline', 'both'].includes(combobox.autocompleteMode());
    this.#completion = null;
    combobox.type(value);
    if (!completes || !inline || caret !== value.length || value === '') {
      return;
    }
    const typed = foldTypeaheadText(value);
    const label = combobox.completionOf(typed);
    if (label !== null && foldTypeaheadText(label) !== typed) {
      this.#show(label);
      this.#element.setSelectionRange(value.length, label.length);
      this.#completion = { prefix: value, label };
    }
  }

  #accept(): void {
    const { combobox } = this;
    const completion = this.#completion;
    this.#completion = null;
    if (
      completion?.label === this.#element.value &&
      completion.prefix === combobox.query() &&
      !combobox.effectiveDisabled() &&
      !combobox.readonly()
    ) {
      combobox.setQuery(completion.label);
    }
  }

  #show(text: string): void {
    if (this.#element.value !== text) {
      this.#element.value = text;
    }
  }
}
