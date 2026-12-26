import { Component, Directive, signal } from '@angular/core';
import {
  ForContextMenu as PublishedContextMenu,
  ForContextMenuTrigger as PublishedContextMenuTrigger,
} from 'forty-cdk/context-menu';
import { ForDraggable } from 'forty-cdk/drag-drop';
import {
  ForDropdownMenu as PublishedDropdownMenu,
  ForDropdownMenuTrigger as PublishedDropdownMenuTrigger,
} from 'forty-cdk/dropdown-menu';
import {
  ForMenuContent as PublishedMenuContent,
  ForMenuItem as PublishedMenuItem,
} from 'forty-cdk/menu';
import {
  ForTable,
  ForTableCell,
  ForTableColumnReorder,
  ForTableHeaderCell,
  ForTableHeaderRow,
  ForTableRow,
  ForTableSortHeader,
} from 'forty-cdk/table';
import { installObserverPolyfills, pointerEvent, pressKey } from 'forty-cdk/testing';
import { afterEachOverlayCleanup, flush, renderHost, stubPopover } from '../../test-utils';
import { ForContextMenu, ForContextMenuTrigger } from 'forty-cdk/kit-context-menu';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';

const TABLE = `
  <div forTable mode="grid" selectionMode="multiple" focusableHeaders>
    <div forTableHeaderRow forTableColumnReorder>
      <div
        forTableHeaderCell
        forDraggable
        forTableSortHeader
        name="a"
        column="a"
        dragData="a"
        id="header"
        (sortChange)="heard.push('sort')"
      >
        <div forDropdownMenu [(open)]="column">
          <button forDropdownMenuTrigger id="column-trigger">t</button>
          @if (column()) {
            <div forMenuContent id="column"><button forMenuItem id="column-item">i</button></div>
          }
        </div>
      </div>
    </div>
    <div forTableRow [value]="1" (activate)="heard.push('row')" id="row">
      <div forTableCell name="a" id="cell">
        <div forDropdownMenu [(open)]="menu">
          <button forDropdownMenuTrigger id="trigger">t</button>
          @if (menu()) {
            <div forMenuContent id="menu"><button forMenuItem id="item">i</button></div>
          }
        </div>
        <button id="other">o</button>
      </div>
    </div>
  </div>
  <div forContextMenu [(open)]="area">
    <div forContextMenuTrigger>
      <div forDropdownMenu [(open)]="inArea">
        <button forDropdownMenuTrigger>t</button>
        @if (inArea()) {
          <div forMenuContent><button forMenuItem id="in-area">i</button></div>
        }
      </div>
    </div>
    @if (area()) {
      <div forMenuContent><button forMenuItem>i</button></div>
    }
  </div>
`;

const PIECES = [
  ForDraggable,
  ForTable,
  ForTableCell,
  ForTableColumnReorder,
  ForTableHeaderCell,
  ForTableHeaderRow,
  ForTableRow,
  ForTableSortHeader,
];

@Directive()
abstract class TableHost {
  readonly menu = signal(false);
  readonly column = signal(false);
  readonly area = signal(false);
  readonly inArea = signal(false);
  readonly heard: string[] = [];
}

@Component({
  imports: [
    ...PIECES,
    PublishedContextMenu,
    PublishedContextMenuTrigger,
    PublishedDropdownMenu,
    PublishedDropdownMenuTrigger,
    PublishedMenuContent,
    PublishedMenuItem,
  ],
  template: TABLE,
})
class PublishedTableHost extends TableHost {}

@Component({
  imports: [
    ...PIECES,
    ForContextMenu,
    ForContextMenuTrigger,
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
  ],
  host: { 'data-host': 'kit' },
  template: TABLE,
})
class KitTableHost extends TableHost {}

const byId = (id: string) => document.getElementById(id)!;

describe.each([
  { which: 'published', Host: PublishedTableHost },
  { which: 'kit', Host: KitTableHost },
])('kit: a menu written in something that listens ($which)', ({ Host }) => {
  let restore: () => void;
  beforeAll(() => (restore = installObserverPolyfills()));
  afterAll(() => restore());
  stubPopover();
  afterEachOverlayCleanup();

  async function render() {
    const { fixture, instance } = renderHost<TableHost>(Host);
    const settle = async () => {
      await flush(fixture);
      await flush(fixture);
    };
    await settle();
    return { instance, settle };
  }

  async function enterCell(settle: () => Promise<void>) {
    byId('cell').focus();
    pressKey(byId('cell'), 'F2');
    expect(document.activeElement).toBe(byId('trigger'));
    byId('trigger').click();
    await settle();
    expect(document.activeElement).toBe(byId('item'));
  }

  it('gives focus back to the button in the cell on Escape, and then to the cell', async () => {
    const { instance, settle } = await render();
    await enterCell(settle);

    pressKey(byId('item'), 'Escape');
    await settle();
    expect(instance.menu()).toBe(false);
    expect(document.activeElement).toBe(byId('trigger'));

    pressKey(byId('trigger'), 'Escape');
    expect(document.activeElement).toBe(byId('cell'));
  });

  it('gives Escape to the menu, also when focus stays in the cell', async () => {
    const { instance, settle } = await render();
    await enterCell(settle);
    byId('trigger').focus();
    await settle();
    instance.menu.set(true);
    await settle();
    byId('trigger').focus();

    pressKey(byId('trigger'), 'Escape');
    await settle();
    expect(instance.menu()).toBe(false);
    expect(document.activeElement).toBe(byId('trigger'));
  });

  it('leaves Tab in the menu to the menu', async () => {
    const { instance, settle } = await render();
    await enterCell(settle);

    const tab = pressKey(byId('item'), 'Tab');
    expect(document.activeElement).toBe(byId('trigger'));
    expect(tab.defaultPrevented).toBe(false);
    await settle();
    expect(instance.menu()).toBe(false);
  });

  it('neither activates nor selects the row on a press between the items', async () => {
    const { instance, settle } = await render();
    instance.menu.set(true);
    await settle();

    byId('menu').click();
    await settle();
    expect(instance.heard).toEqual([]);
    expect(byId('row').getAttribute('aria-selected')).toBe('false');
  });

  it('does not sort the column on a press between the items', async () => {
    const { instance, settle } = await render();
    instance.column.set(true);
    await settle();

    byId('column').click();
    await settle();
    expect(instance.heard).toEqual([]);
  });

  it('leaves a right click on the menu out of the area the menu is written in', async () => {
    const { instance, settle } = await render();
    instance.inArea.set(true);
    await settle();
    const init = { bubbles: true, cancelable: true, button: 2 };

    byId('in-area').dispatchEvent(pointerEvent('pointerdown', init));
    byId('in-area').dispatchEvent(new MouseEvent('contextmenu', init));
    await settle();
    expect(instance.area()).toBe(false);
  });

  it('does not drag the column from its menu', async () => {
    const { instance, settle } = await render();
    instance.column.set(true);
    await settle();
    const at = (type: string, target: EventTarget, clientX: number) =>
      target.dispatchEvent(
        pointerEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, clientY: 5 }),
      );

    at('pointerdown', byId('column-item'), 5);
    at('pointermove', document, 60);
    at('pointermove', document, 90);
    await settle();
    expect(byId('header').hasAttribute('data-dragging')).toBe(false);
    at('pointerup', document, 90);
  });
});
