import {
  booleanAttribute,
  computed,
  Directive,
  ElementRef,
  inject,
  input,
  signal,
  type InputSignal,
} from '@angular/core';

import {
  accessibleTextContent,
  assertInputBound,
  cancelDefault,
  registerHandle,
  hostId,
  injectPointerMove,
  type DisabledRovingItemKeyOptions,
  handleDisabledRovingItemKey,
  navigateFromRovingItem,
  rovingTabStop,
  preventPointerFocus,
  resolveListNavigation,
  resolveTreeExpandCollapse,
  unsetInput,
  type Unset,
} from 'forty-cdk/core';
import {
  FOR_TREE_ITEM_CONTEXT,
  type ForTreeContainerContext,
  type ForTreeItemContext,
  type ForTreeItemHandle,
  injectTreeContainerContext,
  injectTreeContext,
} from './tree-context';
import { FOR_TREE_NODE_DRAG_CONTEXT } from './tree-node-drag';

/**
 * A single node in a `ForTree`. Carries the `role="treeitem"`, its ARIA state
 * (`aria-expanded` only when a `[forTreeItemToggle]` is registered, plus
 * `aria-selected` / `aria-level` / `aria-setsize` / `aria-posinset`), the
 * roving tab stop, and the full keyboard interaction.
 *
 * Apply on the structural element (typically `<li forTreeItem>`); place a
 * `[forTreeItemLabel]` inside as the pointer target and a `[forTreeGroup]`
 * (behind `@if`) for children.
 */
@Directive({
  selector: '[forTreeItem]',
  exportAs: 'forTreeItem',
  host: {
    role: 'treeitem',
    '[id]': 'id()',
    '[attr.aria-expanded]': 'expandable() ? (expanded() ? "true" : "false") : null',
    '[attr.aria-checked]': 'checkboxMode() && selectable() ? checkState() : null',
    '[attr.aria-selected]':
      'checkboxMode() || !selectable() ? null : (selected() ? "true" : "false")',
    '[attr.aria-level]': 'level()',
    '[attr.aria-setsize]': 'setsize()',
    '[attr.aria-posinset]': 'posinset()',
    '[attr.aria-disabled]': 'effectiveDisabled() ? "true" : null',
    '[attr.tabindex]': 'tabindex()',
    '[attr.data-state]': 'expandable() ? (expanded() ? "open" : "closed") : null',
    '[attr.data-selected]': 'selected() ? "" : null',
    '[attr.data-highlighted]': 'highlighted() ? "" : null',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-checked]': 'checkboxMode() && selectable() ? checkState() : null',
    '[attr.data-drop-position]': '_dropPosition()',
    '[attr.data-drop-invalid]': '_dropInvalid() ? "" : null',
    '(keydown)': 'onKeyDown($event)',
    '(focus)': 'onFocus()',
    '(pointerdown)': 'onPointerDown($event)',
  },
  providers: [{ provide: FOR_TREE_ITEM_CONTEXT, useExisting: ForTreeItem }],
})
export class ForTreeItem<T = string> implements ForTreeItemContext<T> {
  readonly #tree = injectTreeContext<T>('ForTreeItem');
  readonly #container = injectTreeContainerContext<T>('ForTreeItem');
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #drag = inject(FOR_TREE_NODE_DRAG_CONTEXT, { optional: true });

  /**
   * Stable identifier for this node, mirrored into `[(value)]` / `[(expanded)]`.
   *
   * Mandatory — an unbound item throws in dev mode.
   *
   * That seeding is what lets the item register **synchronously**, so its
   * `aria-posinset` / `aria-setsize` resolve from the container in the creation
   * pass — including a real server render, where `afterNextRender` never fires
   * and a deferred registration left the pre-hydration DOM claiming
   * `aria-posinset="0"` / `aria-setsize="0"`, values WAI-ARIA defines no meaning
   * for.
   */
  readonly value: InputSignal<T | Unset> = input(unsetInput<T>());

  /**
   * Disables this node: not selectable, skipped by keyboard navigation, and a
   * mouse press on it leaves focus where it was.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Whether this node takes part in selection. Set `false` for a structural
   * node — a group header that organises the list and is worth navigating to,
   * but is not itself an option.
   *
   * A non-selectable node emits no `aria-checked` / `aria-selected` (nor the
   * matching `data-*` hooks), never enters the root's `[(value)]`, and is
   * skipped when a cascade collects an ancestor's descendants — its own
   * descendants still cascade. It keeps everything else: `aria-level` /
   * `aria-setsize` / `aria-posinset`, `aria-expanded` when it carries a toggle,
   * and its place in arrow navigation, Home / End and typeahead.
   *
   * Orthogonal to {@link ForTreeItem.disabled}, which means "present but
   * unavailable" and removes the node from navigation.
   */
  readonly selectable = input(true, { transform: booleanAttribute });

  /**
   * Text override for this node's name — typeahead matching and drag
   * announcements alike. Falls back to the `[forTreeItemLabel]` element's
   * accessible text when empty (default).
   */
  readonly textValue = input<string>('');

