import { DestroyRef, Directive, inject } from '@angular/core';

import { hostButtonType, preventPointerFocus } from 'forty-cdk/core';

import { host, ReplayedEvents } from 'forty-cdk/kit';
import { injectTreeItem } from './tree-context';

/**
 * Shows or hides what hangs from a node with the pointer. The keyboard does it from the node.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTreeItemToggle]',
  exportAs: 'forTreeItemToggle',
  hostDirectives: [ReplayedEvents],
  host: {
    '[attr.type]': 'buttonType()',
    tabindex: '-1',
    'aria-hidden': 'true',
    '[attr.data-state]': 'item.expanded() ? "open" : "closed"',
  },
})
export class ForTreeItemToggle {
  private readonly self = host();
  private readonly buttonType = hostButtonType();
  private readonly item = injectTreeItem('ForTreeItemToggle');

  constructor() {
    const { toggles } = this.item;
    toggles.update((count) => count + 1);
    inject(DestroyRef).onDestroy(() => toggles.update((count) => count - 1));
    preventPointerFocus();
    this.self.on('click', () => {
      this.item.toggle();
      this.item.focus();
      return true;
    });
  }
}
