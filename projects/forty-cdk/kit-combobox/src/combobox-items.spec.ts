import { Component, computed, signal } from '@angular/core';

import type { Total } from 'forty-cdk/kit';
import { pressKey } from 'forty-cdk/testing';

import {
  afterEachOverlayCleanup,
  flush,
  renderHost,
  stubPopover,
  withScrollIntoViewStub,
} from '../../src/test-utils';
import { ForCombobox } from './combobox';
import { ForComboboxContent } from './combobox-content';
import { ForComboboxEmpty } from './combobox-empty';
import { ForComboboxInput } from './combobox-input';
import { ForComboboxList } from './combobox-list';
import { ForComboboxOption } from './combobox-option';
import { ForComboboxStatus } from './combobox-status';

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

const ROWS = Array.from({ length: 100 }, (_, i) => ({ id: `id${i}`, name: `Row ${i}` }));

@Component({
  imports: [
    ForCombobox,
    ForComboboxInput,
    ForComboboxContent,
    ForComboboxEmpty,
    ForComboboxList,
    ForComboboxOption,
    ForComboboxStatus,
  ],
  template: `
    <div
      forCombobox
      #combobox="forCombobox"
      [autocompleteMode]="mode()"
      [openHighlight]="openHighlight()"
      [items]="ids()"
      [total]="total()"
      [isItemDisabled]="isDisabled"
      [multiple]="multiple()"
      [(value)]="value"
      [(open)]="open"
      (scrollToIndex)="scrollTo($event)"
    >
      <input forComboboxInput />
      <output>{{ labels(combobox.selected()) }}</output>
      @if (open()) {
        <div forComboboxContent>
          <div forComboboxStatus #status="forComboboxStatus">{{ status.count() }}</div>
          <div forComboboxEmpty>Nothing</div>
          <div forComboboxList>
            @if (pinned()) {
              <div forComboboxOption id="add" value="__add" label="Add" [disabled]="addDisabled()">
                Add
              </div>
            }
            @for (row of shown(); track row.id) {
              <div forComboboxOption [id]="row.id" [value]="row.id" [label]="row.name">
                {{ row.name }}
              </div>
            }
            @if (pinned()) {
              <div forComboboxOption id="more" value="__more" label="More">More</div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
class IdsHost {
  readonly mode = signal<'list' | 'both'>('list');
  readonly openHighlight = signal<'first' | 'selected'>('first');
  readonly rows = signal(ROWS);
  readonly total = signal<Total | undefined>(undefined);
  readonly start = signal(0);
  readonly pinned = signal(false);
  readonly addDisabled = signal(false);
  readonly multiple = signal(false);
  readonly value = signal<readonly string[]>([]);
  readonly open = signal(true);
  readonly asked: number[] = [];
  readonly ids = computed(() => this.rows().map(({ id }) => id));
  readonly shown = computed(() => this.rows().slice(this.start(), this.start() + 5));
  readonly isDisabled = (id: string): boolean => id === 'id2' || id === 'id50';
  readonly labels = (selected: readonly { label: string }[]): string =>
    selected.map(({ label }) => label).join(', ');

  scrollTo(index: number): void {
    this.asked.push(index);
    this.start.set(Math.min(index, this.rows().length - 5));
  }
}

@Component({
  imports: [ForCombobox, ForComboboxInput, ForComboboxContent, ForComboboxOption],
  template: `
    <div forCombobox [items]="items" [(value)]="value" [(open)]="open">
      <input forComboboxInput />
      @if (open()) {
        <div forComboboxContent>
          @for (item of items; track $index) {
            <div forComboboxOption [value]="item" [label]="item ?? 'None'">
              {{ item ?? 'None' }}
            </div>
          }
        </div>
      }
    </div>
  `,
})
class NullItemHost {
  readonly items: readonly (string | null)[] = ['a', null, 'b'];
  readonly value = signal<readonly (string | null)[]>(['a']);
  readonly open = signal(true);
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

  async function setupIds(prepare: (host: IdsHost) => void = () => undefined) {
    const { flush: settle, instance, query } = renderHost(IdsHost);
    prepare(instance);
    await settle();
    const input = query<HTMLInputElement>('input')!;
    input.focus();
    const press = async (...keys: readonly string[]): Promise<void> => {
      for (const key of keys) {
        pressKey(input, key);
        await settle();
      }
    };
    const active = (): string | null => input.getAttribute('aria-activedescendant');
    const get = (selector: string): HTMLElement => query<HTMLElement>(selector)!;
    return { active, get, host: instance, input, press, settle };
  }

  describe('labels', () => {
    it('writes the [label] of the chosen option, and keeps it once closed', async () => {
      const { get, host, input, settle } = await setupIds();
      get('#id3').click();
      await settle();
      expect(input.value).toBe('Row 3');
      expect(get('output').textContent).toBe('Row 3');

      host.open.set(true);
      await settle();
      host.start.set(50);
      await settle();
      host.open.set(false);
      await settle();
      expect(input.value).toBe('Row 3');
      expect(host.value()).toEqual(['id3']);
    });

    it('completes with the [label] of a mounted option', async () => {
      const { input, settle } = await setupIds((host) => host.mode.set('both'));
      input.value = 'Row';
      input.setSelectionRange(3, 3);
      input.dispatchEvent(new InputEvent('input', { inputType: 'insertText', bubbles: true }));
      await settle();
      expect(input.value).toBe('Row 0');
    });
  });

  it('keeps a value that is not loaded, and opens at it once it is', async () => {
    const { active, host, press, settle } = await setupIds((all) => {
      all.open.set(false);
      all.openHighlight.set('selected');
      all.rows.set(ROWS.slice(0, 50));
      all.value.set(['id70']);
    });
    await press('ArrowDown');
    expect(active()).toBe('id0');
    expect(host.asked).toEqual([]);
    expect(host.value()).toEqual(['id70']);

    host.open.set(false);
    host.rows.set(ROWS);
    await settle();
    await press('ArrowDown');
    expect(active()).toBe('id70');
  });

  describe('options outside the data', () => {
    it('reaches them with the arrows, before and after the data', async () => {
      const { active, press } = await setupIds((host) => host.pinned.set(true));
      expect(active()).toBe('add');
      await press('ArrowDown');
      expect(active()).toBe('id0');
      await press('End');
      expect(active()).toBe('more');
      await press('ArrowUp');
      expect(active()).toBe('id99');
      await press('Home');
      expect(active()).toBe('add');
      await press('ArrowUp');
      expect(active()).toBe('more');
    });

    it('selects one with a click and with Enter', async () => {
      const { get, host, input, press, settle } = await setupIds((all) => all.pinned.set(true));
      get('#more').click();
      await settle();
      expect(host.value()).toEqual(['__more']);
      expect(input.value).toBe('More');

      host.open.set(true);
      await settle();
      await press('Enter');
      expect(host.value()).toEqual(['__add']);
      expect(input.value).toBe('Add');
    });

    it('asks to scroll to an index of the data', async () => {
      const { active, host, press } = await setupIds((all) => all.pinned.set(true));
      await press('End', 'ArrowUp');
      expect(host.asked.at(-1)).toBe(99);
      expect(active()).toBe('id99');
    });

    it('numbers every option, and counts as results only the data', async () => {
      const { get, host, settle } = await setupIds((all) => all.pinned.set(true));
      const position = (selector: string): string =>
        `${get(selector).getAttribute('aria-posinset')}/${get(selector).getAttribute('aria-setsize')}`;
      expect(['#add', '#id0', '#more'].map(position)).toEqual(['1/102', '2/102', '102/102']);
      expect(get('[forComboboxStatus]').textContent).toBe('100');
      expect(get('[forComboboxEmpty]').hidden).toBe(true);

      host.rows.set([]);
      await settle();
      expect(get('[forComboboxStatus]').textContent).toBe('0');
      expect(get('[forComboboxEmpty]').hidden).toBe(false);
      get('#add').click();
      await settle();
      expect(host.value()).toEqual(['__add']);
    });

    it('disables one with its own [disabled]', async () => {
      const { active, get, host, settle } = await setupIds((all) => {
        all.pinned.set(true);
        all.addDisabled.set(true);
      });
      expect(active()).toBe('id0');
      expect(get('#add').getAttribute('aria-disabled')).toBe('true');
      expect(get('#add').hasAttribute('data-disabled')).toBe(true);
      get('#add').click();
      await settle();
      expect(host.value()).toEqual([]);
    });

    it('selects an option of the data whose value is null', async () => {
      const { fixture, instance, queryAll } = renderHost(NullItemHost);
      await flush(fixture);
      const option = queryAll<HTMLElement>('[forComboboxOption]')[1]!;
      expect(option.getAttribute('aria-posinset')).toBe('2');
      option.click();
      await flush(fixture);
      expect(instance.value()).toEqual([null]);
    });
  });

  describe('keyboard', () => {
    it('skips the disabled options, mounted or not', async () => {
      const { active, get, host, press, settle } = await setupIds();
      await press('ArrowDown', 'ArrowDown');
      expect(active()).toBe('id3');
      get('#id2').click();
      await settle();
      expect(host.value()).toEqual([]);

      host.rows.set(ROWS.slice(0, 51));
      await settle();
      await press('End');
      expect(active()).toBe('id49');
      expect(host.asked.at(-1)).toBe(49);
    });

    it('goes round the ends', async () => {
      const { active, press } = await setupIds();
      await press('ArrowUp');
      expect(active()).toBe('id99');
      await press('ArrowDown');
      expect(active()).toBe('id0');
    });
  });

  it('toggles several options far from each other with multiple', async () => {
    const { active, get, host, press } = await setupIds((all) => all.multiple.set(true));
    await press('Enter', 'End', 'Enter');
    expect(host.value()).toEqual(['id0', 'id99']);
    expect(active()).toBe('id99');
    expect(host.open()).toBe(true);
    expect(get('output').textContent).toBe('Row 0, Row 99');
    expect(get('#id99').getAttribute('aria-selected')).toBe('true');

    await press('Enter');
    expect(host.value()).toEqual(['id0']);
  });

  it('goes on into the next page once it is loaded', async () => {
    const { active, get, host, press, settle } = await setupIds((all) =>
      all.rows.set(ROWS.slice(0, 20)),
    );
    await press('End');
    expect(active()).toBe('id19');
    expect(get('#id19').getAttribute('aria-setsize')).toBe('20');

    host.rows.set(ROWS.slice(0, 40));
    await settle();
    expect(active()).toBe('id19');
    expect(get('#id19').getAttribute('aria-setsize')).toBe('40');
    await press('ArrowDown');
    expect(active()).toBe('id20');
    expect(host.asked.at(-1)).toBe(20);
  });

  describe('with only some pages loaded', () => {
    const placeOf = (option: HTMLElement): string =>
      `${option.getAttribute('aria-posinset')}/${option.getAttribute('aria-setsize')}`;

    it('announces [total] on every option and in the status', async () => {
      const { get, host, settle } = await setupIds((all) => {
        all.pinned.set(true);
        all.total.set(900);
      });
      const places = (): string[] =>
        ['#add', '#id0', '#id4', '#more'].map((at) => placeOf(get(at)));
      expect(places()).toEqual(['1/902', '2/902', '6/902', '902/902']);
      expect(get('[forComboboxStatus]').textContent).toBe('900');

      host.total.set(undefined);
      await settle();
      expect(places()).toEqual(['1/102', '2/102', '6/102', '102/102']);
      expect(get('[forComboboxStatus]').textContent).toBe('100');
    });

    it('announces an unknown total, and counts the loaded ones in the status', async () => {
      const { get } = await setupIds((all) => all.total.set('unknown'));
      expect(placeOf(get('#id1'))).toBe('2/-1');
      expect(get('[forComboboxStatus]').textContent).toBe('100');
    });

    it('does not say there are no results while the first page loads', async () => {
      const { get, host, settle } = await setupIds((all) => {
        all.rows.set([]);
        all.total.set(900);
      });
      expect(get('[forComboboxEmpty]').hidden).toBe(true);

      host.total.set(0);
      await settle();
      expect(get('[forComboboxEmpty]').hidden).toBe(false);
    });
  });

  it('reveals the highlighted option once, not each time it is mounted again', () =>
    withScrollIntoViewStub(async (scroll) => {
      const { active, get, host, press, settle } = await setupIds();
      await press('ArrowDown');
      host.start.set(40);
      await settle();
      scroll.mockClear();
      host.start.set(0);
      await settle();
      expect(active()).toBe('id1');
      expect(scroll).not.toHaveBeenCalled();

      await press('End');
      expect(scroll.mock.contexts).toEqual([get('#id99')]);
    }));
});
