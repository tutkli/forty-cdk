import { Component, signal, type Type, viewChild, ViewEncapsulation } from '@angular/core';

import {
  ForCombobox as PublishedCombobox,
  ForComboboxContent as PublishedComboboxContent,
  ForComboboxInput as PublishedComboboxInput,
  ForComboboxOption as PublishedComboboxOption,
  ForComboboxTrigger as PublishedComboboxTrigger,
} from 'forty-cdk/combobox';
import {
  ForDropdownMenu as PublishedDropdownMenu,
  ForDropdownMenuTrigger as PublishedDropdownMenuTrigger,
} from 'forty-cdk/dropdown-menu';
import {
  ForCombobox,
  ForComboboxContent,
  ForComboboxInput,
  ForComboboxOption,
  ForComboboxTrigger,
} from 'forty-cdk/kit-combobox';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent, ForMenuItem, ForMenuSub, ForMenuSubTrigger } from 'forty-cdk/kit-menu';
import {
  ForSelect,
  ForSelectContent,
  ForSelectOption,
  ForSelectTrigger,
} from 'forty-cdk/kit-select';
import {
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
import type { VetoableNativeEvent } from 'forty-cdk/shared';
import { pressKey } from 'forty-cdk/testing';

import { afterEachOverlayCleanup, pointerDownOn, renderHost, stubPopover } from '../../test-utils';

stubPopover();

@Component({
  selector: 'shadow-box',
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `<button type="button">Inner</button>`,
})
class ShadowBox {}

const LISTENERS = `
  [returnFocus]="returnFocus()"
  (pointerDownOutside)="hear('pointerDownOutside', $event)"
  (focusOutside)="hear('focusOutside', $event)"
  (interactOutside)="hear('interactOutside', $event)"
  (autoFocusOnClose)="log.push('autoFocusOnClose')"`;
const AROUND = `
  <p id="outside">Outside</p><shadow-box id="far" /><iframe id="frame" title="Page"></iframe>`;
const WITHIN = `<shadow-box id="near" /><iframe id="inner-frame" title="Help"></iframe>`;

const MENU = `
  <div forDropdownMenu [(open)]="open" ${LISTENERS}>
    <button id="trigger" forDropdownMenuTrigger>Options</button>
    @if (open()) {
      <div forMenuContent id="surface"><button id="item" forMenuItem>Apple</button>${WITHIN}</div>
    }
  </div>${AROUND}`;
const SELECT = `
  <div forSelect [(open)]="open" ${LISTENERS}>
    <button id="trigger" forSelectTrigger>Fruit</button>
    @if (open()) {
      <div forSelectContent id="surface">
        <button id="item" forSelectOption value="a">Apple</button>${WITHIN}
      </div>
    }
  </div>${AROUND}`;
const COMBOBOX = `
  <div forCombobox [(open)]="open" ${LISTENERS}>
    <input id="trigger" forComboboxInput />
    @if (open()) {
      <div forComboboxContent id="surface">
        <div id="item" forComboboxOption value="a">Apple</div>${WITHIN}
      </div>
    }
  </div>${AROUND}`;

const PICKER = `
  <div forCombobox [(open)]="open" ${LISTENERS}>
    <button id="trigger" forComboboxTrigger>Fruit</button>
    @if (open()) {
      <div forComboboxContent id="surface">
        <input forComboboxInput /><div id="item" forComboboxOption value="a">Apple</div>${WITHIN}
      </div>
    }
  </div>${AROUND}`;

class State {
  readonly open = signal(false);
  readonly returnFocus = signal(true);
  readonly log: string[] = [];
  hear(name: string, event: unknown): void {
    const detail = event as { readonly originalEvent?: Event; readonly event?: Event };
    this.log.push(`${name}:${(detail.originalEvent ?? detail.event ?? (event as Event)).type}`);
  }
}

@Component({
  imports: [ForDropdownMenu, ForDropdownMenuTrigger, ForMenuContent, ForMenuItem, ShadowBox],
  template: MENU,
})
class MenuHost extends State {}

@Component({
  host: { 'data-version': 'published' },
  imports: [
    PublishedDropdownMenu,
    PublishedDropdownMenuTrigger,
    PublishedMenuContent,
    PublishedMenuItem,
    ShadowBox,
  ],
  template: MENU,
})
class PublishedMenuHost extends State {}

@Component({
  imports: [ForSelect, ForSelectContent, ForSelectOption, ForSelectTrigger, ShadowBox],
  template: SELECT,
})
class SelectHost extends State {}

@Component({
  host: { 'data-version': 'published' },
  imports: [
    PublishedSelect,
    PublishedSelectContent,
    PublishedSelectOption,
    PublishedSelectTrigger,
    ShadowBox,
  ],
  template: SELECT,
})
class PublishedSelectHost extends State {}

@Component({
  imports: [ForCombobox, ForComboboxContent, ForComboboxInput, ForComboboxOption, ShadowBox],
  template: COMBOBOX,
})
class ComboboxHost extends State {}

@Component({
  host: { 'data-version': 'published' },
  imports: [
    PublishedCombobox,
    PublishedComboboxContent,
    PublishedComboboxInput,
    PublishedComboboxOption,
    ShadowBox,
  ],
  template: COMBOBOX,
})
class PublishedComboboxHost extends State {}

@Component({
  imports: [
    ForCombobox,
    ForComboboxContent,
    ForComboboxInput,
    ForComboboxOption,
    ForComboboxTrigger,
    ShadowBox,
  ],
  template: PICKER,
})
class PickerHost extends State {}

@Component({
  host: { 'data-version': 'published' },
  imports: [
    PublishedCombobox,
    PublishedComboboxContent,
    PublishedComboboxInput,
    PublishedComboboxOption,
    PublishedComboboxTrigger,
    ShadowBox,
  ],
  template: PICKER,
})
class PublishedPickerHost extends State {}

const q = (selector: string): HTMLElement => document.querySelector<HTMLElement>(selector)!;
const inner = (id: string): HTMLElement => q(id).shadowRoot!.querySelector('button')!;

function pressInner(id: string): void {
  const init = { bubbles: true, cancelable: true, composed: true };
  inner(id).dispatchEvent(new PointerEvent('pointerdown', init));
  inner(id).dispatchEvent(new FocusEvent('focusin', init));
}

function pressFrame(id: string): void {
  const active = vi.spyOn(document, 'activeElement', 'get').mockReturnValue(q(id));
  window.dispatchEvent(new FocusEvent('blur'));
  active.mockRestore();
}

const FAMILIES: readonly (readonly [string, Type<State>])[] = [
  ['a menu', MenuHost],
  ['a published menu', PublishedMenuHost],
  ['a Select', SelectHost],
  ['a published Select', PublishedSelectHost],
  ['a Combobox', ComboboxHost],
  ['a published Combobox', PublishedComboboxHost],
  ['a picker', PickerHost],
  ['a published picker', PublishedPickerHost],
];

describe('kit: what is outside a surface', () => {
  afterEachOverlayCleanup();

  for (const [name, Host] of FAMILIES) {
    describe(`of ${name}`, () => {
      const render = async (returnFocus = true) => {
        const r = renderHost(Host);
        r.instance.returnFocus.set(returnFocus);
        q('#trigger').focus();
        r.instance.open.set(true);
        await r.flush();
        await r.flush();
        r.instance.log.length = 0;
        return r;
      };

      it('is not what a web component in it shows', async () => {
        const { instance, flush } = await render();
        pressInner('#near');
        await flush();

        expect(instance.open()).toBe(true);
        expect(instance.log).toEqual([]);
      });

      it('is what a web component beside it shows', async () => {
        const { instance, flush } = await render();
        pressInner('#far');
        await flush();

        expect(instance.open()).toBe(false);
      });

      it('is a frame of the page, where a press only takes focus from the window', async () => {
        const { instance, flush } = await render();
        pressFrame('#frame');
        await flush();

        expect(instance.open()).toBe(false);
        expect(instance.log.filter((entry) => !entry.startsWith('auto'))).toEqual([
          'focusOutside:blur',
          'interactOutside:blur',
        ]);
      });

      it('is not a frame in it', async () => {
        const { instance, flush } = await render();
        pressFrame('#inner-frame');
        await flush();

        expect(instance.open()).toBe(true);
        expect(instance.log).toEqual([]);
      });

      it('is not another window', async () => {
        const { instance, flush } = await render();
        window.dispatchEvent(new FocusEvent('blur'));
        await flush();

        expect(instance.open()).toBe(true);
      });

      if (name.endsWith('Combobox')) {
        return;
      }

      for (const returnFocus of [true, false]) {
        it(`says that it closes with [returnFocus]="${returnFocus}"`, async () => {
          const { instance, flush } = await render(returnFocus);
          pressKey(document.activeElement!, 'Escape');
          await flush();
          await flush();

          expect(instance.open()).toBe(false);
          expect(instance.log).toEqual(['autoFocusOnClose']);
        });
      }

      it('says that it closes when an item is pressed', async () => {
        const { instance, flush } = await render(false);
        q('#item').click();
        await flush();
        await flush();

        expect(instance.open()).toBe(false);
        expect(instance.log).toEqual(['autoFocusOnClose']);
      });
    });
  }
});

const CHAIN = `
  <div forDropdownMenu [(open)]="open" (autoFocusOnClose)="log.push('root')">
    <button id="trigger" forDropdownMenuTrigger>Options</button>
    @if (open()) {
      <div forMenuContent>
        <button id="apple" forMenuItem>Apple</button>
        <div forMenuSub [(open)]="sub" (autoFocusOnClose)="log.push('sub')">
          <button id="more" forMenuSubTrigger>More</button>
          @if (sub()) {
            <div forMenuSubContent>
              <button id="banana" forMenuItem>Banana</button><shadow-box id="near" />
            </div>
          }
        </div>
      </div>
    }
  </div><p id="outside">Outside</p>`;

class ChainState {
  readonly open = signal(false);
  readonly sub = signal(false);
  readonly log: string[] = [];
}

@Component({
  imports: [
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
    ForMenuSub,
    ForMenuSubTrigger,
    ShadowBox,
  ],
  template: CHAIN,
})
class ChainHost extends ChainState {}

@Component({
  host: { 'data-version': 'published' },
  imports: [
    PublishedDropdownMenu,
    PublishedDropdownMenuTrigger,
    PublishedMenuContent,
    PublishedMenuItem,
    PublishedMenuSub,
    PublishedMenuSubTrigger,
    ShadowBox,
  ],
  template: CHAIN,
})
class PublishedChainHost extends ChainState {}

for (const [name, Host] of [
  ['a menu', ChainHost],
  ['a published menu', PublishedChainHost],
] as const) {
  describe(`kit: a submenu of ${name}`, () => {
    afterEachOverlayCleanup();

    const render = async () => {
      const r = renderHost<ChainState>(Host);
      q('#trigger').click();
      await r.flush();
      q('#more').focus();
      pressKey(q('#more'), 'ArrowRight');
      await r.flush();
      expect(document.activeElement?.id).toBe('banana');
      return r;
    };

    it('says that every menu closes when one of its items is chosen', async () => {
      const { instance, flush } = await render();
      q('#banana').click();
      await flush();
      await flush();

      expect([...instance.log].sort()).toEqual(['root', 'sub']);
      expect(document.activeElement?.id).toBe('trigger');
    });

    it('says that it closes with Escape, and only it', async () => {
      const { instance, flush } = await render();
      pressKey(q('#banana'), 'Escape');
      await flush();
      await flush();

      expect(instance.log).toEqual(['sub']);
      expect(instance.open()).toBe(true);
    });

    it('stays open with every menu while the user presses a web component in it', async () => {
      const { instance, flush } = await render();
      pressInner('#near');
      await flush();

      expect([instance.open(), instance.sub()]).toEqual([true, true]);
    });

    it('closes with every menu on a press outside', async () => {
      const { instance, flush } = await render();
      pointerDownOn(q('#outside'));
      await flush();
      await flush();

      expect([instance.open(), instance.sub()]).toEqual([false, false]);
      expect(instance.log).toEqual([]);
    });
  });
}

const BOX = `
  <div forDropdownMenu [(open)]="open" (pointerDownOutside)="press($event)">
    <button class="trigger" forDropdownMenuTrigger>Options</button>
    @if (open()) {
      <div forMenuContent><button class="item" forMenuItem>Apple</button></div>
    }
  </div>`;

class Box {
  readonly open = signal(false);
  readonly keep = signal(false);
  presses = 0;
  press(event: VetoableNativeEvent<PointerEvent>): void {
    this.presses++;
    if (this.keep()) {
      event.preventDefault();
    }
  }
}

@Component({
  selector: 'menu-box',
  exportAs: 'box',
  imports: [ForDropdownMenu, ForDropdownMenuTrigger, ForMenuContent, ForMenuItem],
  template: BOX,
})
class MenuBox extends Box {}

@Component({
  selector: 'published-menu-box',
  exportAs: 'box',
  imports: [
    PublishedDropdownMenu,
    PublishedDropdownMenuTrigger,
    PublishedMenuContent,
    PublishedMenuItem,
  ],
  template: BOX,
})
class PublishedMenuBox extends Box {}

@Component({
  imports: [MenuBox, PublishedMenuBox],
  template: `
    <menu-box #one="box" /><menu-box #two="box" />
    <published-menu-box #three="box" /><published-menu-box #four="box" />
    <label><b id="label">Name</b><input id="field" /></label>
    <button id="outside"><b id="text">Outside</b></button>
    <button id="other">Other</button>
  `,
})
class BoxesHost {
  readonly one = viewChild.required<Box>('one');
  readonly two = viewChild.required<Box>('two');
  readonly three = viewChild.required<Box>('three');
  readonly four = viewChild.required<Box>('four');
}

describe('kit: two surfaces with nothing in common', () => {
  afterEachOverlayCleanup();

  for (const [name, under, over] of [
    ['of the kit', 'one', 'two'],
    ['of the kit, the first one last', 'two', 'one'],
    ['a published one and one of the kit over it', 'three', 'two'],
    ['one of the kit and a published one over it', 'one', 'four'],
    ['published', 'three', 'four'],
  ] as const) {
    describe(name, () => {
      const render = async () => {
        const { instance, flush } = renderHost(BoxesHost);
        await flush();
        const [below, above] = [instance[under](), instance[over]()];
        for (const box of [below, above]) {
          box.open.set(true);
          await flush();
          await flush();
        }
        const state = (): boolean[] => [below.open(), above.open()];
        expect(state()).toEqual([true, true]);
        return { below, above, state, flush };
      };

      it('closes one for each press', async () => {
        const { below, state, flush } = await render();
        pointerDownOn(q('#outside'));
        await flush();
        expect(state()).toEqual([true, false]);
        expect(below.presses).toBe(0);

        pointerDownOn(q('#outside'));
        await flush();
        expect(state()).toEqual([false, false]);
      });

      it('leaves the one under it open while the application keeps the one over it', async () => {
        const { below, above, state, flush } = await render();
        above.keep.set(true);
        pointerDownOn(q('#outside'));
        await flush();

        expect(state()).toEqual([true, true]);
        expect(below.presses).toBe(0);
      });

      it('closes one when focus goes to the page', async () => {
        const { state, flush } = await render();
        q('#other').focus();
        await flush();

        expect(state()).toEqual([true, false]);
      });

      it('closes the one over the other with Escape', async () => {
        const { state } = await render();
        pressKey(document.activeElement!, 'Escape');

        expect(state()).toEqual([true, false]);
      });

      it('leaves the one under it open when Tab goes out of the one over it', async () => {
        const { state, flush } = await render();
        pressKey(document.activeElement!, 'Tab');
        q('#other').focus();
        await flush();
        expect(state()).toEqual([true, false]);

        q('#outside').focus();
        await flush();
        expect(state()).toEqual([false, false]);
      });

      for (const [target, pressed, focused, late] of [
        ['a button', '#text', '#outside', false],
        ['a label', '#label', '#field', false],
        ['a label, on release', '#label', '#field', true],
      ] as const) {
        if (late && under.startsWith('t')) {
          continue;
        }
        it(`closes one when a press on ${target} also takes focus there`, async () => {
          const { state, flush } = await render();
          pointerDownOn(q(pressed));
          if (late) {
            await flush();
            await flush();
          }
          q(focused).focus();
          await flush();
          expect(state()).toEqual([true, false]);

          q('#other').focus();
          await flush();
          expect(state()).toEqual([false, false]);
        });
      }
    });
  }
});
