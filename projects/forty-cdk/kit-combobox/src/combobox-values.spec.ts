import { Component, computed, signal } from '@angular/core';

import { pressKey } from 'forty-cdk/testing';

import { afterEachOverlayCleanup, renderHost, stubPopover } from '../../src/test-utils';
import { ForCombobox } from './combobox';
import { ForComboboxAction } from './combobox-action';
import { ForComboboxClear } from './combobox-clear';
import { ForComboboxContent } from './combobox-content';
import { ForComboboxInput } from './combobox-input';
import { ForComboboxList } from './combobox-list';
import { ForComboboxOption } from './combobox-option';

stubPopover();

const field = (): HTMLInputElement => document.querySelector('input')!;
const get = (selector: string): HTMLElement => document.querySelector<HTMLElement>(selector)!;
const active = (): HTMLElement | null =>
  document.getElementById(field().getAttribute('aria-activedescendant') ?? '');

@Component({
  imports: [ForCombobox, ForComboboxInput, ForComboboxClear, ForComboboxContent, ForComboboxOption],
  template: `
    <div
      forCombobox
      #combobox="forCombobox"
      openHighlight="selected"
      [multiple]="multiple()"
      [(open)]="open"
      [(value)]="value"
      [(query)]="query"
    >
      <input forComboboxInput />
      <button forComboboxClear>Clear</button>
      <button id="open" (click)="combobox.openOverlay()">Open</button>
      <button id="reset" (click)="combobox.reset()">Reset</button>
      @if (open()) {
        <div forComboboxContent>
          @for (item of items(); track $index) {
            <div
              forComboboxOption
              #option="forComboboxOption"
              [attr.data-at]="$index"
              [attr.data-own-id]="option.id()"
              [value]="item"
              [label]="item ?? 'None'"
            >
              {{ item ?? 'None' }}
            </div>
          }
        </div>
      }
    </div>
  `,
})
class ValuesHost {
  readonly multiple = signal(false);
  readonly open = signal(false);
  readonly query = signal('');
  readonly value = signal<readonly (string | null)[]>([]);
  readonly items = signal<readonly (string | null)[]>(['a', null, 'b']);
}

@Component({
  imports: [ForCombobox, ForComboboxInput, ForComboboxContent, ForComboboxOption],
  template: `
    <div
      forCombobox
      multiple
      [autoHighlight]="false"
      [autocompleteMode]="mode()"
      [(open)]="open"
      [(value)]="value"
    >
      <input forComboboxInput />
      @if (open()) {
        <div forComboboxContent>
          @for (item of left(); track item) {
            <div forComboboxOption [attr.data-id]="item" [value]="item">{{ item }}</div>
          }
        </div>
      }
    </div>
  `,
})
class CompletionHost {
  readonly mode = signal<'inline' | 'both'>('both');
  readonly open = signal(true);
  readonly value = signal<readonly string[]>([]);
  readonly left = computed(() =>
    ['apple', 'banana'].filter((item) => !this.value().includes(item)),
  );
}

interface Row {
  readonly id: string;
  readonly name: string;
}

@Component({
  imports: [ForCombobox, ForComboboxInput, ForComboboxContent, ForComboboxOption],
  template: `
    <div
      forCombobox
      #combobox="forCombobox"
      multiple
      [(open)]="open"
      [(value)]="value"
      [compareWith]="same"
      [itemToStringLabel]="fallback"
    >
      <input forComboboxInput />
      <output>{{ combobox.selected()[0]?.label }}</output>
      @if (open()) {
        <div forComboboxContent>
          @for (row of rows(); track row) {
            <div forComboboxOption [value]="row" [label]="row.name">{{ row.name }}</div>
          }
        </div>
      }
    </div>
  `,
})
class RenamedHost {
  readonly open = signal(true);
  readonly value = signal<readonly Row[]>([{ id: '1', name: 'Old' }]);
  readonly rows = signal<readonly Row[]>([{ id: '1', name: 'Old' }]);
  readonly same = (a: Row, b: Row): boolean => a.id === b.id;
  readonly fallback = (): string => 'fallback';
}

@Component({
  imports: [
    ForCombobox,
    ForComboboxAction,
    ForComboboxInput,
    ForComboboxContent,
    ForComboboxList,
    ForComboboxOption,
  ],
  template: `
    <div forCombobox [returnFocus]="returnFocus()" [(open)]="open">
      <input forComboboxInput />
      @if (open()) {
        <div forComboboxContent>
          <div forComboboxList><div forComboboxOption value="a">a</div></div>
          <button forComboboxAction id="action" (activate)="open.set(false)">Create</button>
        </div>
      }
    </div>
  `,
})
class ActionHost {
  readonly open = signal(true);
  readonly returnFocus = signal(false);
}

