import { Component, computed, signal } from '@angular/core';

import type { Total } from 'forty-cdk/kit';
import { pressKey } from 'forty-cdk/testing';

import { afterEachOverlayCleanup, renderHost, stubPopover } from '../../src/test-utils';
import { ForSelect } from './select';
import { ForSelectContent } from './select-content';
import { ForSelectOption } from './select-option';
import { ForSelectTrigger } from './select-trigger';

stubPopover();

interface Row {
  readonly id: number;
}

let compared = 0;

const rowsUpTo = (length: number): readonly Row[] => Array.from({ length }, (_, id) => ({ id }));

@Component({
  imports: [ForSelect, ForSelectTrigger, ForSelectContent, ForSelectOption],
  template: `
    <div
      forSelect
      [items]="rows()"
      [compareWith]="same"
      [itemToLabel]="labelOf"
      [(value)]="value"
      [(open)]="open"
    >
      <button forSelectTrigger>Open</button>
      @if (open()) {
        <div forSelectContent>
          @for (row of shown(); track row.id) {
            <div forSelectOption [value]="row" [id]="'row-' + row.id">{{ labelOf(row) }}</div>
          }
        </div>
      }
    </div>
  `,
})
class Host {
  readonly rows = signal(rowsUpTo(5));
  readonly copies = signal(false);
  readonly shown = computed(() =>
    this.copies() ? this.rows().map((row) => ({ ...row })) : this.rows(),
  );
  readonly value = signal<readonly Row[]>([]);
  readonly open = signal(false);
  readonly labelOf = (row: Row): string => `Row ${row.id}`;
  readonly same = (a: Row, b: Row): boolean => {
    compared += 1;
    return a.id === b.id;
  };
}

@Component({
  imports: [ForSelect, ForSelectTrigger, ForSelectContent, ForSelectOption],
  template: `
    <div forSelect [items]="items()" [total]="total()" [(value)]="value" [(open)]="open">
      <button forSelectTrigger>Open</button>
      @if (open()) {
        <div forSelectContent>
          <div forSelectOption id="add" value="add" [disabled]="addDisabled()">Add</div>
          @for (item of listed; track $index) {
            <div forSelectOption [id]="'item-' + $index" [value]="item">{{ item ?? 'None' }}</div>
          }
          <div forSelectOption id="more" value="more" [disabled]="true">More</div>
        </div>
      }
    </div>
  `,
})
class ExtraHost {
  readonly listed: readonly (string | null)[] = ['a', null, 'b'];
  readonly items = signal<readonly (string | null)[] | undefined>(this.listed);
  readonly total = signal<Total | undefined>(undefined);
  readonly addDisabled = signal(false);
  readonly value = signal<readonly (string | null)[]>([]);
  readonly open = signal(false);
}

async function setup(change: (host: Host) => void = () => undefined) {
  const rendered = renderHost(Host);
  change(rendered.instance);
  rendered.instance.open.set(true);
  await rendered.flush();
  const content = (): HTMLElement => rendered.query<HTMLElement>('[forSelectContent]')!;
  return {
    ...rendered,
    option: (id: number) => rendered.query<HTMLElement>(`#row-${id}`)!,
    active: () => content().getAttribute('aria-activedescendant'),
    press: async (key: string) => {
      pressKey(content(), key);
      await rendered.flush();
    },
  };
}

