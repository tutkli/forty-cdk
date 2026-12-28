import {
  booleanAttribute,
  computed,
  Directive,
  inject,
  input,
  type InputSignal,
  type Signal,
  signal,
} from '@angular/core';

import { accessibleTextContent, assertInputBound, type Unset, unsetInput } from 'forty-cdk/core';

import { host, item, role } from 'forty-cdk/kit';
import { FOR_TREE_ITEM_CONTEXT, type ForTreeNode, injectTree, levelUnder } from './tree-context';
import { warnOfIgnoredInputs } from './tree-ignored-inputs';

/**
 * One node of a Tree. A node inside another one hangs from it.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTreeItem]',
  exportAs: 'forTreeItem',
  host: {
    '[attr.data-state]': 'expandable() ? (expanded() ? "open" : "closed") : null',
    '[attr.data-selected]': 'selected() ? "" : null',
    '[attr.data-checked]': 'checkable() ? checkState() : null',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-highlighted]': 'highlighted() ? "" : null',
  },
  providers: [{ provide: FOR_TREE_ITEM_CONTEXT, useExisting: ForTreeItem }],
})
export class ForTreeItem<T = string> implements ForTreeNode<T> {
  readonly #self = host();
  readonly #tree = injectTree<T>('ForTreeItem');
  /** The node it hangs from. */
  readonly parent = this.#parentInTree();

  /** The value that identifies it. Required. */
  readonly value: InputSignal<T | Unset> = input(unsetInput<T>());
  /** Whether it is disabled. With `items`, `isItemDisabled` says it instead. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Whether it can be selected. With `items`, `isItemSelectable` says it instead. */
  readonly _selectable = input(true, { alias: 'selectable', transform: booleanAttribute });
  /** What typing looks for. Default: the text of its label. With `items`, `itemToLabel` says it. */
  readonly textValue = input<string>('');

  /** The element that names it, if any. */
  readonly label = signal<HTMLElement | null>(null);
  /** How many controls open it. */
  readonly toggles = signal(0);

  readonly #node: Signal<ForTreeNode<T>> = computed(() => this.#tree.nodeOf(this));
  /** Depth, from the `firstLevel` of the tree. */
  readonly level: Signal<number> = computed(() => {
    const node = this.#node();
    return node === this ? levelUnder(this.parent, this.#tree) : node.level();
  });
  /** Whether other nodes can hang from it. */
  readonly expandable = computed(() =>
    this.#tree.virtual() ? this.#node().expandable() : this.toggles() > 0,
  );
  /** Whether it can be selected. */
  readonly selectable: Signal<boolean> = computed(() => {
    const node = this.#node();
    return node === this ? this._selectable() : node.selectable();
  });
  /** Whether it shows what hangs from it. */
  readonly expanded = computed(() => this.#tree.isExpanded(this.value()));
  /** Whether it is selected. */
  readonly selected = computed(() => this.selectable() && this.#tree.isSelected(this.value()));
  /** Whether it is checked. With `cascade`, it is what the ones under it say. */
  readonly checkState = computed(() => this.#tree.checkState(this.value()));
  /** Whether it or the whole Tree is disabled. */
  readonly effectiveDisabled = computed(() => {
    const node = this.#node();
    return this.#tree.disabled() || (node === this ? this.disabled() : node.disabled());
  });
  /** Whether the user is on it, by pointer or by keyboard. */
  readonly highlighted = computed(() => this.#tree.highlight.host() === this.#self);
  protected readonly checkable = computed(
    () => this.#tree.selectionMode() === 'checkbox' && this.selectable(),
  );
  readonly #position = computed(() => this.#tree.positionOf(this), {
    equal: (a, b) => a?.at === b?.at && a?.of === b?.of,
  });
  readonly #hidden: Signal<boolean> = computed(
    () => this.parent !== null && (!this.parent.expanded() || this.parent.#hidden()),
  );

  constructor() {
    assertInputBound(this.value, 'kit-tree', '[forTreeItem]', 'value');
    if (typeof ngDevMode === 'undefined' || ngDevMode) {
      warnOfIgnoredInputs(this, this.#tree);
    }
    role('treeitem', {
      level: () => this.level(),
      posinset: () => this.#position()?.at ?? null,
      setsize: () => this.#position()?.of ?? null,
      expanded: () => (this.expandable() ? this.expanded() : null),
      selected: () => (this.selectable() && !this.checkable() ? this.selected() : null),
      checked: () => (this.checkable() ? this.checkState() : null),
    });
    item<ForTreeNode<T>>(this.#tree.nodes, {
      value: () => this,
      disabled: () => this.disabled() || this.#hidden(),
      search: () => {
        const label = this.label();
        return this.textValue() || (label ? accessibleTextContent(label) : '');
      },
    });
  }

  #parentInTree(): ForTreeItem<T> | null {
    const around = inject(FOR_TREE_ITEM_CONTEXT, { optional: true, skipSelf: true });
    const parent = around as unknown as ForTreeItem<T> | null;
    return parent && parent.#tree === this.#tree ? parent : null;
  }

  /** Opens or closes it as if the user did. */
  toggle(): void {
    if (this.expandable() && !this.effectiveDisabled()) {
      this.#tree.setExpanded(this.value(), !this.expanded());
    }
  }

  /** Selects it as if the user pressed it. */
  select(): void {
    if (!this.effectiveDisabled()) {
      this.#tree.select(this.value());
    }
  }

  /** Takes the user to it, unless it is disabled. */
  focus(): void {
    this.#tree.focusNode(this);
  }
}