describe('ForCombobox and its values', () => {
  afterEachOverlayCleanup();

  describe('once cleared', () => {
    for (const selector of ['[forComboboxClear]', '#reset']) {
      for (const query of ['', 'b']) {
        it(`highlights nothing after a press on ${selector} with the query "${query}"`, async () => {
          const { flush, instance } = renderHost(ValuesHost);
          instance.value.set(['b']);
          instance.query.set(query);
          instance.open.set(true);
          await flush();
          field().focus();
          expect(active()).not.toBeNull();
          instance.value.set(selector === '#reset' ? [] : ['b']);

          get(selector).click();
          await flush();
          await flush();
          expect(active()).toBeNull();
          pressKey(field(), 'Enter');
          await flush();
          expect(instance.value()).toEqual([]);
          expect(instance.open()).toBe(true);

          pressKey(field(), 'ArrowDown');
          await flush();
          expect(active()?.textContent?.trim()).toBe('a');
        });
      }
    }

    it('highlights again what the user types for, and what it opens on', async () => {
      const { flush, instance } = renderHost(ValuesHost);
      instance.value.set(['b']);
      instance.open.set(true);
      await flush();
      get('[forComboboxClear]').click();
      await flush();

      instance.query.set('a');
      await flush();
      expect(active()?.textContent?.trim()).toBe('a');

      get('[forComboboxClear]').click();
      instance.open.set(false);
      await flush();
      get('#open').click();
      await flush();
      expect(active()?.textContent?.trim()).toBe('a');
    });
  });

  it('opens at the first option again after the user moved and the application closed it', async () => {
    const { flush, instance } = renderHost(ValuesHost);
    instance.open.set(true);
    await flush();
    field().focus();
    pressKey(field(), 'End');
    await flush();
    expect(active()?.textContent?.trim()).toBe('b');

    instance.open.set(false);
    await flush();
    get('#open').click();
    await flush();
    expect(active()?.textContent?.trim()).toBe('a');
  });

  it('opens at the selected option when its value is null', async () => {
    const { flush, instance } = renderHost(ValuesHost);
    instance.value.set([null]);
    await flush();
    get('#open').click();
    await flush();
    expect(active()?.textContent?.trim()).toBe('None');
  });

  it('opens at the first option, not at the null one, when nothing is selected', async () => {
    const { flush } = renderHost(ValuesHost);
    await flush();
    get('#open').click();
    await flush();
    expect(active()?.textContent?.trim()).toBe('a');
  });

  it('stays on the copy of a repeated value that was activated', async () => {
    const { flush, instance } = renderHost(ValuesHost);
    instance.items.set(['x', 'dup', 'y', 'dup', 'z']);
    instance.multiple.set(true);
    instance.open.set(true);
    await flush();
    field().focus();
    for (let press = 0; press < 3; press++) {
      pressKey(field(), 'ArrowDown');
      await flush();
    }
    pressKey(field(), 'Enter');
    await flush();
    expect(active()?.dataset['at']).toBe('3');
    expect(instance.value()).toEqual(['dup']);

    pressKey(field(), 'Home');
    await flush();
    get('[data-at="3"]').click();
    await flush();
    expect(active()?.dataset['at']).toBe('3');
  });

  it('says the id of an option', async () => {
    const { flush, instance } = renderHost(ValuesHost);
    instance.open.set(true);
    await flush();
    const option = get('[data-at="0"]');
    expect(option.id).not.toBe('');
    expect(option.dataset['ownId']).toBe(option.id);
  });

  for (const mode of ['inline', 'both'] as const) {
    it(`does not complete with a selected value that left the list, with ${mode}`, async () => {
      const { flush, instance } = renderHost(CompletionHost);
      instance.mode.set(mode);
      await flush();
      const type = async (text: string): Promise<string> => {
        field().focus();
        field().value = text;
        field().setSelectionRange(text.length, text.length);
        field().dispatchEvent(new InputEvent('input', { inputType: 'insertText', bubbles: true }));
        await flush();
        return field().value;
      };
      get('[data-id="apple"]').click();
      await flush();

      expect(await type('a')).toBe('a');
      expect(await type('b')).toBe('banana');
    });
  }

  it('keeps the last label of an option that was renamed and then left the list', async () => {
    const { flush, instance } = renderHost(RenamedHost);
    await flush();
    const label = (): string | null => get('output').textContent;
    for (const [rows, expected] of [
      [[], 'Old'],
      [[{ id: '1', name: 'New' }], 'New'],
      [[], 'New'],
    ] as const) {
      instance.rows.set(rows);
      await flush();
      expect(label()).toBe(expected);
    }
  });

  it('returns focus to the input on Escape from an action, also without returnFocus', async () => {
    const { flush, instance } = renderHost(ActionHost);
    await flush();
    get('#action').focus();
    pressKey(get('#action'), 'Escape');
    await flush();
    expect(instance.open()).toBe(false);
    expect(document.activeElement).toBe(field());
  });

  it('leaves focus alone without returnFocus when the application closes it', async () => {
    const { flush } = renderHost(ActionHost);
    await flush();
    get('#action').focus();
    get('#action').click();
    await flush();
    expect(document.activeElement).not.toBe(field());
  });
});

@Component({
  imports: [
    ForCombobox,
    ForComboboxInput,
    ForComboboxContent,
    ForComboboxList,
    ForComboboxOption,
    ForComboboxAction,
  ],
  template: `
    <div forCombobox [open]="true">
      <input forComboboxInput />
      <div forComboboxContent>
        <div forComboboxList><div forComboboxOption value="a">A</div></div>
        <button forComboboxAction #action="forComboboxAction" [id]="id()">New</button>
        <output>{{ action.id() }}</output>
      </div>
    </div>
  `,
})
class BoundActionHost {
  readonly id = signal('mine');
}

describe('ForComboboxAction id', () => {
  afterEachOverlayCleanup();

  it('follows a bound [id]', async () => {
    const { instance, flush } = renderHost(BoundActionHost);
    for (const id of ['mine', 'other']) {
      instance.id.set(id);
      await flush();
      expect(get('[forComboboxAction]').id).toBe(id);
      expect(get('output').textContent).toBe(id);
    }
  });
});
