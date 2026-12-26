import { ChangeDetectionStrategy, Component, signal, ViewEncapsulation } from '@angular/core';
import { ForDraggable } from 'forty-cdk/drag-drop';
import {
  ForTable,
  ForTableCell,
  ForTableColumnReorder,
  ForTableHeaderCell,
  ForTableHeaderRow,
  ForTableRow,
  ForTableSortHeader,
} from 'forty-cdk/table';
import { ForTree, ForTreeItem, ForTreeItemLabel } from 'forty-cdk/tree';

import { ForContextMenu, ForContextMenuTrigger } from 'forty-cdk/kit-context-menu';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';
import {
  ForSelect,
  ForSelectContent,
  ForSelectOption,
  ForSelectTrigger,
  ForSelectValue,
} from 'forty-cdk/kit-select';

/**
 * Menus and Selects of the kit written in what listens to the clicks and keys around them: a header
 * that sorts and is dragged, a row, a context area and a tree node. `heard` lists what those did.
 */
@Component({
  selector: 'app-kit-in-place-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    ForContextMenu,
    ForContextMenuTrigger,
    ForDraggable,
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
    ForSelect,
    ForSelectContent,
    ForSelectOption,
    ForSelectTrigger,
    ForSelectValue,
    ForTable,
    ForTableCell,
    ForTableColumnReorder,
    ForTableHeaderCell,
    ForTableHeaderRow,
    ForTableRow,
    ForTableSortHeader,
    ForTree,
    ForTreeItem,
    ForTreeItemLabel,
  ],
  styles: `
    .list {
      width: 160px;
      padding: 12px;
      background: #eee;
    }
    .list button {
      display: block;
    }
  `,
  template: `
    <div forTable mode="grid" selectionMode="multiple" focusableHeaders>
      <div forTableHeaderRow forTableColumnReorder>
        <div
          forTableHeaderCell
          forDraggable
          forTableSortHeader
          name="a"
          column="a"
          dragData="a"
          data-testid="header"
          (sortChange)="hear('sort')"
        >
          <span forDropdownMenu #column="forDropdownMenu">
            <button forDropdownMenuTrigger data-testid="column-trigger">column</button>
            @if (column.open()) {
              <div forMenuContent class="list" data-testid="column">
                <button forMenuItem data-testid="column-item">Hide</button>
              </div>
            }
          </span>
        </div>
      </div>
      <div forTableRow [value]="1" data-testid="row" (activate)="hear('row')">
        <div forTableCell name="a" data-testid="cell">
          <span forDropdownMenu #menu="forDropdownMenu">
            <button forDropdownMenuTrigger data-testid="menu-trigger">menu</button>
            @if (menu.open()) {
              <div forMenuContent class="list" data-testid="menu">
                <button forMenuItem data-testid="menu-item">Edit</button>
              </div>
            }
          </span>
          <span forSelect #size="forSelect" [(value)]="chosenSize">
            <button forSelectTrigger aria-label="Size" data-testid="size-trigger">
              <span forSelectValue placeholder="none"></span>
            </button>
            @if (size.open()) {
              <div forSelectContent class="list" data-testid="size">
                <button forSelectOption value="small" data-testid="size-small">small</button>
                <button forSelectOption value="large" data-testid="size-large">large</button>
              </div>
            }
          </span>
        </div>
      </div>
    </div>

    <div forContextMenu #area="forContextMenu">
      <div forContextMenuTrigger data-testid="area">
        <span forDropdownMenu #inner="forDropdownMenu">
          <button forDropdownMenuTrigger data-testid="inner-trigger">in an area</button>
          @if (inner.open()) {
            <div forMenuContent class="list" data-testid="inner">
              <button forMenuItem data-testid="inner-item">Copy</button>
            </div>
          }
        </span>
      </div>
      @if (area.open()) {
        <div forMenuContent class="list" data-testid="area-menu">
          <button forMenuItem>Paste</button>
        </div>
      }
    </div>

    <ul forTree ariaLabel="Nodes" (itemActivate)="hear('node')">
      <li forTreeItem value="n">
        <div forTreeItemLabel>
          <span forSelect #kind="forSelect" [(value)]="chosenKind">
            <button
              forSelectTrigger
              aria-label="Kind"
              data-testid="kind-trigger"
              (click)="$event.stopPropagation()"
            >
              <span forSelectValue placeholder="none"></span>
            </button>
            @if (kind.open()) {
              <div forSelectContent class="list" data-testid="kind">
                <button forSelectOption value="file" data-testid="kind-file">file</button>
                <button forSelectOption value="folder" data-testid="kind-folder">folder</button>
              </div>
            }
          </span>
        </div>
      </li>
    </ul>

    <output data-testid="heard">{{ heard().join() }}</output>
  `,
})
export class KitInPlaceFixture {
  protected readonly heard = signal<readonly string[]>([]);
  protected readonly chosenSize = signal<readonly string[]>([]);
  protected readonly chosenKind = signal<readonly string[]>([]);

  protected hear(what: string): void {
    this.heard.update((heard) => [...heard, what]);
  }
}
