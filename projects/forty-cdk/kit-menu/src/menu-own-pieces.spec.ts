import { Component, computed, Directive, input, output, signal, viewChild } from '@angular/core';

import { host, item, ReplayedEvents, role, trigger } from 'forty-cdk/kit';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { pressKey } from 'forty-cdk/testing';

import { afterEachOverlayCleanup, flush, renderHost, stubPopover } from '../../src/test-utils';
import { ForMenu } from './menu';
import { ForMenuCheckboxItem } from './menu-checkbox-item';
import { ForMenuContent } from './menu-content';
import { FOR_MENU_CONTEXT, findMenu } from './menu-context';
import { ForMenuItem } from './menu-item';
import { type ForMenuCloseReason, type MenuPiece, type MenuRoot, placesMenu } from './menu-root';
import { ForMenuSub } from './menu-sub';
import { ForMenuSubTrigger } from './menu-sub-trigger';

stubPopover();

@Directive({
  selector: '[ownItem]',
  host: { '[attr.data-highlighted]': 'highlighted() ? "" : null' },
})
class OwnItem {
  readonly #self = host();
  readonly #menu = findMenu()!;
  readonly name = input.required<string>({ alias: 'ownItem' });
  readonly checkable = input(false);
  readonly off = input(false);
  readonly pressed = output<boolean>();
  readonly highlighted = computed(() => this.#menu.isHighlighted(this.#self));

  constructor() {
    const { checkable } = this;
    const piece: MenuPiece = {
      get checkable() {
        return checkable();
      },
      press: (stay) => {
        this.pressed.emit(stay);
        if (!stay) {
          this.#menu.popup.hide('select');
        }
      },
    };
    role('menuitem', {});
    item(this.#menu.options, {
      value: () => piece,
      text: () => this.name(),
      disabled: () => this.off(),
    });
  }
}

@Directive({ selector: 'button[ownTrigger]', hostDirectives: [ReplayedEvents] })
class OwnTrigger {
  readonly menu = input.required<MenuRoot>({ alias: 'ownTrigger' });

  constructor() {
    const self = host();
    trigger(() => this.menu().popup, { has: 'menu' });
    placesMenu(self, () => ({ side: 'right' }));
    self.on('click', (event) => {
      const menu = this.menu();
      if (menu.open()) {
        menu.popup.hide('press', event);
      } else {
        menu.enter('first', event.detail > 0, { event, trigger: self });
      }
    });
  }
}

@Component({
  imports: [ForMenu, ForMenuContent, ForMenuItem, OwnItem, OwnTrigger],
  template: `
    <button id="trigger" [ownTrigger]="menu">Colours</button>
    <div forMenu #menu="forMenu" [(open)]="open">
      @if (open()) {
        <div forMenuContent>
          <button id="library" forMenuItem>Library</button>
          <div id="off" ownItem="Grey" [off]="true"></div>
          <div id="red" ownItem="Red" (pressed)="presses.push($event)"></div>
          <div id="blue" ownItem="Blue" [checkable]="true" (pressed)="presses.push($event)"></div>
        </div>
      }
    </div>
  `,
})
class OwnPiecesHost {
  readonly open = signal(false);
  readonly menu = viewChild.required(ForMenu);
  readonly presses: boolean[] = [];
}

const el = (id: string): HTMLElement => document.getElementById(id)!;

async function opened() {
  const r = renderHost(OwnPiecesHost);
  el('trigger').click();
  await flush(r.fixture);
  return r;
}

describe('pieces of your own in a menu', () => {
  afterEachOverlayCleanup();

  it('a trigger opens the menu on its first item, names it and closes it', async () => {
    const r = await opened();
    const surface = document.querySelector('[forMenuContent]')!;

    expect(document.activeElement).toBe(el('library'));
    expect(el('trigger').getAttribute('aria-haspopup')).toBe('menu');
    expect(el('trigger').getAttribute('aria-expanded')).toBe('true');
    expect(surface.getAttribute('aria-labelledby')).toBe('trigger');

    el('trigger').click();
    await flush(r.fixture);

    expect(r.instance.open()).toBe(false);
    expect(r.instance.menu().popup.closedBy()).toBe('press');
  });

  it('the arrows and typing reach an item, and skip a disabled one', async () => {
    const r = await opened();

    pressKey(el('library'), 'ArrowDown');
    await flush(r.fixture);
    expect(document.activeElement).toBe(el('red'));
    expect(el('red').getAttribute('data-highlighted')).toBe('');

    pressKey(el('red'), 'b');
    await flush(r.fixture);
    expect(document.activeElement).toBe(el('blue'));
    expect(el('red').hasAttribute('data-highlighted')).toBe(false);
  });

  it('Enter presses an item, which closes the menu and gives focus back to the trigger', async () => {
    const r = await opened();

    el('red').focus();
    pressKey(el('red'), 'Enter');
    await flush(r.fixture);

    expect(r.instance.presses).toEqual([false]);
    expect(r.instance.menu().popup.closedBy()).toBe('select');
    expect(document.activeElement).toBe(el('trigger'));
  });

  it('Space leaves the menu open on an item that can be checked, and only there', async () => {
    const r = await opened();

    el('blue').focus();
    pressKey(el('blue'), ' ');
    await flush(r.fixture);
    expect(r.instance.presses).toEqual([true]);
    expect(r.instance.open()).toBe(true);

    el('red').focus();
    pressKey(el('red'), ' ');
    el('red').dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
    await flush(r.fixture);
    expect(r.instance.presses).toEqual([true, false]);
    expect(r.instance.open()).toBe(false);
  });
});

