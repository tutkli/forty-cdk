import {
  Component,
  computed,
  Directive,
  inject,
  input,
  type InputSignal,
  signal,
  viewChild,
} from '@angular/core';

import type { Unset } from 'forty-cdk/core';
import { pressKey } from 'forty-cdk/testing';

import { renderHost } from '../../src/test-utils';
import { activate, item, items, linear, unsetInput, virtualFocus } from './public-api';

interface Row {
  readonly id: number;
  readonly code?: string;
}

let compared = 0;

@Directive({ selector: '[kitRows]', host: { tabindex: '0' } })
class Rows {
  readonly data = input<readonly Row[]>([], { alias: 'kitRows' });
  readonly start = signal<Row | null>(null);
  readonly picked = signal<Row | null>(null);
  readonly list = items<Row>({
    from: this.data,
    start: this.start,
    compareWith: () => this.same,
  });

  readonly by = signal<keyof Row>('id');
  readonly same = (a: Row, b: Row): boolean => {
    compared += 1;
    return a[this.by()] === b[this.by()];
  };

  constructor() {
    virtualFocus(this.list, linear());
    activate(this.list, (row) => this.picked.set(row));
  }
}

@Directive({ selector: '[kitRow]', host: { '[attr.data-at]': 'at()' } })
class RowItem {
  readonly #rows = inject(Rows);
  readonly value: InputSignal<Row | Unset> = input(unsetInput<Row>(), { alias: 'kitRow' });
  protected readonly at = computed(() => this.#rows.list.indexOf(this.value()));

  constructor() {
    item(this.#rows.list, { value: () => this.value() });
  }
}

const rowsOf = (ids: readonly number[]): Row[] => ids.map((id) => ({ id }));
const upTo = (length: number): number[] => Array.from({ length }, (_, index) => index);

@Component({
  imports: [Rows, RowItem],
  template: `
    <div [kitRows]="data()">
      @for (row of shown(); track $index) {
        <p [kitRow]="row" [id]="'row-' + row.id"></p>
      }
    </div>
  `,
})
class RowsHost {
  readonly directive = viewChild.required(Rows);
  readonly data = signal<readonly Row[]>(rowsOf([0, 1, 2, 3, 4]));
  readonly painted = signal<readonly Row[] | null>(null);
  readonly shown = computed(() => this.painted() ?? this.data());
}

async function setup(change: (host: RowsHost) => void = () => undefined) {
  const rendered = renderHost(RowsHost);
  change(rendered.instance);
  await rendered.flush();
  const list = rendered.query<HTMLElement>('[tabindex]')!;
  return {
    ...rendered,
    directive: rendered.instance.directive(),
    active: () => list.getAttribute('aria-activedescendant'),
    press: async (key: string) => {
      pressKey(list, key);
      await rendered.flush();
    },
  };
}

describe('kit: a list whose data is loaded again', () => {
  it('keeps the item the user is on, and goes on from it', async () => {
    const { active, press, instance, flush } = await setup();
    await press('ArrowDown');
    await press('ArrowDown');
    expect(active()).toBe('row-1');

    instance.data.set(rowsOf([9, 0, 1, 2]));
    await flush();
    expect(active()).toBe('row-1');
    await press('ArrowDown');
    expect(active()).toBe('row-2');
  });

  it('goes to the item before the one that is not in the new data', async () => {
    const { active, press, instance, flush } = await setup();
    await press('ArrowDown');
    await press('ArrowDown');
    await press('ArrowDown');
    instance.data.set(rowsOf([0, 1, 3, 4]));
    await flush();

    expect(active()).toBe('row-1');
  });

  it('presses and points at an item painted with a copy of its value', async () => {
    const { active, press, query, directive, instance } = await setup((host) =>
      host.painted.set(rowsOf([0, 1, 2, 3, 4])),
    );
    query<HTMLElement>('#row-3')!.click();
    expect(directive.picked()).toBe(instance.data()[3]);

    await press('End');
    expect(active()).toBe('row-4');
  });

  it('is entered at the copy of its start value', async () => {
    const { directive } = await setup();
    directive.start.set({ id: 2 });

    expect(directive.list.entry()).toBe(2);
  });

  it('never asks the comparator about a value the data has', async () => {
    compared = 0;
    const { press } = await setup((host) => host.data.set(rowsOf(upTo(300))));
    await press('End');
    await press('ArrowUp');

    expect(compared).toBe(0);
  });

  it.each([
    ['in the same order', upTo(300)],
    ['in the opposite order', upTo(300).reverse()],
  ])(
    'finds each copy painted %s with a few comparisons, and none as the user moves',
    async (_, painted) => {
      compared = 0;
      const { press, queryAll } = await setup((host) => {
        host.data.set(rowsOf(upTo(300)));
        host.painted.set(rowsOf(painted));
      });
      expect(queryAll('p').map((row) => Number(row.dataset['at']))).toEqual(painted);
      expect(compared).toBeLessThan(300 * 6);

      compared = 0;
      await press('End');
      await press('ArrowUp');
      expect(compared).toBe(0);
    },
  );

  it('looks for each copy again when what the comparator reads changes', async () => {
    const { directive, flush, query } = await setup((host) => {
      host.data.set([
        { id: 1, code: 'x' },
        { id: 2, code: 'y' },
      ]);
      host.painted.set([{ id: 1, code: 'y' }]);
    });
    const copy = query<HTMLElement>('#row-1')!;
    expect(copy.dataset['at']).toBe('0');
    expect(directive.list.hostAt(0)?.element).toBe(copy);

    directive.by.set('code');
    await flush();
    expect(copy.dataset['at']).toBe('1');
    expect(directive.list.hostAt(0)).toBeUndefined();
    expect(directive.list.hostAt(1)?.element).toBe(copy);
  });

  it('shows an item with the element of its own value before the one of a copy', async () => {
    const { directive, query, flush } = await setup((host) => {
      const data = rowsOf([0, 1]);
      host.data.set(data);
      host.painted.set([data[0]!, { id: 0 }]);
    });
    await flush();

    expect(directive.list.hostAt(0)?.element).toBe(query('p'));
  });

  it('looks for few neighbours when nothing of the old data is left', async () => {
    const { press, instance, directive, flush } = await setup((host) => {
      host.data.set(rowsOf(upTo(300)));
      host.painted.set([]);
    });
    await press('End');
    await press('ArrowUp');
    compared = 0;
    instance.data.set(rowsOf(upTo(300).map((id) => id + 1000)));
    await flush();

    expect(directive.list.entry()).toBe(0);
    expect(compared).toBeLessThan(300 * 25);
  });
});
