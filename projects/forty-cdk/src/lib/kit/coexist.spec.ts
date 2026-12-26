import { Component, Directive, signal } from '@angular/core';
import { ForPopover, ForPopoverContent, ForPopoverTrigger } from 'forty-cdk/popover';
import { ForDialog } from 'forty-cdk/dialog';
import {
  ForDropdownMenu as PublishedDropdownMenu,
  ForDropdownMenuTrigger as PublishedDropdownMenuTrigger,
} from 'forty-cdk/dropdown-menu';
import {
  ForMenuContent as PublishedMenuContent,
  ForMenuItem as PublishedMenuItem,
} from 'forty-cdk/menu';
import { pressKey } from 'forty-cdk/testing';
import { ForTooltip, ForTooltipContent, ForTooltipTrigger } from 'forty-cdk/tooltip';
import { afterEachOverlayCleanup, flush, renderHost, stubPopover } from '../../test-utils';
import {
  ForCombobox,
  ForComboboxContent,
  ForComboboxInput,
  ForComboboxList,
  ForComboboxOption,
  ForComboboxTrigger,
} from 'forty-cdk/kit-combobox';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';
import {
  ForSelect,
  ForSelectContent,
  ForSelectOption,
  ForSelectTrigger,
} from 'forty-cdk/kit-select';

@Component({
  imports: [
    ForPopover,
    ForPopoverContent,
    ForPopoverTrigger,
    ForSelect,
    ForSelectContent,
    ForSelectOption,
    ForSelectTrigger,
  ],
  template: `<div forSelect [(open)]="open">
    <button forSelectTrigger>t</button>
    @if (open()) {
      <div forSelectContent>
        <button forSelectOption value="a">a</button>
        <div forPopover [(open)]="pop">
          <button forPopoverTrigger>p</button>
          @if (pop()) {
            <div forPopoverContent><button id="in">in</button></div>
          }
        </div>
      </div>
    }
  </div>`,
})
class A {
  readonly open = signal(true);
  readonly pop = signal(false);
}
@Component({
  imports: [ForDialog, ForSelect, ForSelectContent, ForSelectOption, ForSelectTrigger],
  template: `<main id="page">page</main>
    @if (dialog()) {
      <div forDialog><button>x</button></div>
    }
    <div forSelect modal [(open)]="open">
      <button forSelectTrigger>t</button>
      @if (open()) {
        <div forSelectContent><button forSelectOption value="a">a</button></div>
      }
    </div>`,
})
class B {
  readonly open = signal(false);
  readonly dialog = signal(true);
}

describe('kit: beside the published overlays', () => {
  stubPopover();
  afterEachOverlayCleanup();

  it('takes to the top layer a published overlay opened from a surface', async () => {
    const { fixture, instance, el } = renderHost(A);
    await flush(fixture);
    instance.pop.set(true);
    await flush(fixture);
    const inFront = document.querySelector('[forPopoverContent]')!;

    expect(el.contains(inFront)).toBe(false);
    expect(inFront.getAttribute('popover')).toBe('manual');
  });

  it('leaves alone a published overlay when no surface is open', async () => {
    await flush(renderHost(B).fixture);

    expect(document.querySelector('[forDialog]')!.hasAttribute('popover')).toBe(false);
  });

  it('keeps a surface open while the user is in a published overlay opened from it', async () => {
    const r = renderHost(A);
    await flush(r.fixture);
    await flush(r.fixture);
    r.instance.pop.set(true);
    await flush(r.fixture);
    await flush(r.fixture);
    const b = document.getElementById('in')!;
    b.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, cancelable: true, composed: true }),
    );
    await flush(r.fixture);
    expect(
      JSON.stringify([!!b.closest('[forSelectContent]'), r.instance.open(), r.instance.pop()]),
    ).toBe('[false,true,true]');
    b.focus();
    b.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await flush(r.fixture);
    expect([r.instance.open(), r.instance.pop()]).toEqual([true, false]);
    document.body.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, cancelable: true }),
    );
    await flush(r.fixture);
    expect(r.instance.open()).toBe(false);
  });
  it('gives the page back when it closes after a published dialog under it', async () => {
    const r = renderHost(B);
    await flush(r.fixture);
    r.instance.open.set(true);
    await flush(r.fixture);
    await flush(r.fixture);
    const state = () => [
      document.querySelectorAll('[inert]').length,
      document.body.style.overflow + '/' + document.documentElement.style.overflow,
    ];
    const both = state();
    r.instance.dialog.set(false);
    await flush(r.fixture);
    const one = state();
    r.instance.open.set(false);
    await flush(r.fixture);
    await flush(r.fixture);
    expect(JSON.stringify([both, one, state()])).toBe('[[4,"hidden/"],[2,"hidden/"],[0,"/"]]');
  });
});

