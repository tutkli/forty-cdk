import { effect, type Signal } from '@angular/core';

import { fortyWarn, isUnset } from 'forty-cdk/core';

import type { ForTree } from './tree';
import type { ForTreeNode } from './tree-context';

interface OwnInputs<T> extends ForTreeNode<T> {
  readonly disabled: Signal<boolean>;
  readonly _selectable: Signal<boolean>;
  readonly textValue: Signal<string>;
}

const WARNED = new WeakSet<object>();

/**
 * Warns once per tree of a node whose own inputs say something else than the functions of `items`,
 * which are the ones that count.
 */
export function warnOfIgnoredInputs<T>(item: OwnInputs<T>, tree: ForTree<T>): void {
  effect(() => {
    const value = item.value();
    if (!tree.virtual() || isUnset(value) || WARNED.has(tree) || tree.nodeOf(item) === item) {
      return;
    }
    const text = item.textValue();
    const ignored = [
      item.disabled() && !tree.isItemDisabled()(value) && ['[disabled]', '[isItemDisabled]'],
      !item._selectable() &&
        tree.isItemSelectable()(value) && ['[selectable]', '[isItemSelectable]'],
      text && text !== tree.itemToLabel()(value) && ['[textValue]', '[itemToLabel]'],
    ].filter((pair) => !!pair);
    if (ignored.length > 0) {
      WARNED.add(tree);
      const names = ignored.map(([own]) => own).join(', ');
      fortyWarn({
        code: 'FORCDK-KIT-TREE-007',
        message: `[forTreeItem] "${String(value)}" binds ${names}, which a tree with [items] does not read.`,
        cause:
          'Most nodes of [items] are not mounted, so the tree asks functions instead of nodes.',
        fix: `Bind ${ignored.map(([, of]) => of).join(', ')} on [forTree].`,
      });
    }
  });
}
