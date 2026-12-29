import type { ForTreeNode } from './tree-context';
import { dropAt, gapAtPoint, gapOnKey, type TreeDrop, type TreeRow } from './tree-drop';

const INDENT = 40;
const HEIGHT = 32;

function node(value: string, parent: ForTreeNode<string> | null): ForTreeNode<string> {
  return {
    value: () => value,
    parent,
    level: () => (parent ? parent.level() + 1 : 1),
    expandable: () => true,
    selectable: () => true,
    disabled: () => false,
  };
}

/** The rows of an indented list of names, where the box of a parent contains what hangs from it. */
function rowsOf(...names: readonly string[]): TreeRow<string>[] {
  const depthOf = (name: string): number => name.length - name.trimStart().length;
  const path: ForTreeNode<string>[] = [];
  return names.map((name, index) => {
    const depth = depthOf(name);
    path.length = depth;
    path.push(node(name.trim(), path[depth - 1] ?? null));
    const after = names.findIndex((other, at) => at > index && depthOf(other) <= depth);
    const bottom = (after < 0 ? names.length : after) * HEIGHT;
    const left = depth * INDENT;
    return { value: path[depth]!, rect: { left, right: 400 - left, top: index * HEIGHT, bottom } };
  });
}

const said = ({ parent, index, level, siblings }: TreeDrop<string>) => ({
  parent: parent?.value() ?? null,
  index,
  level,
  siblings,
});

describe('dropAt', () => {
  it('drops alone at the first level', () => {
    expect(said(dropAt([], { gap: 3, level: 4 }, 1))).toEqual({
      parent: null,
      index: 0,
      level: 1,
      siblings: 0,
    });
  });

  it.each([
    ['between two siblings', ['a', 'b', 'c'], 1, 1, null, 1, 1, 3],
    ['before all of them', ['a', 'b'], 0, 1, null, 0, 1, 2],
    ['after the last one', ['a', 'b'], 9, 1, null, 2, 1, 2],
    ['under the node before', ['a', 'b'], 1, 2, 'a', 0, 2, 0],
    ['no deeper than under the node before', ['a', 'b'], 1, 5, 'a', 0, 2, 0],
    ['no shallower than the node after', ['a', ' a1'], 1, 1, 'a', 0, 2, 1],
    ['out of a deep branch', ['a', ' a1', '  a2'], 3, 1, null, 1, 1, 1],
    ['halfway out of a deep branch', ['a', ' a1', '  a2', 'b'], 3, 2, 'a', 1, 2, 1],
    ['among the children of its parent only', ['a', ' a1', 'b', ' b1', ' b2'], 5, 2, 'b', 2, 2, 2],
  ])('%s', (_, names, gap, wanted, parent, index, level, siblings) => {
    expect(said(dropAt(rowsOf(...names), { gap, level: wanted }, 1))).toEqual({
      parent,
      index,
      level,
      siblings,
    });
  });
});

describe('gapOnKey', () => {
  const at = { gap: 2, level: 2 };

  it.each([
    ['ArrowUp', { gap: 1, level: 2 }],
    ['ArrowDown', { gap: 3, level: 2 }],
    ['Home', { gap: 0, level: 2 }],
    ['End', { gap: 5, level: 2 }],
    ['ArrowRight', { gap: 2, level: 3 }],
    ['ArrowLeft', { gap: 2, level: 1 }],
    ['x', null],
  ])('%s', (key, expected) => {
    expect(gapOnKey(key, at, 5, 'ltr')).toEqual(expected);
  });

  it('turns the levels round in RTL', () => {
    expect(gapOnKey('ArrowLeft', at, 5, 'rtl')).toEqual({ gap: 2, level: 3 });
    expect(gapOnKey('ArrowRight', at, 5, 'rtl')).toEqual({ gap: 2, level: 1 });
  });
});

describe('gapAtPoint', () => {
  const from = { x: 100, y: 0 };

  it('finds the row by its own line, not by everything that hangs from it', () => {
    const rows = rowsOf('a', ' a1', ' a2', ' a3', 'b');
    const gaps = [0, 1, 2, 3, 4].map(
      (line) => gapAtPoint(rows, { from, to: { x: 100, y: line * HEIGHT + 4 } }, 1, 'ltr').gap,
    );
    expect(gaps).toEqual([0, 1, 2, 3, 4]);
    expect(gapAtPoint(rows, { from, to: { x: 100, y: 999 } }, 1, 'ltr').gap).toBe(5);
  });

  it('stays among the mounted rows', () => {
    const rows = rowsOf('a', 'b', 'c', 'd', 'e').map((row, index) =>
      index === 0 || index === 4 ? { ...row, rect: null } : row,
    );
    const gapAt = (y: number) => gapAtPoint(rows, { from, to: { x: 100, y } }, 1, 'ltr').gap;
    expect([-50, 2 * HEIGHT + 4, 999].map(gapAt)).toEqual([1, 2, 4]);
  });

  it('goes one level deeper for each indent, from half of one', () => {
    const rows = rowsOf('a', ' a1', 'b');
    const levelAt = (x: number) => gapAtPoint(rows, { from, to: { x, y: 0 } }, 2, 'ltr').level;
    expect([100, 115, 125, 180, 60].map(levelAt)).toEqual([2, 2, 3, 4, 1]);
  });

  it('goes deeper to the left in RTL', () => {
    const rows = rowsOf('a', ' a1');
    expect(gapAtPoint(rows, { from, to: { x: 60, y: 0 } }, 1, 'rtl').level).toBe(2);
  });

  it('takes an indent of 24 pixels when the rows show none', () => {
    const rows = rowsOf('a', 'b');
    expect(gapAtPoint(rows, { from, to: { x: 124, y: 0 } }, 1, 'ltr').level).toBe(2);
    expect(gapAtPoint(rows, { from, to: { x: 111, y: 0 } }, 1, 'ltr').level).toBe(1);
  });
});
