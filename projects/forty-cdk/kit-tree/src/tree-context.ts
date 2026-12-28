import { inject, InjectionToken } from '@angular/core';

import { assertRootContext, orphanContextError, type Unset } from 'forty-cdk/core';

import type { ForTree } from './tree';
import type { ForTreeItem } from './tree-item';

/**
 * One node of a tree, mounted or not.
 *
 * @experimental It can change in any version.
 */
export interface ForTreeNode<T = unknown> {
  /** Unset until the element's binding is written. */
  value(): T | Unset;
  /** Depth, from the `firstLevel` of the tree. */
  level(): number;
  /** The node it hangs from, or `null`. */
  readonly parent: ForTreeNode<T> | null;
  /** Whether other nodes can hang from it. */
  expandable(): boolean;
  /** Whether it can be selected. */
  selectable(): boolean;
  /** Whether the node can be used. */
  disabled(): boolean;
}

/**
 * The root of a Tree, as its pieces see it.
 *
 * @experimental It can change in any version.
 */
export type ForTreeContext<T = string> = ForTree<T>;

/**
 * The root of the Tree a piece belongs to.
 *
 * Provide it with `useExisting`, naming the root itself or a subclass of it.
 *
 * @experimental It can change in any version.
 */
export const FOR_TREE_CONTEXT = new InjectionToken<ForTreeContext<unknown>>('FOR_TREE_CONTEXT');
/**
 * The node a piece belongs to.
 *
 * Provide it with `useExisting`, naming the node itself or a subclass of it.
 *
 * @experimental It can change in any version.
 */
export const FOR_TREE_ITEM_CONTEXT = new InjectionToken<ForTreeItem<unknown>>(
  'FOR_TREE_ITEM_CONTEXT',
);

/** The level of what hangs from `parent`, or of the first nodes of `tree` without one. */
export function levelUnder<T>(parent: ForTreeNode<T> | null, tree: ForTree<T>): number {
  return parent ? parent.level() + 1 : tree.firstLevel();
}

/** The Tree around the element being constructed. */
export function injectTree<T = unknown>(piece: string): ForTree<T> {
  const tree = inject(FOR_TREE_CONTEXT, { optional: true });
  if (!tree) {
    throw orphanContextError({
      code: 'FORCDK-KIT-TREE-001',
      piece,
      root: '[forTree]',
      token: 'FOR_TREE_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-tree',
    token: 'FOR_TREE_CONTEXT',
    root: '[forTree]',
    piece,
    probe: () => tree.nodes.keyedAt,
  });
  return tree as unknown as ForTree<T>;
}

/** The node around the element being constructed. */
export function injectTreeItem<T = unknown>(piece: string): ForTreeItem<T> {
  const item = inject(FOR_TREE_ITEM_CONTEXT, { optional: true });
  if (!item) {
    throw orphanContextError({
      code: 'FORCDK-KIT-TREE-003',
      piece,
      root: '[forTreeItem]',
      token: 'FOR_TREE_ITEM_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-tree',
    token: 'FOR_TREE_ITEM_CONTEXT',
    root: '[forTreeItem]',
    piece,
    probe: () => item.toggle,
  });
  return item as unknown as ForTreeItem<T>;
}
