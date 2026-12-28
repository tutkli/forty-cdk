import { Component, computed, signal } from '@angular/core';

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