const MENU = `
  <p id="page">page</p>
  <span forPopover [(open)]="popover" [lightDismiss]="lightDismiss()">
    <button forPopoverTrigger>p</button>
    @if (popover()) {
      <div forPopoverContent id="popover"><button>in</button></div>
    }
  </span>
  <div forDropdownMenu [(open)]="menu" [returnFocus]="!popover()">
    <button forDropdownMenuTrigger>t</button>
    @if (menu()) {
      <div forMenuContent>
        <button forMenuItem id="item">i</button>
        <span forTooltip [(open)]="tooltip">
          <span forTooltipTrigger>x</span>
          @if (tooltip()) {
            <div forTooltipContent id="tooltip">tip</div>
          }
        </span>
      </div>
    }
  </div>
  @if (dialog()) {
    <div forDialog ariaLabel="d" id="dialog" (dismiss)="dialog.set(false)">
      <button id="in-dialog">x</button>
      <div forDropdownMenu [(open)]="inner">
        <button forDropdownMenuTrigger>t</button>
        @if (inner()) {
          <div forMenuContent id="inner"><button forMenuItem>i</button></div>
        }
      </div>
    </div>
  }
`;

const OVERLAYS = [
  ForDialog,
  ForPopover,
  ForPopoverContent,
  ForPopoverTrigger,
  ForTooltip,
  ForTooltipContent,
  ForTooltipTrigger,
];

@Directive()
abstract class MenuHost {
  readonly menu = signal(false);
  readonly inner = signal(false);
  readonly tooltip = signal(false);
  readonly dialog = signal(false);
  readonly popover = signal(false);
  readonly lightDismiss = signal<'topmost' | 'stack'>('topmost');
}

@Component({
  imports: [
    ...OVERLAYS,
    PublishedDropdownMenu,
    PublishedDropdownMenuTrigger,
    PublishedMenuContent,
    PublishedMenuItem,
  ],
  template: MENU,
})
class PublishedMenuHost extends MenuHost {}

@Component({
  imports: [...OVERLAYS, ForDropdownMenu, ForDropdownMenuTrigger, ForMenuContent, ForMenuItem],
  host: { 'data-host': 'kit' },
  template: MENU,
})
class KitMenuHost extends MenuHost {}

