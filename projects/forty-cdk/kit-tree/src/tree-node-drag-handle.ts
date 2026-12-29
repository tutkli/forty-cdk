import { Directive } from '@angular/core';

import { dragHandle } from 'forty-cdk/kit';
import { injectTree, injectTreeItem, injectTreeNodeDrag } from './tree-context';

/**
 * Handle of a node: with one, the pointer drags the node only from it. The keyboard does not need it.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTreeNodeDragHandle]',
  exportAs: 'forTreeNodeDragHandle',
  host: { '[style.touch-action]': 'handle.handleTouchAction()' },
})
export class ForTreeNodeDragHandle {
  readonly #drag = injectTreeNodeDrag('ForTreeNodeDragHandle');
  readonly #tree = injectTree('ForTreeNodeDragHandle');
  readonly #item = injectTreeItem('ForTreeNodeDragHandle');
  private readonly handle = dragHandle(
    this.#drag.drag,
    () => this.#item.effectiveDisabled() || this.#tree.virtual(),
  );
}
