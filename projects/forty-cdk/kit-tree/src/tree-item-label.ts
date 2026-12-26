import { DestroyRef, Directive, inject } from '@angular/core';

import { host, passTo } from 'forty-cdk/kit';
import { injectTree, injectTreeItem } from './tree-context';

/**
 * The visible name of a node. Pressing it presses the node.
 *
 * @experimental It can change in any version.
 */
@Directive({ selector: '[forTreeItemLabel]', exportAs: 'forTreeItemLabel' })
export class ForTreeItemLabel {
  constructor() {
    const { element } = host();
    const { label } = injectTreeItem('ForTreeItemLabel');
    label.set(element);
    const tree = injectTree('ForTreeItemLabel');
    passTo(tree.nodes, ['click']);
    const release = tree.pressesNode(element);
    inject(DestroyRef).onDestroy(() => {
      release();
      label.set(null);
    });
  }
}