@Directive({ selector: '[busyItem]' })
class BusyItem extends ForMenuItem {
  readonly press = 'press';
  readonly check = 'check';
  readonly self = 'self';
  readonly menu = 'menu';
  readonly checkable = 'yes';
}

@Directive({ selector: '[busyCheckbox]' })
class BusyCheckbox extends ForMenuCheckboxItem {
  readonly press = 'press';
  readonly check = 'check';
  readonly checkable = false;
}

@Directive({ selector: '[busySubTrigger]' })
class BusySubTrigger extends ForMenuSubTrigger {
  readonly press = 'press';
}

@Directive({
  selector: '[busySub]',
  exportAs: 'busySub',
  providers: [{ provide: FOR_MENU_CONTEXT, useExisting: BusySub }],
})
class BusySub extends ForMenuSub {
  readonly hover = 'hover';
  readonly claim = 'claim';
  readonly inside = 'inside';
}

@Directive({
  selector: '[busyMenu]',
  providers: [{ provide: FOR_MENU_CONTEXT, useExisting: BusyMenu }],
})
class BusyMenu extends ForDropdownMenu {
  readonly light = 'light';
  readonly press = 'press';
  readonly claim = 'claim';
  readonly inside = 'inside';
  readonly collapse = 'collapse';
  readonly across = 'across';
  readonly owner = 'owner';
  readonly initialFocus = 'initialFocus';
  readonly restoresFocus = 'restoresFocus';
  readonly hovers = 'hovers';
}

@Component({
  imports: [
    BusyCheckbox,
    BusyItem,
    BusyMenu,
    BusySub,
    BusySubTrigger,
    ForDropdownMenuTrigger,
    ForMenuContent,
  ],
  template: `
    <div busyMenu [(open)]="open">
      <button id="trigger" forDropdownMenuTrigger>Options</button>
      @if (open()) {
        <div forMenuContent>
          <button id="item" busyItem (activate)="activated.set(true)">Item</button>
          <button id="checkbox" busyCheckbox [(checked)]="checked">Checkbox</button>
          <div busySub #sub="busySub">
            <button id="more" busySubTrigger>More</button>
            @if (sub.open()) {
              <div forMenuSubContent>
                <button id="inner" busyItem>Inner</button>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
class BusyHost {
  readonly open = signal(false);
  readonly checked = signal(false);
  readonly activated = signal(false);
  readonly sub = viewChild(BusySub);
}

describe('subclasses with members of their own', () => {
  afterEachOverlayCleanup();

  async function busy() {
    const r = renderHost(BusyHost);
    el('trigger').click();
    await flush(r.fixture);
    return r;
  }

  it('open, press an item and give focus back', async () => {
    const r = await busy();
    expect(document.activeElement).toBe(el('item'));

    el('item').click();
    await flush(r.fixture);

    expect(r.instance.activated()).toBe(true);
    expect(r.instance.open()).toBe(false);
    expect(document.activeElement).toBe(el('trigger'));
  });

  it('check with Space without closing', async () => {
    const r = await busy();

    el('checkbox').focus();
    pressKey(el('checkbox'), ' ');
    await flush(r.fixture);

    expect(r.instance.checked()).toBe(true);
    expect(r.instance.open()).toBe(true);
  });

  it('open a submenu and close it with the menu above', async () => {
    const r = await busy();

    el('more').focus();
    pressKey(el('more'), 'ArrowRight');
    await flush(r.fixture);
    expect(document.activeElement).toBe(el('inner'));

    pressKey(el('inner'), 'ArrowLeft');
    await flush(r.fixture);
    const reason: ForMenuCloseReason | null = r.instance.sub()!.popup.closedBy();
    expect(reason).toBe('back');
    expect(document.activeElement).toBe(el('more'));
  });
});
