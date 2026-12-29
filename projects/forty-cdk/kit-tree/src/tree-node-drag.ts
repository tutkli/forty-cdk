import {
  booleanAttribute,
  computed,
  Directive,
  effect,
  inject,
  input,
  output,
  type Signal,
} from '@angular/core';

import { dragAnnouncementLabel, isUnset } from 'forty-cdk/core';
import { FOR_TREE_DEFAULTS } from 'forty-cdk/defaults';

import { type Drag, drag, type DragGesture, type DragRow } from 'forty-cdk/kit';
import { valuesOf } from './tree-cascade';
import { FOR_TREE_NODE_DRAG_CONTEXT, type ForTreeNode, injectTree } from './tree-context';
import { dropAt, gapAtPoint, gapOnKey, type TreeDrop, type TreeGap } from './tree-drop';
import { ForTreeItem } from './tree-item';

/**
 * A node was dropped in another place, or would be.
 *
 * @experimental It can change in any version.
 */
export interface ForTreeDragDropEvent<T = string> {
  /** The value of the node. */
  readonly node: T;
  /** The value of the node it hung from, or `null` at the first level. */
  readonly previousParent: T | null;
  /** The value of the node it hangs from now, or `null` at the first level. */
  readonly newParent: T | null;
  /** Its index among what hung from its previous parent. With `items`, among the loaded ones. */
  readonly previousIndex: number;
  /**
   * Its index among what hangs from its new parent, once taken from where it was. With `items`, among
   * the loaded ones.
   */
  readonly currentIndex: number;
}

/**
 * Where the lifted node would be dropped, to paint a line there.
 *
 * @experimental It can change in any version.
 */
export interface ForTreeDropIndicator<T = string> {
  /** The value of the node the line goes beside. */
  readonly anchor: T;
  /** The side of that node the line goes at. */
  readonly position: 'before' | 'after';
  /** The level the node would have. */
  readonly level: number;
  /** Whether `canDrop` accepts it. */
  readonly valid: boolean;
}

/** A drop, with what is shown and announced of it. */
interface NodeDrop<T> extends TreeDrop<T> {
  /** The node the line goes beside, or `null` when the lifted one is alone. */
  readonly anchor: ForTreeNode<T> | null;
  readonly position: 'before' | 'after';
  /** Its place among all that will hang from the parent, loaded or not, from 1. */
  readonly place: number;
  /** How many nodes will hang from the parent, or `null` when nobody knows. */
  readonly total: number | null;
}

/** The value of `node`, or `null` for the first level. */
const valueOf = <T>(node: ForTreeNode<T> | null): T | null =>
  node ? (valuesOf([node])[0] ?? null) : null;

/** The groups of nodes in the element of a node. */
const groupsIn = (element: HTMLElement): HTMLElement[] =>
  [...element.querySelectorAll<HTMLElement>('[role="group"]')].filter((group) =>
    group.querySelector('[role="treeitem"]'),
  );

