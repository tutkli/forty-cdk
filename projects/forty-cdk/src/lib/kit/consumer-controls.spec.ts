import { Component, signal } from '@angular/core';

import {
  ForDropdownMenu as PublishedDropdownMenu,
  ForDropdownMenuTrigger as PublishedDropdownMenuTrigger,
} from 'forty-cdk/dropdown-menu';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import {
  ForMenuCheckboxItem,
  ForMenuContent,
  ForMenuItem,
  ForMenuSub,
  ForMenuSubTrigger,
} from 'forty-cdk/kit-menu';
import {
  ForSelect,
  ForSelectContent,
  ForSelectOption,
  ForSelectTrigger,
} from 'forty-cdk/kit-select';
import {
  ForCombobox,
  ForComboboxContent,
  ForComboboxInput,
  ForComboboxList,
  ForComboboxOption,
  ForComboboxTrigger,
} from 'forty-cdk/kit-combobox';
import {
  ForMenuCheckboxItem as PublishedMenuCheckboxItem,
  ForMenuContent as PublishedMenuContent,
  ForMenuItem as PublishedMenuItem,
  ForMenuSub as PublishedMenuSub,
  ForMenuSubTrigger as PublishedMenuSubTrigger,
} from 'forty-cdk/menu';
import {
  ForSelect as PublishedSelect,
  ForSelectContent as PublishedSelectContent,
  ForSelectOption as PublishedSelectOption,
  ForSelectTrigger as PublishedSelectTrigger,
} from 'forty-cdk/select';
import { pressKey } from 'forty-cdk/testing';

import { afterEachOverlayCleanup, renderHost, stubPopover } from '../../test-utils';

stubPopover();

const FIELDS = `
  <input class="field" />
  <textarea class="field"></textarea>
  <select class="field"><option>One</option></select>
  <div class="field" contenteditable="true" tabindex="0"></div>`;

const MENU = `
  <div forDropdownMenu [(open)]="open">
    <button id="trigger" forDropdownMenuTrigger>Options</button>
    @if (open()) {
      <div forMenuContent id="surface">
        ${FIELDS}
        <button id="apple" forMenuItem>Apple</button>
        <div id="check" forMenuCheckboxItem [(checked)]="checked">Wide</div>
        <div forMenuSub [(open)]="sub">
          <button id="more" forMenuSubTrigger>More</button>
          @if (sub()) {
            <div forMenuSubContent id="sub">
              <input id="sub-field" /><button id="sub-button">Clear</button>
              <button id="banana" forMenuItem>Banana</button>
            </div>
          }
        </div>
        <button id="last">Apply</button>
      </div>
    }
  </div>
  <button id="after">After</button>`;

const SELECT = `
  <div forSelect [(open)]="open" [(value)]="value">
    <button id="trigger" forSelectTrigger>Fruit</button>
    @if (open()) {
      <div forSelectContent id="surface">
        ${FIELDS}
        <button id="apple" forSelectOption value="apple">Apple</button>
        <button id="banana" forSelectOption value="banana">Banana</button>
        <button id="last">Apply</button>
      </div>
    }
  </div>
  <button id="after">After</button>`;

class State {
  readonly open = signal(false);
  readonly sub = signal(false);
  readonly checked = signal(false);
  readonly value = signal<readonly string[]>([]);
}

@Component({
  imports: [
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuCheckboxItem,
    ForMenuContent,
    ForMenuItem,
    ForMenuSub,
    ForMenuSubTrigger,
  ],
  template: MENU,
})
class MenuHost extends State {}

@Component({
  host: { 'data-version': 'published' },
  imports: [
    PublishedDropdownMenu,
    PublishedDropdownMenuTrigger,
    PublishedMenuCheckboxItem,
    PublishedMenuContent,
    PublishedMenuItem,
    PublishedMenuSub,
    PublishedMenuSubTrigger,
  ],
  template: MENU,
})
class PublishedMenuHost extends State {}

@Component({
  imports: [ForSelect, ForSelectContent, ForSelectOption, ForSelectTrigger],
  template: SELECT,
})
class SelectHost extends State {}

@Component({
  host: { 'data-version': 'published' },
  imports: [PublishedSelect, PublishedSelectContent, PublishedSelectOption, PublishedSelectTrigger],
  template: SELECT,
})
class PublishedSelectHost extends State {}

@Component({
  imports: [
    ForCombobox,
    ForComboboxContent,
    ForComboboxInput,
    ForComboboxList,
    ForComboboxOption,
    ForComboboxTrigger,
  ],
  template: `
    <div forCombobox [(open)]="open">
      <button id="trigger" forComboboxTrigger>Fruit</button>
      @if (open()) {
        <div forComboboxContent id="surface">
          <input id="query" forComboboxInput />
          <div forComboboxList ariaLabel="Fruits">
            <div id="apple" forComboboxOption value="apple">Apple</div>
          </div>
          <button id="last">Apply</button>
        </div>
      }
    </div>
    <button id="after">After</button>
  `,
})
class PickerHost extends State {}

