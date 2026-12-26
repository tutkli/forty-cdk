import { Component, signal } from '@angular/core';

import { renderHost } from '../../src/test-utils';
import { host, item, items } from './public-api';
import { Directive, inject, input } from '@angular/core';

let reads = 0;

@Directive({ selector: '[countedList]' })
class CountedList {
  readonly start = signal<number | null>(null);
  readonly list = items<number>({ start: this.start });
}

@Directive({ selector: '[countedItem]' })
class CountedItem {
  readonly value = input(-1, { alias: 'countedItem' });

  constructor() {
    host();
    item(inject(CountedList).list, {
      value: () => {
        reads += 1;
        return this.value();
      },
    });
  }
}

describe('kit: a long list with a tab stop', () => {
  it('reads each value a fixed number of times, however long it is', async () => {
    @Component({
      imports: [CountedList, CountedItem],
      template: `
        <div countedList>
          @for (value of values(); track $index) {
            <button [countedItem]="value"></button>
          }
        </div>
      `,
    })
    class LongHost {
      readonly values = signal(Array.from({ length: 400 }, (_, index) => index));
    }
    reads = 0;
    const { el, instance, flush } = renderHost(LongHost);
    await flush();
    expect(el.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(reads).toBeLessThan(400 * 10);

    reads = 0;
    instance.values.update((values) => values.map((value) => value + 1000));
    await flush();
    expect(el.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(reads).toBeLessThan(400 * 10);
  });
});