/**
 * Lets the user move the nodes of a Tree to another place or under another node, with the pointer or
 * with the keyboard. Apply it on the element of `[forTree]`.
 *
 * The tree never changes your data: do it in `(nodeDrop)`, for example with `moveTreeNode()`.
 *
 * When the values are not strings, bind a `[canDrop]` typed with them, even if it accepts everything.
 * It is what gives `(nodeDrop)` its type.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTreeNodeDrag]',
  exportAs: 'forTreeNodeDrag',
  host: {
    '[attr.data-dragging]': 'dragged.current() ? "" : null',
    '[attr.data-drop-target]': 'dropIndicator()?.valid ? "" : null',
    '[style.--for-tree-drop-level]': 'dragged.current()?.target.level',
  },
  providers: [{ provide: FOR_TREE_NODE_DRAG_CONTEXT, useExisting: ForTreeNodeDrag }],
})
export class ForTreeNodeDrag<T = string> {
  readonly #tree = injectTree<T>('ForTreeNodeDrag');
  readonly #defaults = inject(FOR_TREE_DEFAULTS);

  /** Whether no node can be dragged. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Whether a node can be dropped at a place. It is asked for each place the node goes over, so it
   * must only answer.
   */
  readonly canDrop = input<((event: ForTreeDragDropEvent<T>) => boolean) | undefined>(undefined);

  /**
   * A node was dropped. If the user was on it, focus follows it to its new place, or goes to its new
   * parent when that one is closed, unless you move focus here.
   */
  readonly nodeDrop = output<ForTreeDragDropEvent<T>>();

  private readonly dragged = drag<ForTreeNode<T>, NodeDrop<T>>(this.#tree.nodes, {
    when: () => !this.disabled(),
    isRow: (node, lifted) => this.#isShown(node, lifted),
    aim: (rows, gesture, node, target) => this.#aim(rows, gesture, node, target),
    accepts: (node, target) => this.canDrop()?.(this.#eventOf(node, target)) ?? true,
    onLift: (node) => this.#lift(node),
    onEnd: (node) => {
      if (this.#wasExpanded) {
        this.#tree.setExpanded(node.value(), true);
      }
    },
    onDrop: (node, target) => this.nodeDrop.emit(this.#eventOf(node, target)),
    name: (node) => this.#nameOf(node),
    omit: groupsIn,
    landsAt: (node, { parent }) => {
      const at = this.#indexOf(node);
      return at < 0 && parent ? this.#indexOf(parent) : at;
    },
    shows: ({ anchor }) => (anchor ? this.#indexOf(anchor) : -1),
    highlight: this.#tree.highlight,
    announce: {
      lift: (name) => this.#defaults.dragAnnounceLift(name),
      move: (name, { parent, place, total }) =>
        this.#defaults.dragAnnounceMove(name, parent && this.#nameOf(parent), place, total),
      drop: (name, { parent, place, total }) =>
        this.#defaults.dragAnnounceDrop(name, parent && this.#nameOf(parent), place, total),
      cancel: (name) => this.#defaults.dragAnnounceCancel(name),
      refuse: (name) => this.#defaults.dragAnnounceInvalid(name),
    },
  });

  /** The drag of the nodes, for the handles. */
  readonly drag: Drag<ForTreeNode<T>, unknown> = this.dragged;
  /** Where the lifted node would be dropped, or `null`. */
  readonly dropIndicator: Signal<ForTreeDropIndicator<T> | null> = computed(
    () => {
      const dragged = this.dragged.current();
      const [anchor] = dragged?.target.anchor ? valuesOf([dragged.target.anchor]) : [];
      if (!dragged || anchor === undefined) {
        return null;
      }
      const { position, level } = dragged.target;
      return { anchor, position, level, valid: dragged.accepted };
    },
    {
      equal: (a, b) =>
        a?.anchor === b?.anchor &&
        a?.position === b?.position &&
        a?.level === b?.level &&
        a?.valid === b?.valid,
    },
  );

  #previousParent: ForTreeNode<T> | null = null;
  #previousIndex = 0;
  #wasExpanded = false;

  constructor() {
    const anchor = computed(() => {
      const node = this.dragged.current()?.target.anchor;
      return node && this.#tree.nodes.hostAt(this.#indexOf(node))?.element;
    });
    effect((onCleanup) => {
      const indicator = this.dropIndicator();
      const element = anchor();
      if (!indicator || !element) {
        return;
      }
      element.setAttribute('data-drop-position', indicator.position);
      element.toggleAttribute('data-drop-invalid', !indicator.valid);
      onCleanup(() => {
        element.removeAttribute('data-drop-position');
        element.removeAttribute('data-drop-invalid');
      });
    });
  }

  #lift(node: ForTreeNode<T>): void {
    const visible = this.#tree.visible();
    const before = visible.slice(0, visible.indexOf(node));
    this.#previousParent = node.parent;
    this.#previousIndex = before.filter(({ parent }) => parent === node.parent).length;
    this.#wasExpanded = this.#tree.isExpanded(node.value());
    this.#tree.setExpanded(node.value(), false);
  }

  #aim(
    rows: readonly DragRow<ForTreeNode<T>>[],
    gesture: DragGesture,
    node: ForTreeNode<T>,
    target: TreeGap | null,
  ): NodeDrop<T> | null {
    const wanted = this.#gapOf(rows, gesture, node, target);
    if (!wanted) {
      return null;
    }
    const drop = dropAt(rows, wanted, this.#tree.firstLevel());
    const { gap, parent, index } = drop;
    return {
      ...drop,
      anchor: (rows[gap] ?? rows.at(-1))?.value ?? null,
      position: gap < rows.length ? 'before' : 'after',
      place: this.#tree.offsetOf()(valueOf(parent)) + index + 1,
      total: this.#totalOf(drop),
    };
  }

  #totalOf({ parent, siblings }: TreeDrop<T>): number | null {
    const value = valueOf(parent);
    const total = this.#tree.totalOf()(value);
    if (total === 'unknown') {
      return null;
    }
    if (total !== undefined) {
      const previous = this.#previousParent;
      const stays = parent && previous ? this.#isSame(parent, previous) : parent === previous;
      return stays ? total : total + 1;
    }
    const isClosed = parent?.expandable() && !this.#tree.isExpanded(parent.value());
    return isClosed ? null : this.#tree.offsetOf()(value) + siblings + 1;
  }

  #gapOf(
    rows: readonly DragRow<ForTreeNode<T>>[],
    gesture: DragGesture,
    node: ForTreeNode<T>,
    target: TreeGap | null,
  ): TreeGap | null {
    if (gesture.type === 'lift') {
      return { gap: gesture.at, level: node.level() };
    }
    if (gesture.type === 'point') {
      return gapAtPoint(rows, gesture, node.level(), this.#tree.dir());
    }
    return gesture.type === 'key' && target
      ? gapOnKey(gesture.event.key, target, rows.length, this.#tree.dir())
      : target;
  }

  #eventOf(node: ForTreeNode<T>, { parent, index }: TreeDrop<T>): ForTreeDragDropEvent<T> {
    return {
      node: node.value() as T,
      previousParent: valueOf(this.#previousParent),
      newParent: valueOf(parent),
      previousIndex: this.#previousIndex,
      currentIndex: index,
    };
  }

  /** Whether `node` is in sight, and not `lifted` or under it. */
  #isShown(node: ForTreeNode<T>, lifted?: ForTreeNode<T>): boolean {
    for (let at: ForTreeNode<T> | null = node; at; at = at.parent) {
      const isHidden = at !== node && !this.#tree.isExpanded(at.value());
      if (isHidden || (lifted && this.#isSame(at, lifted))) {
        return false;
      }
    }
    return true;
  }

  #isSame(a: ForTreeNode<T>, b: ForTreeNode<T>): boolean {
    const one = a.value();
    const other = b.value();
    return !isUnset(one) && !isUnset(other) && this.#tree.compareWith()(one, other);
  }

  /** Index of the node in sight with the value of `node`, whose element can be another one now. */
  #indexOf(node: ForTreeNode<T>): number {
    return this.#tree
      .visible()
      .findIndex((other) => this.#isSame(other, node) && this.#isShown(other));
  }

  #nameOf(node: ForTreeNode<T>): string {
    const [value] = this.#tree.virtual() ? valuesOf([node]) : [];
    if (value !== undefined) {
      return this.#tree.itemToLabel()(value);
    }
    const label = node instanceof ForTreeItem ? node.label() : null;
    const element = label ?? this.#tree.nodes.hostAt(this.#indexOf(node))?.element;
    const text = node instanceof ForTreeItem ? node.textValue() : '';
    return element ? dragAnnouncementLabel(element, text) : text;
  }
}