describe('ForSelect with [items] that are objects', () => {
  afterEachOverlayCleanup();

  it('places and selects an option painted with a copy of its value', async () => {
    const { instance, option } = await setup((host) => host.copies.set(true));
    expect(option(2).getAttribute('aria-posinset')).toBe('3');
    option(2).click();

    expect(instance.value()).toEqual([{ id: 2 }]);
    expect(instance.open()).toBe(false);
  });

  it('opens on the selected option when the value is a copy', async () => {
    const { active } = await setup((host) => host.value.set([{ id: 3 }]));

    expect(active()).toBe('row-3');
  });

  it('stays on the same option when the data is loaded again', async () => {
    const { active, press, instance, flush } = await setup((host) => host.value.set([{ id: 0 }]));
    await press('ArrowDown');
    await press('ArrowDown');
    instance.rows.set(rowsUpTo(6));
    await flush();
    expect(active()).toBe('row-2');

    await press('ArrowDown');
    expect(active()).toBe('row-3');
  });

  it('goes beside the option that is removed, and not to the selected one', async () => {
    const { active, press, instance, flush } = await setup((host) => host.value.set([{ id: 0 }]));
    await press('End');
    instance.rows.set(rowsUpTo(4));
    await flush();

    expect(active()).toBe('row-3');
  });

  it('keeps a value that is not loaded, and opens at it once it is', async () => {
    const { active, instance, flush } = await setup((host) => host.value.set([{ id: 7 }]));
    expect(active()).toBe('row-0');
    expect(instance.value()).toEqual([{ id: 7 }]);

    instance.rows.set(rowsUpTo(10));
    await flush();
    expect(active()).toBe('row-0');

    instance.open.set(false);
    await flush();
    instance.open.set(true);
    await flush();
    expect(active()).toBe('row-7');
  });

  it('compares a fixed number of times for each option, however many there are', async () => {
    const LENGTH = 300;
    compared = 0;
    const { instance, press, flush } = await setup((host) => {
      host.copies.set(true);
      host.value.set([{ id: 5 }]);
      host.rows.set(rowsUpTo(LENGTH));
    });
    expect(compared).toBeLessThan(LENGTH * 15);

    compared = 0;
    await press('ArrowDown');
    expect(compared).toBeLessThan(LENGTH * 5);

    compared = 0;
    instance.open.set(false);
    await flush();
    expect(compared).toBeLessThan(LENGTH * 10);
  });
});

describe('ForSelect with an option outside [items], and one whose value is null', () => {
  afterEachOverlayCleanup();

  async function open(change: (host: ExtraHost) => void = () => undefined) {
    const rendered = renderHost(ExtraHost);
    change(rendered.instance);
    rendered.instance.open.set(true);
    await rendered.flush();
    const get = (selector: string): HTMLElement => rendered.query<HTMLElement>(selector)!;
    return { ...rendered, get };
  }
  const activeIn = (content: HTMLElement): string | null =>
    content.getAttribute('aria-activedescendant');

  it('reaches and selects both', async () => {
    const { flush, get, instance } = await open();
    const content = get('[forSelectContent]');
    expect(activeIn(content)).toBe('add');
    expect(get('#item-1').getAttribute('aria-posinset')).toBe('3');
    pressKey(content, 'End');
    await flush();
    expect(activeIn(content)).toBe('item-2');
    pressKey(content, 'Home');
    await flush();
    expect(activeIn(content)).toBe('add');
    get('#add').click();
    expect(instance.value()).toEqual(['add']);

    instance.open.set(true);
    await flush();
    get('#item-1').click();
    expect(instance.value()).toEqual([null]);
  });

  it('announces [total] when only some pages are loaded', async () => {
    const { flush, get, instance } = await open((host) => host.total.set(900));
    const places = (): string[] =>
      ['#add', '#item-0', '#item-2', '#more'].map((option) =>
        ['posinset', 'setsize'].map((name) => get(option).getAttribute(`aria-${name}`)).join('/'),
      );
    expect(places()).toEqual(['1/902', '2/902', '4/902', '902/902']);

    instance.total.set('unknown');
    await flush();
    expect(places()).toEqual(['1/-1', '2/-1', '4/-1', '5/-1']);

    instance.total.set(undefined);
    await flush();
    expect(places()).toEqual(['1/5', '2/5', '4/5', '5/5']);
  });

  it('disables the one outside with its own [disabled]', async () => {
    const { get, instance } = await open((host) => host.addDisabled.set(true));
    expect(activeIn(get('[forSelectContent]'))).toBe('item-0');
    expect(get('#add').hasAttribute('data-disabled')).toBe(true);
    get('#add').click();
    expect(instance.value()).toEqual([]);
  });

  for (const virtual of [true, false]) {
    it(`opens at the selected option when its value is null, ${virtual ? 'with' : 'without'} [items]`, async () => {
      const { get } = await open((host) => {
        host.value.set([null]);
        host.items.set(virtual ? host.listed : undefined);
      });
      const at = virtual ? activeIn(get('[forSelectContent]')) : document.activeElement?.id;
      expect(at).toBe('item-1');
    });
  }
});
