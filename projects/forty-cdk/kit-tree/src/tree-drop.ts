import type { WritingDirection } from 'forty-cdk/core';

import type { DragPoint } from 'forty-cdk/kit';
import type { ForTreeNode } from './tree-context';

/** What a tree shows of one node, with its box in the window. */
export interface TreeRow<T> {
  readonly value: ForTreeNode<T>;
  /** `null` while the node is not mounted. */
  readonly rect: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'> | null;
}

/** A place among the rows. */
export interface TreeGap {
  /** Index of the row it is before, or how many there are when it is after the last one. */
  readonly gap: number;
  /** The level asked for. The rows around decide which ones are possible. */
  readonly level: number;
}

/** Where a node would hang if it were dropped at a {@link TreeGap}. */
export interface TreeDrop<T> extends TreeGap {
  readonly parent: ForTreeNode<T> | null;
  /** Its index among what hangs from the parent, without counting where it was. */
  readonly index: number;
  /** How many rows hang from the parent, without it. */
  readonly siblings: number;
}

const INDENT_PX = 24;

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

/** The drop at the possible place closest to `wanted`. `first` is the level of the first nodes. */
export function dropAt<T>(
  rows: readonly TreeRow<T>[],
  wanted: TreeGap,
  first: number,
): TreeDrop<T> {
  const gap = clamp(wanted.gap, 0, rows.length);
  const before = rows[gap - 1]?.value;
  const deepest = before ? before.level() + 1 : first;
  const shallowest = Math.min(rows[gap]?.value.level() ?? first, deepest);
  const level = clamp(wanted.level, shallowest, deepest);
  let parent = before ?? null;
  while (parent && parent.level() >= level) {
    parent = parent.parent;
  }
  const siblings = rows.filter(({ value }) => value.parent === parent);
  const index = rows.slice(0, gap).filter(({ value }) => value.parent === parent).length;
  return { gap, level, parent, index, siblings: siblings.length };
}

/** The place a key takes a node to from `at`, or `null` when the key does not move it. */
export function gapOnKey(
  key: string,
  { gap, level }: TreeGap,
  rowCount: number,
  dir: WritingDirection,
): TreeGap | null {
  const [deeper, shallower] =
    dir === 'rtl' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
  switch (key) {
    case 'ArrowDown':
      return { gap: gap + 1, level };
    case 'ArrowUp':
      return { gap: gap - 1, level };
    case 'Home':
      return { gap: 0, level };
    case 'End':
      return { gap: rowCount, level };
    case deeper:
      return { gap, level: level + 1 };
    case shallower:
      return { gap, level: level - 1 };
    default:
      return null;
  }
}

/**
 * The place under the pointer for a node of `level`: before the first mounted row whose middle is
 * below it, or else after the last one, and one level deeper or shallower for each indent it moved sideways from where it was pressed.
 */
export function gapAtPoint<T>(
  rows: readonly TreeRow<T>[],
  { from, to }: { readonly from: DragPoint; readonly to: DragPoint },
  level: number,
  dir: WritingDirection,
): TreeGap {
  const below = rows.findIndex(
    ({ rect }, index) => rect && to.y < (rect.top + endOf(rows, index)) / 2,
  );
  const moved = dir === 'rtl' ? from.x - to.x : to.x - from.x;
  return {
    gap: below < 0 ? rows.reduce((last, { rect }, index) => (rect ? index + 1 : last), 0) : below,
    level: level + Math.round(moved / indentOf(rows, dir)),
  };
}

/** Where a row ends. The element of an open node also contains the rows that hang from it. */
function endOf<T>(rows: readonly TreeRow<T>[], index: number): number {
  const { value, rect } = rows[index]!;
  const next = rows[index + 1];
  const bottom = rect?.bottom ?? 0;
  return next?.rect && next.value.parent === value ? Math.min(bottom, next.rect.top) : bottom;
}

/** How much further in each level starts, as the median between the levels there are. */
function indentOf<T>(rows: readonly TreeRow<T>[], dir: WritingDirection): number {
  const starts = new Map<number, number>();
  for (const { value, rect } of rows) {
    if (!rect) {
      continue;
    }
    const level = value.level();
    const start = dir === 'rtl' ? -rect.right : rect.left;
    starts.set(level, Math.min(start, starts.get(level) ?? Infinity));
  }
  const levels = [...starts].sort(([a], [b]) => a - b);
  const steps = levels
    .slice(1)
    .map(([level, start], index) => (start - levels[index]![1]) / (level - levels[index]![0]))
    .filter((step) => step > 0)
    .sort((a, b) => a - b);
  return steps[Math.floor(steps.length / 2)] ?? INDENT_PX;
}
