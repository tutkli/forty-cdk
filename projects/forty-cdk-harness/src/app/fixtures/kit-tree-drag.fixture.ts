import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  ForTree,
  type ForTreeDragDropEvent,
  ForTreeGroup,
  ForTreeItem,
  ForTreeItemLabel,
  ForTreeItemToggle,
  ForTreeNodeDrag,
  ForTreeNodeDragHandle,
  moveTreeNode,
} from 'forty-cdk/kit-tree';

interface FileNode {
  id: string;
  name: string;
  children?: FileNode[];
}

function serializeTree(nodes: readonly FileNode[], depth = 0): string {
  return nodes
    .map((n) => {
      const prefix = '  '.repeat(depth);
      const line = `${prefix}${n.id}`;
      if (n.children?.length) {
        return line + '\n' + serializeTree(n.children, depth + 1);
      }
      return line;
    })
    .join('\n');
}

function collectDescendantIds(node: FileNode): string[] {
  const ids: string[] = [];
  const walk = (n: FileNode): void => {
    if (n.children) {
      for (const child of n.children) {
        ids.push(child.id);
        walk(child);
      }
    }
  };
  walk(node);
  return ids;
}

function findNode(nodes: readonly FileNode[], id: string): FileNode | null {
  for (const n of nodes) {
    if (n.id === id) {
      return n;
    }
    if (n.children) {
      const found = findNode(n.children, id);
      if (found) {
        return found;
      }
    }
  }
  return null;
}

@Component({
  selector: 'app-kit-tree-drag-node',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ForTreeItem,
    ForTreeItemLabel,
    ForTreeItemToggle,
    ForTreeGroup,
    ForTreeNodeDragHandle,
    KitTreeDragNode,
  ],
  host: { style: 'display: contents' },
  template: `
    <li forTreeItem [value]="node().id" [attr.data-testid]="'item-' + node().id">
      <div forTreeItemLabel [attr.data-testid]="'label-' + node().id">
        <span
          forTreeNodeDragHandle
          [attr.data-testid]="'handle-' + node().id"
          style="cursor: grab; padding: 0 4px"
          aria-hidden="true"
          >⠿</span
        >
        @if (node().children?.length) {
          <span forTreeItemToggle [attr.data-testid]="'toggle-' + node().id">▸</span>
        }
        {{ node().name }}
      </div>

      @if (node().children?.length && expanded().includes(node().id)) {
        <ul forTreeGroup>
          @for (child of node().children ?? []; track child.id) {
            <app-kit-tree-drag-node [node]="child" [expanded]="expanded()" />
          }
        </ul>
      }
    </li>
  `,
})
export class KitTreeDragNode {
  readonly node = input.required<FileNode>();
  readonly expanded = input.required<readonly string[]>();
}

/**
 * The `tree-drag-drop` fixture with the Tree of the kit, so that the same tests run on both.
 * `?open=` takes the open nodes, separated by commas, and `?dir=rtl` turns it.
 */
@Component({
  selector: 'app-kit-tree-drag-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ForTree, ForTreeNodeDrag, KitTreeDragNode],
  template: `
    <div [attr.dir]="dir">
      <ul
        forTree
        forTreeNodeDrag
        [(expanded)]="open"
        [canDrop]="canDropFn"
        (nodeDrop)="onDrop($event)"
        data-testid="tree"
        aria-label="File system"
        style="list-style: none; padding: 0"
      >
        @for (n of roots(); track n.id) {
          <app-kit-tree-drag-node [node]="n" [expanded]="open()" />
        }
      </ul>
    </div>
    <pre data-testid="tree-shape">{{ shape() }}</pre>
    <div data-testid="last-event">{{ lastEvent() }}</div>
  `,
})
export class KitTreeDragFixture {
  readonly #route = inject(ActivatedRoute);

  readonly dir = this.#route.snapshot.queryParamMap.get('dir');

  readonly open = signal<readonly string[]>(
    this.#route.snapshot.queryParamMap.get('open')?.split(',').filter(Boolean) ?? [],
  );

  readonly roots = signal<FileNode[]>([
    {
      id: 'documents',
      name: 'Documents',
      children: [
        { id: 'resume', name: 'Resume' },
        {
          id: 'projects',
          name: 'Projects',
          children: [
            { id: 'alpha', name: 'Alpha' },
            { id: 'beta', name: 'Beta' },
          ],
        },
      ],
    },
    {
      id: 'music',
      name: 'Music',
      children: [{ id: 'rock', name: 'Rock' }],
    },
    { id: 'notes', name: 'Notes' },
  ]);

  readonly shape = computed(() => serializeTree(this.roots()));
  readonly lastEvent = signal('');

  readonly canDropFn = (event: ForTreeDragDropEvent): boolean => {
    if (event.newParent === null) {
      return true;
    }
    const draggedNode = findNode(this.roots(), event.node);
    if (!draggedNode) {
      return true;
    }
    const descendantIds = collectDescendantIds(draggedNode);
    return !descendantIds.includes(event.newParent) && event.newParent !== event.node;
  };

  onDrop(event: ForTreeDragDropEvent): void {
    this.lastEvent.set(
      `${event.node} → parent:${event.newParent ?? 'root'} idx:${event.currentIndex}`,
    );
    this.roots.update((r) =>
      moveTreeNode(r, {
        event,
        trackBy: (n) => n.id,
        children: (n) => n.children,
        withChildren: (n, children) => ({ ...n, children: children as FileNode[] }),
      }),
    );
  }
}