const q = (selector: string): HTMLElement => document.querySelector<HTMLElement>(selector)!;
const press = (id: string, key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
  q(id).focus();
  return pressKey(q(id), key, init);
};

describe('kit: the controls of the consumer in a surface', () => {
  afterEachOverlayCleanup();

  for (const [name, Host] of [
    ['a menu', MenuHost],
    ['a published menu', PublishedMenuHost],
    ['a Select', SelectHost],
    ['a published Select', PublishedSelectHost],
  ] as const) {
    describe(`in ${name}`, () => {
      const render = async () => {
        const r = renderHost<State>(Host);
        r.instance.open.set(true);
        await r.flush();
        await r.flush();
        return r;
      };

      it('leaves its keys to a field', async () => {
        const { instance, flush } = await render();
        const fields = [...document.querySelectorAll<HTMLElement>('.field')];
        expect(fields).toHaveLength(4);
        for (const field of fields) {
          for (const key of ['a', ' ', 'ArrowDown', 'ArrowLeft', 'Home', 'End', 'Enter']) {
            field.focus();
            expect([key, pressKey(field, key).defaultPrevented]).toEqual([key, false]);
            await flush();
            expect(document.activeElement).toBe(field);
          }
        }
        expect(instance.open()).toBe(true);
        expect(instance.value()).toEqual([]);
      });

      it('leaves Tab to a control while there is another to go to', async () => {
        const { instance, flush } = await render();
        expect(press('.field', 'Tab').defaultPrevented).toBe(false);
        expect(press('#last', 'Tab', { shiftKey: true }).defaultPrevented).toBe(false);
        await flush();

        expect(instance.open()).toBe(true);
      });

      it('closes when Tab is pressed on an item', async () => {
        const { instance, flush } = await render();
        press('#apple', 'Tab');
        await flush();

        expect(instance.open()).toBe(false);
      });
    });
  }

  for (const [name, Host] of [
    ['a menu', MenuHost],
    ['a Select', SelectHost],
  ] as const) {
    it(`closes ${name} when Tab leaves it from the last control`, async () => {
      const { instance, flush } = renderHost<State>(Host);
      instance.open.set(true);
      await flush();
      press('#last', 'Tab');
      expect(document.activeElement?.id).toBe('trigger');
      await flush();

      expect(instance.open()).toBe(false);
    });
  }

  it('still finds an item by what is typed on another one', async () => {
    const { instance, flush } = renderHost(MenuHost);
    instance.open.set(true);
    await flush();
    press('#apple', 'm');

    expect(document.activeElement?.id).toBe('more');
  });

  it('checks an item with Space only on the item', async () => {
    const { instance, flush } = renderHost(MenuHost);
    instance.open.set(true);
    await flush();
    press('.field', ' ');
    expect(instance.checked()).toBe(false);
    press('#check', ' ');
    expect(instance.checked()).toBe(true);
  });

  describe('in a submenu', () => {
    const render = async () => {
      const r = renderHost(MenuHost);
      r.instance.open.set(true);
      await r.flush();
      r.instance.sub.set(true);
      await r.flush();
      return r;
    };

    it('leaves ArrowLeft to a field', async () => {
      const { instance, flush } = await render();
      expect(press('#sub-field', 'ArrowLeft').defaultPrevented).toBe(false);
      await flush();

      expect(instance.sub()).toBe(true);
    });

    it('goes to the next control with Tab, and closes every menu when there is none', async () => {
      const { instance, flush } = await render();
      expect(press('#sub-field', 'Tab').defaultPrevented).toBe(false);
      await flush();
      expect([instance.sub(), instance.open()]).toEqual([true, true]);

      press('#sub-button', 'Tab');
      expect(document.activeElement?.id).toBe('trigger');
      await flush();
      expect([instance.sub(), instance.open()]).toEqual([false, false]);
    });
  });

  it('leaves a picker open while Tab goes from its field to another control', async () => {
    const { instance, flush } = renderHost(PickerHost);
    instance.open.set(true);
    await flush();
    expect(press('#query', 'Tab').defaultPrevented).toBe(false);
    await flush();
    expect(instance.open()).toBe(true);

    press('#last', 'Tab');
    await flush();
    expect(instance.open()).toBe(false);
  });

  it('keeps moving through the options from the field of a picker', async () => {
    const { instance, flush } = renderHost(PickerHost);
    instance.open.set(true);
    await flush();

    expect(press('#query', 'ArrowDown').defaultPrevented).toBe(true);
    await flush();
    expect(q('#query').getAttribute('aria-activedescendant')).toBe('apple');
  });
});
