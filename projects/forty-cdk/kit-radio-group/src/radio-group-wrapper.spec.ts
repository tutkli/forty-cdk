import { Component, Directive, input, signal, viewChild } from '@angular/core';
import { describe, expect, it } from 'vitest';

import { pressKey } from 'forty-cdk/testing';

import { renderHost } from '../../src/test-utils';

import { ForRadio } from './radio';
import { ForRadioGroup } from './radio-group';
import { FOR_RADIO_GROUP_CONTEXT } from './radio-group-context';

@Directive({
  selector: '[wrapperRadioGroup]',
  exportAs: 'wrapperRadioGroup',
  providers: [{ provide: FOR_RADIO_GROUP_CONTEXT, useExisting: WrapperRadioGroup }],
  host: { class: 'wrapper-radio-group' },
})
class WrapperRadioGroup extends ForRadioGroup {}

@Directive({
  selector: '[wrapperRadio]',
  hostDirectives: [{ directive: ForRadio, inputs: ['value'] }],
})
class WrapperRadio {}

@Component({
  imports: [WrapperRadioGroup, WrapperRadio],
  template: `
    <div wrapperRadioGroup>
      <button wrapperRadio value="a" data-testid="a">A</button>
      <button wrapperRadio value="b" data-testid="b">B</button>
    </div>
  `,
})
class WrapperHost {}

@Component({
  selector: 'labelled-radio',
  imports: [ForRadio],
  template: `
    <label [for]="radio.id()">
      <button type="button" forRadio #radio="forRadio" [value]="value()"></button>
      {{ value() }}
    </label>
  `,
})
class LabelledRadio {
  readonly value = input.required<string>();
}

@Component({
  imports: [ForRadioGroup, ForRadio, LabelledRadio],
  template: `
    <div forRadioGroup>
      <labelled-radio value="a" />
      <labelled-radio value="b" />
      <button type="button" id="own" forRadio #own="forRadio" value="c"></button>
      <output>{{ own.id() }}</output>
    </div>
  `,
})
class LabelledHost {}

@Component({
  imports: [ForRadioGroup, ForRadio],
  template: `
    <div forRadioGroup>
      <label id="before" [for]="radio.id()">Before</label>
      <button forRadio #radio="forRadio" value="a" [id]="id()"></button>
      <label id="after" [for]="radio.id()">After</label>
    </div>
  `,
})
class BoundIdHost {
  readonly id = signal<string | null>('mine');
}

@Directive({
  selector: '[askingRadioGroup]',
  providers: [{ provide: FOR_RADIO_GROUP_CONTEXT, useExisting: AskingRadioGroup }],
})
class AskingRadioGroup extends ForRadioGroup {
  readonly asked: string[] = [];
  allows = false;

  override select(value: string): void {
    this.asked.push(value);
    if (this.allows) {
      super.select(value);
    }
  }
}

@Component({
  imports: [AskingRadioGroup, ForRadio],
  template: `
    <div askingRadioGroup #group [(value)]="value" [readonly]="readonly()" [disabled]="disabled()">
      <button forRadio id="a" value="a">A</button>
      <button forRadio id="b" value="b">B</button>
    </div>
  `,
})
class AskingHost {
  readonly group = viewChild.required(AskingRadioGroup);
  readonly value = signal<string | null>('a');
  readonly readonly = signal(false);
  readonly disabled = signal(false);
}

describe('ForRadioGroup select()', () => {
  it('decides what a press and an arrow select', async () => {
    const { query, instance, flush } = renderHost(AskingHost);
    const [a, b] = [query<HTMLElement>('#a')!, query<HTMLElement>('#b')!];

    b.click();
    await flush();
    expect(instance.value()).toBe('a');

    a.focus();
    pressKey(a, 'ArrowDown');
    await flush();
    expect(instance.value()).toBe('a');
    expect(instance.group().asked).toEqual(['b', 'b']);

    instance.group().allows = true;
    b.click();
    await flush();
    expect(instance.value()).toBe('b');
  });

  it('selects nothing while the group is disabled or read-only', async () => {
    const { instance, flush } = renderHost(AskingHost);
    instance.group().allows = true;

    for (const blocked of [instance.readonly, instance.disabled]) {
      blocked.set(true);
      await flush();
      instance.group().select('b');
      expect(instance.value()).toBe('a');
      blocked.set(false);
    }
    await flush();
    instance.group().select('b');
    expect(instance.value()).toBe('b');
  });
});

describe('ForRadio id', () => {
  it('follows a bound [id], so labels on either side of the radio point at it', async () => {
    const { query, instance, flush } = renderHost(BoundIdHost);
    const radio = query<HTMLElement>('[forRadio]')!;
    const labelled = (): (HTMLElement | null)[] =>
      ['#before', '#after'].map((label) => query<HTMLLabelElement>(label)!.control);
    await flush();
    expect(radio.id).toBe('mine');
    expect(labelled()).toEqual([radio, radio]);

    instance.id.set('other');
    await flush();
    expect(radio.id).toBe('other');
    expect(labelled()).toEqual([radio, radio]);

    instance.id.set(null);
    await flush();
    expect(radio.id).toMatch(/^for-/);
    expect(labelled()).toEqual([radio, radio]);
  });

  it('points the label of a component around the radio at it', () => {
    const { el } = renderHost(LabelledHost);

    for (const label of el.querySelectorAll('label')) {
      expect(label.htmlFor).toBeTruthy();
      expect(label.control).toBe(label.querySelector('button'));
    }
  });

  it('is the id written in the template when there is one', () => {
    const { el } = renderHost(LabelledHost);

    expect(el.querySelector('output')?.textContent).toBe('own');
    expect(el.querySelectorAll('#own')).toHaveLength(1);
  });
});

describe('ForRadioGroup subclass wrapper (#1593)', () => {
  it('mounts a subclassed root that re-provides FOR_RADIO_GROUP_CONTEXT by hand', () => {
    const { el } = renderHost(WrapperHost);

    expect(el.querySelector('[wrapperRadioGroup]')?.getAttribute('role')).toBe('radiogroup');
  });

  it('gives the radios registered with the subclass a single tab stop', () => {
    const { el } = renderHost(WrapperHost);

    expect(el.querySelector('[data-testid="a"]')?.getAttribute('tabindex')).toBe('0');
    expect(el.querySelector('[data-testid="b"]')?.getAttribute('tabindex')).toBe('-1');
  });

  it('moves focus and selection across the registered radios', async () => {
    const { el, flush } = renderHost(WrapperHost);

    const first = el.querySelector<HTMLElement>('[data-testid="a"]')!;
    const second = el.querySelector<HTMLElement>('[data-testid="b"]')!;
    first.focus();

    pressKey(first, 'ArrowDown');
    await flush();

    expect(document.activeElement).toBe(second);
    expect(second.getAttribute('aria-checked')).toBe('true');
  });
});