  /**
   * Virtualized path: zero-based absolute index in the flattened visible-node list.
   * Leave unset (default `null`) outside the virtualized path.
   */
  readonly itemIndex = input<number | null>(null);

  /**
   * Virtualized path: tree depth of this node (1-based, matching `aria-level`).
   * When set, overrides the container-derived level in the virtualized path.
   * Leave unset outside the virtualized path.
   */
  readonly _levelInput = input<number | null>(null, { alias: 'level' });

  /**
   * Virtualized path: total number of siblings at this node's level (matching
   * `aria-setsize`). When set, overrides the container-derived setsize in the
   * virtualized path. Leave unset outside the virtualized path.
   */
  readonly _setSizeInput = input<number | null>(null, { alias: 'setSize' });

  /**
   * Virtualized path: 1-based position among siblings at this node's level
   * (matching `aria-posinset`). When set, overrides the container-derived
   * posinset in the virtualized path. Leave unset outside the virtualized path.
   */
  readonly _posInSetInput = input<number | null>(null, { alias: 'posInSet' });

  readonly #toggleCount = signal(0);
  readonly #childContainer = signal<ForTreeContainerContext<T> | null>(null);
  readonly #labelEl = signal<HTMLElement | null>(null);

  readonly id = hostId('for-tree-item');

  readonly #virtualized = computed(() => this.#tree.totalCount() !== undefined);

