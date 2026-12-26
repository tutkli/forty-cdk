import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';

import { fromSurfaceIn } from 'forty-cdk/core';

import { injectTreeContext, injectTreeItemContext } from './tree-context';

/**
 * Pointer target for a `ForTreeItem` and the default typeahead text source.
 * Clicking it activates the node — the root's `(itemActivate)`, then the
 * selection unless that was vetoed — and moves roving focus to the `treeitem`
 * (focus stays on the item, never on the label). Place the
 * `[forTreeItemToggle]` and the node's visible text inside it. A press in an overlay written inside
 * it does not activate the node.
 */
@Directive({
  selector: '[forTreeItemLabel]',
  exportAs: 'forTreeItemLabel',
  host: {
    '(click)': 'onClick($event)',
  },
})
export class ForTreeItemLabel {
  readonly #tree = injectTreeContext('ForTreeItemLabel');
  readonly #item = injectTreeItemContext('ForTreeItemLabel');
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    this.#item.setLabel(this.#host.nativeElement);
    inject(DestroyRef).onDestroy(() => this.#item.setLabel(null));
  }

  private onClick(event: MouseEvent): void {
    if (fromSurfaceIn(this.#host.nativeElement, event)) {
      return;
    }
    this.#tree.activateItem(this.#item, event);
    this.#item.focusItem();
  }
}
