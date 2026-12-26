import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ForPopover, ForPopoverContent, ForPopoverTrigger } from 'forty-cdk/popover';
import { injectVirtualizer } from 'forty-cdk/virtualization';

import {
  ForCombobox,
  ForComboboxContent,
  ForComboboxInput,
  ForComboboxOption,
} from 'forty-cdk/kit-combobox';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';
import { ForTree, ForTreeItem, ForTreeItemLabel, ForTreeItemToggle } from 'forty-cdk/kit-tree';

const BRANCHES = Array.from({ length: 40 }, (_, at) => `Branch ${at}`);
const LEAVES = 50;

/**
 * A Tree of the kit in a published popover, with only the rows in view mounted. Every row has a menu
 * and a Combobox of the kit. `heard` lists the nodes pressed.
 */
@Component({
  selector: 'app-kit-tree-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    ForCombobox,
    ForComboboxContent,
    ForComboboxInput,
    ForComboboxOption,
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
    ForPopover,
    ForPopoverContent,
    ForPopoverTrigger,
    ForTree,
    ForTreeItem,
    ForTreeItemLabel,
    ForTreeItemToggle,
  ],
  styles: `
    .panel {
      width: 520px;
      background: #eee;
    }
    .nodes {
      height: 288px;
      overflow: auto;
    }
    .node {
      position: absolute;
      inset: 0 0 auto;
      display: flex;
      gap: 8px;
      align-items: center;
      height: 36px;
    }
    .node[data-highlighted] {
      background: #cde;
    }
    .list {
      width: 120px;
      padding: 8px;
      background: #ffd;
    }
    .list > * {
      display: block;
    }
  `,
  template: `
    <span forPopover #filter="forPopover" ariaLabel="Filter">
      <button forPopoverTrigger data-testid="open">Filter</button>
      @if (filter.open()) {
        <div forPopoverContent class="panel" data-testid="panel">
          <input data-testid="before" aria-label="Search" />
          <div
            forTree
            #scroller
            class="nodes"
            ariaLabel="Nodes"
            data-testid="tree"
            [items]="branches"
            [childrenOf]="childrenOf"
            [(expanded)]="expanded"
            [(value)]="value"
            (itemActivate)="hear($event.value)"
            (scrollToIndex)="rows.scrollToIndex($event, { align: 'auto' })"
          >
            <div role="none" style="position: relative" [style.height.px]="rows.totalSize()">
              @for (row of shown(); track row.value) {
                <div
                  forTreeItem
                  #item="forTreeItem"
                  class="node"
                  [attr.data-testid]="row.value"
                  [value]="row.value"
                  [style.transform]="'translateY(' + row.start + 'px)'"
                >
                  @if (item.expandable()) {
                    <button forTreeItemToggle>+</button>
                  }
                  <span forTreeItemLabel>{{ row.value }}</span>
                  <span forDropdownMenu #menu="forDropdownMenu">
                    <button forDropdownMenuTrigger [attr.data-testid]="'menu of ' + row.value">
                      more
                    </button>
                    @if (menu.open()) {
                      <div forMenuContent class="list" data-testid="menu">
                        <button forMenuItem data-testid="rename">Rename</button>
                        <button forMenuItem data-testid="delete">Delete</button>
                      </div>
                    }
                  </span>
                  <span forCombobox #owner="forCombobox" [(value)]="chosen">
                    <input
                      forComboboxInput
                      aria-label="Owner"
                      [attr.data-testid]="'owner of ' + row.value"
                    />
                    @if (owner.open()) {
                      <div forComboboxContent class="list" data-testid="owners">
                        <div forComboboxOption value="Ana" data-testid="ana">Ana</div>
                        <div forComboboxOption value="Bea" data-testid="bea">Bea</div>
                      </div>
                    }
                  </span>
                </div>
              }
            </div>
          </div>
          <button data-testid="after">Apply</button>
        </div>
      }
    </span>
    <output data-testid="heard">{{ heard().join() }}</output>
    <output data-testid="chosen">{{ chosen().join() }}</output>
  `,
})
export class KitTreeFixture {
  protected readonly branches = BRANCHES;
  protected readonly expanded = signal<readonly string[]>([]);
  protected readonly value = signal<readonly string[]>([]);
  protected readonly chosen = signal<readonly string[]>([]);
  protected readonly heard = signal<readonly string[]>([]);

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly tree = viewChild(ForTree<string>);
  private readonly nodes = computed(() => this.tree()?.visible() ?? []);

  protected readonly rows = injectVirtualizer({
    count: computed(() => this.nodes().length),
    estimateSize: () => 36,
    scrollElement: computed(() => this.scroller()?.nativeElement ?? null),
  });
  protected readonly shown = computed(() =>
    this.rows.virtualItems().flatMap(({ index, start }) => {
      const node = this.nodes()[index];
      return node ? [{ value: node.value() as string, start }] : [];
    }),
  );

  protected readonly childrenOf = (value: string): readonly string[] | undefined =>
    value.startsWith('Branch')
      ? Array.from({ length: LEAVES }, (_, at) => `Leaf ${value.slice(7)}-${at}`)
      : undefined;

  protected hear(value: string): void {
    this.heard.update((heard) => [...heard, value]);
  }
}