describe.each([
  { which: 'published', Host: PublishedMenuHost },
  { which: 'kit', Host: KitMenuHost },
])('kit: what is outside a menu beside a published overlay ($which)', ({ Host }) => {
  stubPopover();
  afterEachOverlayCleanup();

  async function render(...open: ('menu' | 'inner' | 'tooltip' | 'dialog' | 'popover')[]) {
    const { fixture, instance } = renderHost<MenuHost>(Host);
    const settle = async () => {
      await flush(fixture);
      await flush(fixture);
    };
    await settle();
    for (const name of open) {
      instance[name].set(true);
      await settle();
    }
    const press = async (id: string) => {
      const init = { bubbles: true, cancelable: true, composed: true };
      document.getElementById(id)!.dispatchEvent(new PointerEvent('pointerdown', init));
      await settle();
    };
    return { instance, press, settle };
  }

  it('leaves the menu open when the application opens a dialog from it', async () => {
    const { instance, press } = await render('menu', 'dialog');
    expect(document.getElementById('dialog')!.contains(document.activeElement)).toBe(true);
    expect(instance.menu()).toBe(true);

    await press('in-dialog');
    expect([instance.menu(), instance.dialog()]).toEqual([true, true]);
  });

  it('gives a press outside to the dialog, and focus back to the menu when it closes', async () => {
    const { instance, press } = await render('menu', 'dialog');

    await press('page');
    expect([instance.menu(), instance.dialog()]).toEqual([true, false]);
    expect(document.activeElement).toBe(document.getElementById('item'));

    await press('page');
    expect(instance.menu()).toBe(false);
  });

  it('gives Escape to the dialog, then to the menu', async () => {
    const { instance, settle } = await render('menu', 'dialog');

    pressKey(document.activeElement!, 'Escape');
    await settle();
    expect([instance.menu(), instance.dialog()]).toEqual([true, false]);

    pressKey(document.activeElement!, 'Escape');
    await settle();
    expect(instance.menu()).toBe(false);
  });

  it('takes a press in a tooltip opened from the menu as its own', async () => {
    const { instance, press } = await render('menu', 'tooltip');

    await press('tooltip');
    expect(instance.menu()).toBe(true);

    await press('page');
    expect(instance.menu()).toBe(false);
  });

  it('closes only the menu when the press is outside the dialog it is in', async () => {
    const { instance, press } = await render('dialog', 'inner');

    await press('page');
    expect([instance.dialog(), instance.inner()]).toEqual([true, false]);

    await press('page');
    expect(instance.dialog()).toBe(false);
  });

  it('leaves open a popover the application opens the menu over', async () => {
    const { instance, press, settle } = await render('popover', 'menu');
    expect([instance.popover(), instance.menu()]).toEqual([true, true]);
    await press('item');
    expect([instance.popover(), instance.menu()]).toEqual([true, true]);

    pressKey(document.activeElement!, 'Escape');
    await settle();
    expect([instance.popover(), instance.menu()]).toEqual([true, false]);
  });

  it.each([
    { lightDismiss: 'topmost' as const, stays: true },
    { lightDismiss: 'stack' as const, stays: false },
  ])('a press outside both leaves the popover open: $stays, with $lightDismiss', async (given) => {
    const { instance, press, settle } = await render('popover', 'menu');
    instance.lightDismiss.set(given.lightDismiss);
    await settle();

    await press('page');
    expect([instance.popover(), instance.menu()]).toEqual([given.stays, false]);
  });
});

@Component({
  imports: [
    ForCombobox,
    ForComboboxContent,
    ForComboboxInput,
    ForComboboxList,
    ForComboboxOption,
    ForComboboxTrigger,
    ForPopover,
    ForPopoverContent,
    ForPopoverTrigger,
  ],
  template: `<div forPopover [(open)]="popover">
    <button forPopoverTrigger>p</button>
    @if (popover()) {
      <div forPopoverContent>
        <div forCombobox [(open)]="open">
          <button forComboboxTrigger id="picker">t</button>
          @if (open()) {
            <div forComboboxContent>
              <input forComboboxInput aria-label="Search" />
              <div forComboboxList><div forComboboxOption value="a">a</div></div>
            </div>
          }
        </div>
      </div>
    }
  </div>`,
})
class PickerInPopover {
  readonly popover = signal(true);
  readonly open = signal(false);
}

describe('kit: a picker in a published popover', () => {
  stubPopover();
  afterEachOverlayCleanup();

  it('closes only itself with Tab, which goes on from its trigger', async () => {
    const { fixture, instance } = renderHost(PickerInPopover);
    await flush(fixture);
    const picker = document.querySelector<HTMLElement>('#picker')!;
    picker.click();
    await flush(fixture);
    const search = document.querySelector<HTMLElement>('[forComboboxInput]')!;
    expect(document.activeElement).toBe(search);

    const event = pressKey(search, 'Tab');
    await flush(fixture);

    expect(instance.open()).toBe(false);
    expect(instance.popover()).toBe(true);
    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(picker);
  });
});
