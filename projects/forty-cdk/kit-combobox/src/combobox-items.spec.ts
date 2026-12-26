import { Component, computed, signal } from '@angular/core';

import { pressKey } from 'forty-cdk/testing';

import { afterEachOverlayCleanup, flush, renderHost, stubPopover } from '../../src/test-utils';
import { ForCombobox } from './combobox';
import { ForComboboxContent } from './combobox-content';
import { ForComboboxInput } from './combobox-input';
import { ForComboboxOption } from './combobox-option';

stubPopover();

const WORDS = Array.from({ length: 500 }, (_, i) => `word ${i}`);

@Component({
  imports: [ForCombobox, ForComboboxInput, ForComboboxContent, ForComboboxOption],
  template: `
    <div
      forCombobox
      autocompleteMode="both"
      [items]="items()"
      [isItemDisabled]="isDisabled"
      [(query)]="query"
      [(value)]="value"
      [(open)]="open"
      (scrollToIndex)="start.set($event)"
    >
      <input forComboboxInput />
      @if (open()) {
        <div forComboboxContent>
          @for (word of shown(); track $index) {
            <div forComboboxOption [value]="word">{{ word }}</div>
          }
        </div>
      }
    </div>
  `,
})
class Host {
  readonly query = signal('');
  readonly value = signal<readonly string[]>([]);
  readonly open = signal(true);
  readonly start = signal(0);
  readonly items = computed(() => WORDS.filter((word) => word.startsWith(this.query())));
  readonly shown = computed(() => this.items().slice(this.start(), this.start() + 5));
  readonly isDisabled = (word: string): boolean => word === 'word 499';
}

describe('ForCombobox with [items]', () => {
  afterEachOverlayCleanup();

  async function setup() {
    const rendered = renderHost(Host);
    await flush(rendered.fixture);
    const input = document.querySelector('input')!;
    const type = async (text: string): Promise<void> => {
      input.value = text;
      input.setSelectionRange(text.length, text.length);
      input.dispatchEvent(new InputEvent('input', { inputType: 'insertText', bubbles: true }));
      await flush(rendered.fixture);
    };
    return { ...rendered, host: rendered.instance, input, type };
  }

  it('asks for an option that is not mounted, and points at it once it is', async () => {
    const { fixture, host, input } = await setup();

    pressKey(input, 'End');
    await flush(fixture);

    expect(host.start()).toBe(498);
    const active = document.getElementById(input.getAttribute('aria-activedescendant')!);
    expect(active?.textContent).toBe('word 498');
    expect(active?.getAttribute('aria-posinset')).toBe('499');
    expect(active?.getAttribute('aria-setsize')).toBe('500');
  });

  it('keeps the option the user is on when its element leaves the window', async () => {
    const { fixture, host, input } = await setup();
    pressKey(input, 'ArrowDown');
    await flush(fixture);

    host.start.set(200);
    await flush(fixture);
    expect(input.hasAttribute('aria-activedescendant')).toBe(false);
    pressKey(input, 'Enter');
    await flush(fixture);

    expect(host.value()).toEqual(['word 1']);
  });

  it('starts again on the first match when the query changes', async () => {
    const { fixture, host, input, type } = await setup();
    pressKey(input, 'End');
    await flush(fixture);

    await type('word 3');
    host.start.set(0);
    await flush(fixture);
    pressKey(input, 'ArrowDown');
    pressKey(input, 'Enter');
    await flush(fixture);

    expect(host.value()).toEqual(['word 30']);
  });
});
