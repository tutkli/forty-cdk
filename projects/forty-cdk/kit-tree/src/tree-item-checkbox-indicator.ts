import { computed, Directive } from '@angular/core';

import { injectTreeItem } from './tree-context';
import { checkedState } from './tree-item-checkbox';

/**
 * The mark of a checked or partly checked node. Hidden while it is neither.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTreeItemCheckboxIndicator]',
  exportAs: 'forTreeItemCheckboxIndicator',
  host: {
    '[attr.data-state]': 'state()',
    '[attr.hidden]': 'shown() ? null : ""',
    '[style.display]': 'shown() ? null : "none"',
  },
})
export class ForTreeItemCheckboxIndicator {
  private readonly item = injectTreeItem('ForTreeItemCheckboxIndicator');
  private readonly shown = computed(() => this.item.checkState() !== false);
  private readonly state = computed(() => checkedState(this.item.checkState()));
}
