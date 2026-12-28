import { Component, inject, signal, ViewEncapsulation } from '@angular/core';

import {
  ForCombobox,
  ForComboboxContent,
  ForComboboxInput,
  ForComboboxOption,
} from 'forty-cdk/kit-combobox';
import { ForMenu, ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';
import { ForRadio, ForRadioGroup } from 'forty-cdk/kit-radio-group';
import {
  ForSelect,
  ForSelectContent,
  ForSelectOption,
  ForSelectTrigger,
} from 'forty-cdk/kit-select';
import { ForTabs, ForTabsList, ForTabsTrigger } from 'forty-cdk/kit-tabs';
import { ForTree, ForTreeItem, ForTreeItemLabel } from 'forty-cdk/kit-tree';
import { pointerEvent, pressKey } from 'forty-cdk/testing';

import { afterEachOverlayCleanup, renderHost, stubPopover } from '../../test-utils';

stubPopover();

@Component({
  selector: 'shadow-tabs',
  imports: [ForTabsTrigger],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <button forTabsTrigger value="a" id="a"><b>A</b></button>
    @if (tabs.shown()) {
      <div forTabsTrigger value="b" id="b"><slot></slot></div>
    }
    <button forTabsTrigger value="c" id="c">C</button>
    <button id="other">Other</button>
  `,
})
class ShadowTabs {
  protected readonly tabs = inject(TabsHost);
}

@Component({
  imports: [ForTabs, ForTabsList, ShadowTabs],
  template: `
    <div forTabs [(value)]="value" activationMode="manual">
      <div forTabsList>
        <shadow-tabs><i id="slotted">B</i></shadow-tabs>
      </div>
    </div>
    <button id="outside">Outside</button>
  `,
})
class TabsHost {
  readonly shown = signal(true);
  readonly value = signal<string | null>('c');
}

@Component({
  selector: 'shadow-radio',
  imports: [ForRadio],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div forRadio value="a" id="a">A</div>
    <div forRadio value="b" id="b">B</div>
  `,
})
class ShadowRadios {}

@Component({
  imports: [ForRadioGroup, ShadowRadios],
  template: `<div forRadioGroup [(value)]="value"><shadow-radio /></div>`,
})
class RadiosHost {
  readonly value = signal<string | null>(null);
}

@Component({
  selector: 'shadow-nodes',
  imports: [ForTreeItem, ForTreeItemLabel],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div forTreeItem value="a" id="a"><div forTreeItemLabel id="a-label">A</div></div>
    <div forTreeItem value="b" id="b"><div forTreeItemLabel id="b-label">B</div></div>
  `,
})
class ShadowNodes {}

@Component({
  imports: [ForTree, ShadowNodes],
  template: `<div forTree [(value)]="value"><shadow-nodes /></div>`,
})
class TreeHost {
  readonly value = signal<readonly string[]>([]);
}

@Component({
  selector: 'shadow-options',
  imports: [ForSelectOption],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div forSelectOption value="a" id="a">A</div>
    <div forSelectOption value="b" id="b">B</div>
  `,
})
class ShadowOptions {}

@Component({
  imports: [ForSelect, ForSelectTrigger, ForSelectContent, ShadowOptions],
  template: `
    <div forSelect [(value)]="value" [(open)]="open">
      <button forSelectTrigger>Open</button>
      @if (open()) {
        <div forSelectContent><shadow-options /></div>
      }
    </div>
  `,
})
class SelectHost {
  readonly value = signal<readonly string[]>([]);
  readonly open = signal(true);
}

@Component({
  selector: 'shadow-suggestions',
  imports: [ForComboboxOption],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div forComboboxOption value="a" id="a">A</div>
    <div forComboboxOption value="b" id="b">B</div>
  `,
})
class ShadowSuggestions {}

@Component({
  imports: [ForCombobox, ForComboboxInput, ForComboboxContent, ShadowSuggestions],
  template: `
    <div forCombobox [(value)]="value" [(open)]="open">
      <input forComboboxInput />
      @if (open()) {
        <div forComboboxContent><shadow-suggestions /></div>
      }
    </div>
  `,
})
class ComboboxHost {
  readonly value = signal<readonly string[]>([]);
  readonly open = signal(true);
}

@Component({
  selector: 'shadow-quantity',
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `<input />`,
})
class ShadowQuantity {}

@Component({
  selector: 'shadow-items',
  imports: [ForMenuItem],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div forMenuItem id="a" (activate)="pressed.set('a')">A</div>
    <div forMenuItem id="b" (activate)="pressed.set('b')">B</div>
  `,
})
class ShadowItems {
  readonly pressed = signal<string | null>(null);
}

@Component({
  imports: [ForMenu, ForMenuContent, ForMenuItem, ShadowItems, ShadowQuantity],
  template: `
    <div forMenu [(open)]="open">
      @if (open()) {
        <div forMenuContent><shadow-items #items /><shadow-quantity forMenuItem /></div>
      }
    </div>
  `,
})
class MenuHost {
  readonly open = signal(true);
}

function inside(el: ParentNode, selector: string) {
  const root = el.querySelector(selector)!.shadowRoot!;
  return {
    of: (id: string): HTMLElement => root.querySelector<HTMLElement>(`#${id}`)!,
    focused: (): string | undefined => root.activeElement?.id,
    stops: (): string[] => [...root.querySelectorAll('[tabindex="0"]')].map(({ id }) => id),
  };
}

describe('kit: items inside an open shadow root', () => {
  afterEachOverlayCleanup();

  it('presses a tab by click, on what a slot shows in it and with a key', async () => {
    const { el, instance, query, flush } = renderHost(TabsHost);
    await flush();
    const { of } = inside(el, 'shadow-tabs');
    of('a').querySelector('b')!.click();
    expect(instance.value()).toBe('a');

    query<HTMLElement>('#slotted')!.click();
    expect(instance.value()).toBe('b');

    of('a').click();
    of('b').focus();
    expect(pressKey(of('b'), 'Enter').defaultPrevented).toBe(true);
    expect(instance.value()).toBe('b');
  });

  it('has pressed the tab when a listener on the tab hears the click', async () => {
    const { el, instance, flush } = renderHost(TabsHost);
    await flush();
    const tab = inside(el, 'shadow-tabs').of('a');
    const seen: (string | null)[] = [];
    tab.addEventListener('click', () => seen.push(instance.value()));
    tab.click();

    expect(seen).toEqual(['a']);
  });

  it('moves through the tabs, and the tab stop follows focus and returns to the selected one', async () => {
    const { el, query, flush } = renderHost(TabsHost);
    await flush();
    const { of, focused, stops } = inside(el, 'shadow-tabs');
    of('a').focus();
    await flush();
    expect(stops()).toEqual(['a']);

    pressKey(of('a'), 'ArrowRight');
    await flush();
    expect(focused()).toBe('b');
    expect(stops()).toEqual(['b']);

    of('other').focus();
    await flush();
    expect(stops()).toEqual(['c']);

    of('b').focus();
    await flush();
    query<HTMLElement>('#outside')!.focus();
    await flush();
    expect(stops()).toEqual(['c']);
  });

  it('keeps focus in the list when the tab that has it is removed', async () => {
    const { el, instance, flush } = renderHost(TabsHost);
    await flush();
    const { of, focused, stops } = inside(el, 'shadow-tabs');
    of('a').focus();
    of('b').focus();
    await flush();
    instance.shown.set(false);
    await flush();

    expect(focused()).toBe('a');
    expect(stops()).toEqual(['a']);
  });

  it('chooses a radio by click and with the arrows', async () => {
    const { el, instance, flush } = renderHost(RadiosHost);
    await flush();
    const { of, focused } = inside(el, 'shadow-radio');
    of('a').click();
    expect(instance.value()).toBe('a');
    of('a').focus();
    pressKey(of('a'), 'ArrowDown');
    await flush();

    expect(focused()).toBe('b');
    expect(instance.value()).toBe('b');
  });

  it('presses a node of a tree by its label and with a key, and moves through them', async () => {
    const { el, instance, flush } = renderHost(TreeHost);
    await flush();
    const { of, focused } = inside(el, 'shadow-nodes');
    of('a-label').click();
    expect(instance.value()).toEqual(['a']);
    await flush();
    expect(focused()).toBe('a');

    pressKey(of('a'), 'ArrowDown');
    pressKey(of('b'), 'Enter');
    expect(focused()).toBe('b');
    expect(instance.value()).toEqual(['b']);
  });

  it('highlights the node under the pointer', async () => {
    const { el, flush } = renderHost(TreeHost);
    await flush();
    const { of } = inside(el, 'shadow-nodes');
    of('b-label').dispatchEvent(pointerEvent('pointermove', { clientX: 5, clientY: 5 }));
    await flush();

    expect(of('b').hasAttribute('data-highlighted')).toBe(true);
  });

  it('selects an option, by click and from the keyboard', async () => {
    const { el, instance, flush } = renderHost(SelectHost);
    await flush();
    const { of, focused } = inside(el, 'shadow-options');
    pressKey(of('a'), 'ArrowDown');
    await flush();
    expect(focused()).toBe('b');

    pressKey(of('b'), 'Enter');
    expect(instance.value()).toEqual(['b']);

    instance.open.set(true);
    await flush();
    inside(el, 'shadow-options').of('a').click();
    expect(instance.value()).toEqual(['a']);
  });

  it('selects a suggestion by click', async () => {
    const { el, instance, flush } = renderHost(ComboboxHost);
    await flush();
    inside(el, 'shadow-suggestions').of('b').click();

    expect(instance.value()).toEqual(['b']);
  });

  it('presses an item of a menu, and moves through them', async () => {
    const { el, instance, flush } = renderHost(MenuHost);
    await flush();
    const { of, focused } = inside(el, 'shadow-items');
    of('a').focus();
    pressKey(of('a'), 'ArrowDown');
    await flush();
    expect(focused()).toBe('b');

    of('b').click();
    expect(instance.open()).toBe(false);
  });

  it('leaves Space and Enter to a field that an item of a menu has', async () => {
    const { query, instance, flush } = renderHost(MenuHost);
    await flush();
    const field = query('shadow-quantity')!.shadowRoot!.querySelector('input')!;
    field.focus();
    for (const key of [' ', 'Enter']) {
      expect([key, pressKey(field, key).defaultPrevented]).toEqual([key, false]);
      field.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, composed: true }));
    }

    expect(instance.open()).toBe(true);
  });
});
