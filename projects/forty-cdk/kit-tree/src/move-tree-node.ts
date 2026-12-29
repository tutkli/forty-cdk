import type { ForTreeDragDropEvent } from './tree-node-drag';

/**
 * How {@link moveTreeNode} reads and copies your nodes. `T` is a node of your data and `V` the value
 * of its `[forTreeItem]`.
 *
 * @experimental It can change in any version.
 */
export interface MoveTreeNodeOptions<T, V = string> {
  /** What `(nodeDrop)` emitted. */
  readonly event: ForTreeDragDropEvent<V>;
  /** The value a node has in the tree. */
  readonly trackBy: (node: T) => V;
  /** What hangs from a node, if anything. */
  readonly children: (node: T) => readonly T[] | undefined;
  /** A copy of `node` with other children. It must not change `node`. */
  readonly withChildren: (node: T, children: readonly T[]) => T;
}

/**
 * Applies what `(nodeDrop)` emitted to your data, and returns the new first level. It changes nothing
 * of what it receives. When the node or its new parent is not there, or the parent is under the node,
 * everything stays in its place.
 *
 * @experimental It can change in any version.
 */
export function moveTreeNode<T, V = string>(
  roots: readonly T[],
  { event, trackBy, children, withChildren }: MoveTreeNodeOptions<T, V>,
): T[] {
  const replaced = (nodes: readonly T[], at: number, next: T): T[] =>
    nodes.map((node, index) => (index === at ? next : node));

  const take = (nodes: readonly T[]): { readonly node: T; readonly rest: readonly T[] } | null => {
    for (const [at, node] of nodes.entries()) {
      if (trackBy(node) === event.node) {
        return { node, rest: nodes.filter((_, index) => index !== at) };
      }
      const found = take(children(node) ?? []);
      if (found) {
        return { node: found.node, rest: replaced(nodes, at, withChildren(node, found.rest)) };
      }
    }
    return null;
  };

  const insert = (nodes: readonly T[], node: T): T[] => {
    const at = Math.max(0, Math.min(event.currentIndex, nodes.length));
    return [...nodes.slice(0, at), node, ...nodes.slice(at)];
  };

  const put = (nodes: readonly T[], node: T): T[] | null => {
    for (const [at, parent] of nodes.entries()) {
      const under = children(parent) ?? [];
      const next = trackBy(parent) === event.newParent ? insert(under, node) : put(under, node);
      if (next) {
        return replaced(nodes, at, withChildren(parent, next));
      }
    }
    return null;
  };

  const taken = take(roots);
  if (!taken) {
    return [...roots];
  }
  const { node, rest } = taken;
  return (event.newParent === null ? insert(rest, node) : put(rest, node)) ?? [...roots];
}
