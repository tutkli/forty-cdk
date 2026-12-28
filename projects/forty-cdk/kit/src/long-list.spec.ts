import { Component, Directive, inject, input, signal } from '@angular/core';

import { renderHost } from '../../src/test-utils';
import { activate, item, items } from './public-api';

const LENGTH = 200;

@Directive({ selector: '[longList]' })
class LongList {
  readonly picked = signal<number | null>(null);
  readonly list = items<number>({ keep: () => true });

  constructor() {
    activate(this.list, (value) => this.picked.set(value));
  }
}

@Directive({ selector: '[longItem]' })
class LongItem {
  readonly value = input(-1, { alias: 'longItem' });

  constructor() {
    item(inject(LongList).list, { value: this.value });
  }
}

@Component({
  imports: [LongList, LongItem],
  template: `
    <div longList>
      @if (shown()) {
        @for (value of values; track value) {
          <button [longItem]="value">{{ value }}</button>
        }
      }
    </div>
  `,
})
class LongHost {
  readonly shown = signal(false);
  readonly values = Array.from({ length: LENGTH }, (_, index) => index);
}

describe('kit: the work a long list does', () => {
  it('listens on each item with one function, once for each event', async () => {
    const { instance, flush } = renderHost(LongHost);
    await flush();
    const listen = vi.spyOn(HTMLButtonElement.prototype, 'addEventListener');
    instance.shown.set(true);
    await flush();

    const handlers = new Set(listen.mock.calls.map(([, handler]) => handler));
    expect(listen).toHaveBeenCalledTimes(LENGTH * 3);
    expect(handlers.size).toBe(LENGTH);
  });

  it('reads no attribute of an item for what only the list decides', async () => {
    const { instance, queryAll, flush } = renderHost(LongHost);
    await flush();
    const read = vi.spyOn(Element.prototype, 'getAttribute');
    const looked = vi.spyOn(Element.prototype, 'hasAttribute');
    instance.shown.set(true);
    await flush();
    const onItems = ({ mock }: typeof read | typeof looked): number =>
      mock.contexts.filter((element) => element instanceof HTMLButtonElement).length;
    const reads = onItems(read);
    const looks = onItems(looked);

    expect(queryAll('button[type="button"][tabindex]')).toHaveLength(LENGTH);
    expect(reads).toBe(0);
    expect(looks).toBeLessThanOrEqual(LENGTH);
  });

  it('asks where the items are a fixed number of times when all of them go', async () => {
    const { instance, flush } = renderHost(LongHost);
    instance.shown.set(true);
    await flush();
    const connected = vi.spyOn(Node.prototype, 'isConnected', 'get');
    instance.shown.set(false);
    await flush();

    expect(connected.mock.calls.length).toBeLessThan(LENGTH * 10);
  });

  it('leaves alone the events of an element whose item is gone', async () => {
    const { instance, query, flush } = renderHost(LongHost);
    instance.shown.set(true);
    await flush();
    const gone = query<HTMLElement>('button')!;
    const list = query<HTMLElement>('[longList]')!;
    instance.shown.set(false);
    await flush();
    const contains = vi.spyOn(list, 'contains');
    gone.click();

    expect(contains).not.toHaveBeenCalled();
  });
});
