import { Component, Directive, signal, viewChild } from '@angular/core';

import { pressKey } from 'forty-cdk/testing';

import { renderHost } from '../../src/test-utils';

import { ForToggleGroup } from './toggle-group';
import { FOR_TOGGLE_GROUP_CONTEXT } from './toggle-group-context';
import { ForToggleGroupItem } from './toggle-group-item';

@Directive({
  selector: '[wrapperToggles]',
  providers: [{ provide: FOR_TOGGLE_GROUP_CONTEXT, useExisting: WrapperToggles }],
})
class WrapperToggles extends ForToggleGroup {
  override toggle(value: string): void {
    if (value !== 'locked') {
      super.toggle(value);
    }
  }
}

@Component({
  imports: [WrapperToggles, ForToggleGroupItem],
  template: `
    <div wrapperToggles multiple [(value)]="value">
      <button forToggleGroupItem value="a" id="a">A</button>
      <button forToggleGroupItem value="locked" id="locked">B</button>
      <button forToggleGroupItem value="c" id="c">C</button>
    </div>
    <button id="after">After</button>
  `,
})
class WrapperHost {
  readonly value = signal<readonly string[]>([]);
  readonly group = viewChild.required(WrapperToggles);
}

async function render() {
  const page = renderHost(WrapperHost);
  await page.flush();
  const part = (id: string): HTMLElement => page.query<HTMLElement>(`#${id}`)!;
  const stop = (): string => page.query('[tabindex="0"]')!.id;
  return { ...page, part, stop };
}

describe('ForToggleGroup subclass wrapper', () => {
  it('asks an overridden toggle() for each press', async () => {
    const { part, instance, flush } = await render();
    part('locked').click();
    part('a').click();
    await flush();
    expect(instance.value()).toEqual(['a']);
  });

  it('is entered at the last item used, also when another one is pressed', async () => {
    const { part, stop, instance, flush } = await render();
    instance.value.set(['a']);
    await flush();
    expect(stop()).toBe('a');

    part('a').focus();
    pressKey(part('a'), 'End');
    part('after').focus();
    await flush();
    expect(stop()).toBe('c');
  });

  it('focuses the pressed item from code, also after another one was used', async () => {
    const { part, instance, flush } = await render();
    instance.value.set(['a']);
    part('c').focus();
    part('after').focus();
    await flush();

    instance.group().focus();
    expect(document.activeElement).toBe(part('a'));
  });
});
