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

interface Row {
  readonly id: number;
}

const rowsUpTo = (length: number): readonly Row[] => Array.from({ length }, (_, id) => ({ id }));

@Component({
  imports: [ForCombobox, ForComboboxInput, ForComboboxContent, ForComboboxOption],
  template: `
    <div
      forCombobox
      [items]="rows()"
      [compareWith]="same"
      [itemToStringLabel]="labelOf"
      [autoHighlight]="auto()"
      [(value)]="value"
      [(open)]="open"
    >
      <input forComboboxInput />
      @if (open()) {
        <div forComboboxContent>
          @for (row of rows(); track row.id) {
            <div forComboboxOption [value]="row">{{ labelOf(row) }}</div>
          }
        </div>
      }
    </div>
  `,
})
class ReloadHost {
  readonly rows = signal(rowsUpTo(5));
  readonly auto = signal(true);
  readonly value = signal<readonly Row[]>([]);
  readonly open = signal(true);
  readonly same = (a: Row, b: Row): boolean => a.id === b.id;
  readonly labelOf = (row: Row): string => `Row ${row.id}`;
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

  it('stays on the same option when the data is loaded again as new objects', async () => {
    const { fixture, instance, query } = renderHost(ReloadHost);
    const input = query<HTMLInputElement>('input')!;
    await flush(fixture);
    pressKey(input, 'ArrowDown');
    pressKey(input, 'ArrowDown');
    await flush(fixture);
    const active = (): string | undefined =>
      document.getElementById(input.getAttribute('aria-activedescendant')!)?.textContent;
    expect(active()).toBe('Row 2');

    instance.rows.set(rowsUpTo(6));
    await flush(fixture);
    expect(active()).toBe('Row 2');
    pressKey(input, 'ArrowDown');
    pressKey(input, 'Enter');
    await flush(fixture);
    expect(instance.value()).toEqual([{ id: 3 }]);
  });

  it('is on no option once the highlighted one is gone, unless one is highlighted by itself', async () => {
    const { fixture, instance, query } = renderHost(ReloadHost);
    const input = query<HTMLInputElement>('input')!;
    instance.auto.set(false);
    await flush(fixture);
    pressKey(input, 'End');
    await flush(fixture);
    expect(input.hasAttribute('aria-activedescendant')).toBe(true);

    instance.rows.set(rowsUpTo(3));
    await flush(fixture);
    expect(input.hasAttribute('aria-activedescendant')).toBe(false);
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
