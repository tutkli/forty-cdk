import { computed, DestroyRef, Directive, inject } from '@angular/core';

import { fortyWarn, hostButtonType, preventPointerFocus } from 'forty-cdk/core';

import { host, passTo } from 'forty-cdk/kit';
import { injectTree, injectTreeItem } from './tree-context';

/** `data-state` of what shows whether a node is checked. */
export function checkedState(state: boolean | 'mixed'): string {
  return state === 'mixed' ? 'indeterminate' : state ? 'checked' : 'unchecked';
}

/**
 * The box that shows whether a node is checked. Pressing it presses the node.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTreeItemCheckbox]',
  exportAs: 'forTreeItemCheckbox',
  host: {
    '[attr.type]': 'buttonType()',
    tabindex: '-1',
    'aria-hidden': 'true',
    '[attr.data-state]': 'state()',
    '[attr.data-disabled]': 'item.effectiveDisabled() ? "" : null',
  },
})
export class ForTreeItemCheckbox {
  private readonly buttonType = hostButtonType();
  private readonly item = injectTreeItem('ForTreeItemCheckbox');
  private readonly state = computed(() => checkedState(this.item.checkState()));

  constructor() {
    const self = host();
    const tree = injectTree('ForTreeItemCheckbox');
    passTo(tree.nodes);
    const release = tree.pressesNode(self.element);
    inject(DestroyRef).onDestroy(release);
    preventPointerFocus();
    self.on('click', () => {
      if ((typeof ngDevMode === 'undefined' || ngDevMode) && !this.item.selectable()) {
        fortyWarn({
          code: 'FORCDK-KIT-TREE-006',
          message: `[forTreeItemCheckbox] was clicked inside the [selectable]="false" node "${String(this.item.value())}", so the click selects nothing.`,
          cause: 'The node cannot be selected, but the checkbox looks as if it could.',
          fix:
            'Remove [forTreeItemCheckbox] from the structural node. To show its roll-up, read ' +
            'checkState() off the node instead (#item="forTreeItem").',
        });
      }
    });
  }
}