  /** True once a `[forTreeItemToggle]` registers, marking the node a parent (D4). */
  readonly expandable = computed(() => this.#toggleCount() > 0);
  readonly expanded = computed(() => this.#tree.isExpanded(this.value()));
  readonly selected = computed(() => this.selectable() && this.#tree.isSelected(this.value()));
  /** True when the root tree is in `'checkbox'` selection mode. */
  readonly checkboxMode = computed(() => this.#tree.selectionMode() === 'checkbox');
  /**
   * Tri-state checkbox status of this node — `'true'` / `'false'`, or `'mixed'`
   * when cascade is on and only some descendants are checked. Drives the
   * checkbox anatomy; meaningful only in `selectionMode="checkbox"`.
   */
  readonly checkState = computed(() => this.#tree.checkState(this.value()));

  /**
   * True when this node is the current keyboard-focused / active candidate.
   * In the roving-tabindex path tracks DOM focus; in the virtualized
   * activedescendant path tracks `aria-activedescendant`. Reflected as
   * `data-highlighted`.
   */
  readonly highlighted = computed(() => {
    const activeId = this.#tree.activeDescendantId();
    if (activeId !== null) return activeId === this.id();
    return this.#tree.isItemHighlighted(this.#host.nativeElement);
  });
  readonly effectiveDisabled = computed(() => this.disabled() || this.#tree.disabled());

  /** The live drop indicator when it anchors to this row, `null` otherwise. */
  private readonly _dropAnchor = computed(() => {
    const indicator = this.#drag?.dropIndicator();
    const equals = this.#tree.compareWith() as (a: unknown, b: unknown) => boolean;
    return indicator && equals(indicator.anchor, this.value()) ? indicator : null;
  });

  /**
   * Drop-indicator hook for `[forTreeNodeDrag]`: `'before'` / `'after'` when a live drag would
   * land adjacent to this row, `null` otherwise (and always `null` without a drag coordinator).
   * Reflected as `data-drop-position`.
   */
  private readonly _dropPosition = computed<'before' | 'after' | null>(
    () => this._dropAnchor()?.position ?? null,
  );

  /**
   * Whether `[canDrop]` refuses the drop this row anchors. Reflected as `data-drop-invalid`.
   */
  private readonly _dropInvalid = computed(() => this._dropAnchor()?.valid === false);

  readonly level = computed(() =>
    this.#virtualized() ? (this._levelInput() ?? this.#container.level()) : this.#container.level(),
  );
  readonly posinset = computed(() =>
    this.#virtualized()
      ? (this._posInSetInput() ?? this.#container.indexOfHost(this.#host.nativeElement) + 1)
      : this.#container.indexOfHost(this.#host.nativeElement) + 1,
  );
  readonly setsize = computed(() =>
    this.#virtualized()
      ? (this._setSizeInput() ?? this.#container.items().length)
      : this.#container.items().length,
  );

  private readonly tabindex = computed<-1 | 0>(() => {
    if (this.#virtualized()) {
      return -1;
    }
    return rovingTabStop({
      roving: this.#tree.roving,
      host: this.#host.nativeElement,
      disabled: this.effectiveDisabled(),
      selected: false,
      hasSelected: false,
      isFirstEnabled: this.#tree.isFirstFocusableItem(this.#host.nativeElement),
    });
  });

  /**
   * Reactive typeahead text exposed on the handle, so the root can fold a
   * per-node `Signal<string>` into its virtualized position snapshot instead of
   * reading the label's text from inside a `computed` of its own. That text is
   * not a signal, so a text-only change with no `[textValue]` change does not
   * refresh the snapshot entry.
   */
  readonly #typeaheadText = computed(() => {
    const labelEl = this.#labelEl();
    return this.textValue() || (labelEl ? accessibleTextContent(labelEl) : '');
  });

  constructor() {
    assertInputBound(this.value, 'tree', '[forTreeItem]', 'value');
    const handle: ForTreeItemHandle<T> = {
      host: this.#host.nativeElement,
      value: this.value,
      disabled: this.effectiveDisabled,
      selectable: this.selectable,
      expandable: this.expandable,
      childContainer: this.#childContainer.asReadonly(),
      textValue: this.textValue,
      labelEl: this.#labelEl.asReadonly(),
      typeaheadText: this.#typeaheadText,
      id: this.id,
      itemIndex: this.itemIndex,
      level: this.level,
    };
    registerHandle(
      handle,
      (h) => this.#container.registerItem(h),
      (h) => this.#container.unregisterItem(h),
    );
    preventPointerFocus((event) => this.effectiveDisabled() && this.#ownsPress(event));
    injectPointerMove((event) => this.#onPointerMove(event));
  }

  registerToggle(): () => void {
    this.#toggleCount.update((n) => n + 1);
    return () => this.#toggleCount.update((n) => n - 1);
  }

  setChildContainer(container: ForTreeContainerContext<T> | null): void {
    this.#childContainer.set(container);
  }

  setLabel(el: HTMLElement | null): void {
    this.#labelEl.set(el);
  }

  toggle(): void {
    if (!this.expandable() || this.effectiveDisabled()) {
      return;
    }
    this.#tree.setExpanded(this.value(), !this.expanded());
  }

  select(): void {
    if (this.effectiveDisabled() || !this.selectable()) {
      return;
    }
    this.#tree.select(this.value());
  }

  focusItem(): void {
    if (this.effectiveDisabled()) {
      return;
    }
    if (this.#virtualized()) {
      this.#tree.notifyItemClick(this.id());
      return;
    }
    this.#tree.roving.focusActive(this.#host.nativeElement);
  }

  private onFocus(): void {
    if (this.effectiveDisabled() || this.#virtualized()) {
      return;
    }
    this.#tree.notifyItemFocus(this.#host.nativeElement);
  }

  #onPointerMove(event: PointerEvent): void {
    if (this.effectiveDisabled() || !this.#ownsPress(event)) {
      return;
    }
    this.#tree.highlightFromPointer(this.#host.nativeElement, this.id());
  }

  private onPointerDown(event: PointerEvent): void {
    if (!this.#virtualized()) return;
    event.preventDefault();
  }

  #ownsPress(event: MouseEvent): boolean {
    const target = event.target;
    return (
      target instanceof Element && target.closest('[role="treeitem"]') === this.#host.nativeElement
    );
  }

  private onKeyDown(event: KeyboardEvent): void {
    const host = this.#host.nativeElement;
    // Tree items nest, so a keydown on a descendant bubbles through every
    // ancestor treeitem. Only the focused item (the event target) acts.
    if (event.target !== host) {
      return;
    }
    const tree = this.#tree;
    if (this.effectiveDisabled()) {
      if (event.key === '*' && !tree.disabled()) {
        cancelDefault(event);
        tree.expandSiblings(host);
        return;
      }
      handleDisabledRovingItemKey(event, this.#keyOptions());
      return;
    }

    if (tree.multiple()) {
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.shiftKey &&
        !event.altKey &&
        (event.key === 'a' || event.key === 'A')
      ) {
        cancelDefault(event);
        tree.selectAll();
        return;
      }
      if (event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const action = resolveListNavigation(event, {
          orientation: tree.orientation(),
          dir: tree.dir(),
        });
        if (action === 'next' || action === 'prev') {
          cancelDefault(event);
          tree.extendByArrow(host, action);
          return;
        }
        if (event.key === ' ' || event.key === 'Spacebar') {
          cancelDefault(event);
          tree.selectRangeToFocused(host);
          return;
        }
      }
    }

    if (event.key === ' ' && tree.handleTypeahead(event)) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      cancelDefault(event);
      tree.activateItem(this, event);
      return;
    }
    if (event.key === '*') {
      cancelDefault(event);
      tree.expandSiblings(host);
      return;
    }

    if (navigateFromRovingItem(event, this.#keyOptions()) || this.#expandOrCollapse(event)) {
      return;
    }

    tree.handleTypeahead(event);
  }

  #expandOrCollapse(event: KeyboardEvent): boolean {
    const tree = this.#tree;
    const intent = resolveTreeExpandCollapse(event, {
      orientation: tree.orientation(),
      dir: tree.dir(),
    });
    if (intent === null) {
      return false;
    }
    cancelDefault(event);
    if (intent === 'expand') {
      tree.expandOrEnter(this.#host.nativeElement);
    } else {
      tree.collapseOrLeave(this.#host.nativeElement);
    }
    return true;
  }

  #keyOptions(): DisabledRovingItemKeyOptions {
    return {
      groupDisabled: this.#tree.disabled(),
      orientation: this.#tree.orientation(),
      dir: this.#tree.dir(),
      navigate: (action) => this.#tree.navigate(this.#host.nativeElement, action),
      typeahead: (e) => this.#expandOrCollapse(e) || this.#tree.handleTypeahead(e),
    };
  }
}
