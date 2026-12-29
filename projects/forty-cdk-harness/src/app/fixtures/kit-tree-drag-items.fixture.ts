import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  signal,
  viewChild,
} from '@angular/core';
import {
  ForTree,
  type ForTreeDragDropEvent,
  ForTreeItem,
  ForTreeItemLabel,
  ForTreeItemToggle,
  ForTreeNodeDrag,
  ForTreeNodeDragHandle,
  moveTreeNode,
} from 'forty-cdk/kit-tree';
import { injectVirtualizer } from 'forty-cdk/virtualization';

interface Branch {
  readonly id: string;
  readonly children?: readonly Branch[];
}

const BRANCHES: readonly Branch[] = Array.from({ length: 200 }, (_, branch) => ({
  id: `b${branch}`,
  children: Array.from({ length: 50 }, (_, leaf) => ({ id: `b${branch}-${leaf}` })),
}));

/** A Tree of the kit with `[items]` and only the rows in view mounted, whose nodes can be dragged. */
@Component({
  selector: 'app-kit-tree-drag-items-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ForTree,
    ForTreeItem,
    ForTreeItemLabel,
    ForTreeItemToggle,
    ForTreeNodeDrag,
    ForTreeNodeDragHandle,
  ],
  styles: `
    .nodes {
      width: 300px;
      height: 300px;
      overflow: auto;
    }
    .node {
      position: absolute;
      inset: 0 0 auto;
      height: 30px;
    }
    .handle {
      display: inline-block;
      width: 30px;
    }
    .node[data-highlighted] {
      background: #cde;
    }
  `,
  template: `
    <div
      forTree
      forTreeNodeDrag
      #scroller
      class="nodes"
      aria-label="Branches"
      data-testid="tree"
      [items]="ids()"
      [childrenOf]="childrenOf"
      [(expanded)]="open"
      (nodeDrop)="onDrop($event)"
      (scrollToIndex)="rows.scrollToIndex($event, { align: 'auto' })"
    >
      <div role="none" style="position: relative" [style.height.px]="rows.totalSize()">
        @for (row of shown(); track row.value) {
          <div
            forTreeItem
            #item="forTreeItem"
            class="node"
            [value]="row.value"
            [attr.data-testid]="row.value"
            [style.transform]="'translateY(' + row.start + 'px)'"
            [style.padding-inline-start.px]="(item.level() - 1) * 24"
          >
            <span
              forTreeNodeDragHandle
              class="handle"
              aria-hidden="true"
              [attr.data-testid]="'handle-' + row.value"
              >⠿</span
            >
            @if (item.expandable()) {
              <span forTreeItemToggle>▸</span>
            }
            <span forTreeItemLabel>{{ row.value }}</span>
          </div>
        }
      </div>
    </div>
    <button data-testid="outside">Outside</button>
    <output data-testid="last-event">{{ lastEvent() }}</output>
  `,
})
export class KitTreeDragItemsFixture {
  protected readonly open = signal<readonly string[]>([]);
  protected readonly lastEvent = signal('');
  readonly #branches = signal(BRANCHES);
  readonly #children = computed(() => {
    const children = new Map<string, readonly string[] | undefined>();
    const list = (branches: readonly Branch[]): void =>
      branches.forEach((branch) => {
        children.set(
          branch.id,
          branch.children?.map(({ id }) => id),
        );
        list(branch.children ?? []);
      });
    list(this.#branches());
    return children;
  });
  protected readonly ids = computed(() => this.#branches().map(({ id }) => id));
  protected readonly childrenOf = (id: string): readonly string[] | undefined =>
    this.#children().get(id);

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly tree = viewChild(ForTree<string>);
  private readonly nodes = computed(() => this.tree()?.visible() ?? []);
  protected readonly rows = injectVirtualizer({
    count: computed(() => this.nodes().length),
    estimateSize: () => 30,
    scrollElement: computed(() => this.scroller()?.nativeElement ?? null),
  });
  protected readonly shown = computed(() =>
    this.rows.virtualItems().flatMap(({ index, start }) => {
      const node = this.nodes()[index];
      return node ? [{ value: node.value() as string, start }] : [];
    }),
  );

  protected onDrop(event: ForTreeDragDropEvent): void {
    this.lastEvent.set(`${event.node} → ${event.newParent ?? 'root'} ${event.currentIndex}`);
    this.#branches.update((branches) =>
      moveTreeNode(branches, {
        event,
        trackBy: ({ id }) => id,
        children: ({ children }) => children,
        withChildren: (branch, children) => ({ ...branch, children }),
      }),
    );
  }
}
