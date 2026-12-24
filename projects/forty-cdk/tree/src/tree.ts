import {
  booleanAttribute,
  computed,
  Directive,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  type Signal,
} from '@angular/core';

import {
  assertVirtualizedSelectionFollowsFocusSupported,
  bucketedFind,
  cancelDefault,
  Collection,
  createPointerHighlight,
  createVetoableNativeEvent,
  defaultCompareWith,
  isInArray,
  isUnset,
  selectionMembership,
  type ListNavigationAction,
  resolveCommittedPosition,
  resolveListNavigation,
  resolveTreeExpandCollapse,
  type WritingDirection,
  RovingTabindex,
  injectRovingFocusRestore,
  injectReflectedDirection,
  injectTextDirection,
  injectTypeahead,
  hostAriaLabel,
  type Unset,
  unsetInput,
} from 'forty-cdk/core';
import { type FocusModel, RovingFocusModel } from './focus-model';
import {
  FOR_TREE_CONTAINER_CONTEXT,
  FOR_TREE_CONTEXT,
  type ForTreeContainerContext,
  type ForTreeContext,
  type ForTreeItemContext,
  type ForTreeItemHandle,
  type ForTreeVisibleNode,
  type TreeVirtualization,
  type TreeVirtualizationHost,
} from './tree-context';
import type { ForTreeItemActivateEvent } from './tree-item-activate-event';
import { FOR_TREE_DEFAULTS } from 'forty-cdk/defaults';
import { TreeSelection } from './tree-selection';

type VisibleEntry<T> = ForTreeVisibleNode<T>;

/**
 * Headless implementation of the
 * [WAI-ARIA Tree View pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/).
 *
 * A nested tree (`role="tree"` → `treeitem` → `group` → `treeitem`) with
 * `@if`-driven expansion, roving-tabindex focus management (APG Approach A —
 * DOM focus rides the `treeitem`), typeahead, RTL arrow mirroring, and full
 * `aria-level` / `aria-setsize` / `aria-posinset` wiring.
 *
 * Two orthogonal models, both keyed by the node value type `T` (default
 * `string`, inferred from `[(value)]` / `[(expanded)]`):
 * - `value` — selected node values; single mode (default) keeps 0 or 1
 *   element, multi mode accumulates.
 * - `expanded` — open parent node values; always multi (no single mode).
 *
 * Single-select consumers read the sole value through {@link ForTree.selected}
 * instead of unwrapping `value()[0]`.
 *
 * @example
 * ```html
 * <ul forTree [(value)]="selected" [(expanded)]="expanded" aria-label="Files">
 *   <ng-container [ngTemplateOutlet]="node" [ngTemplateOutletContext]="{ $implicit: root }" />
 * </ul>
 * ```
 */
@Directive({
  selector: '[forTree]',
  exportAs: 'forTree',
  host: {
    role: 'tree',
    '[attr.aria-label]': 'resolvedAriaLabel()',
    '[attr.aria-multiselectable]': 'multiSelect() ? "true" : null',
    '[attr.aria-orientation]': 'orientation()',
    '[attr.aria-disabled]': 'disabled() ? "true" : null',
    '[attr.data-orientation]': 'orientation()',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.dir]': 'reflectedDir()',
    '[attr.aria-activedescendant]': 'activeDescendantId()',
    '[attr.tabindex]': 'hostTabindex()',
    '(keydown)': 'onHostKeyDown($event)',
    '(focusin)': 'onHostFocusIn()',
    '(pointerleave)': 'onPointerLeave()',
  },
  providers: [
    { provide: FOR_TREE_CONTEXT, useExisting: ForTree },
    { provide: FOR_TREE_CONTAINER_CONTEXT, useExisting: ForTree },
  ],
})
export class ForTree<T = string> implements ForTreeContext<T>, ForTreeContainerContext<T> {
  readonly #defaults = inject(FOR_TREE_DEFAULTS);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  /**
   * Two-way bindable. Selected node values. Single mode keeps the array at
   * length <= 1. The `model()` change emitter (`(valueChange)`) fires only on
   * internal selection changes (node activation or `selectionFollowsFocus`
   * navigation), never on consumer writes via `[(value)]`.
   */
  readonly value = model<readonly T[]>([]);

  /**
   * Two-way bindable. Open (expanded) parent node values, keyed by the same
   * node value type as {@link ForTree.value} — the shape `ForTable.expanded`
   * uses for its open parent rows. Always multi — any number of nodes can be
   * open. The `model()` change emitter (`(expandedChange)`) fires only on
   * internal expand / collapse, never on consumer writes via `[(expanded)]`.
   */
  readonly expanded = model<readonly T[]>([]);

  /**
   * Equality comparator for node values, resolving every identity question the
   * tree asks — selection and expansion membership, cascade descendants, the
   * range anchor, and drag-drop drop resolution. Defaults to `===`, which is
   * correct for the default `string` node values; supply an id-based comparator
   * for object values: `[compareWith]="(a, b) => a.id === b.id"`.
   */
  readonly compareWith = input<(a: T, b: T) => boolean>(defaultCompareWith);

  /**
   * When true, multiple nodes can be selected. Single mode (default) replaces.
   *
   * Multi-select range keyboard (Shift+Arrow, Shift+Space, Ctrl/Cmd+A) is not
   * supported together with virtualization (`[forTreeVirtualized]` with `totalCount` set): range selection
   * needs the full set of enabled nodes across the range, which is unavailable
   * while the list is partially unmounted. Pressing one of those combinations on
   * a virtualized multi-select tree throws in dev mode. Use
   * `selectionMode="checkbox"` for multi-select over large virtualized trees.
   */
  readonly multiple = input(false, { transform: booleanAttribute });

  /** Disables the whole tree: nodes are not selectable and report `aria-disabled`. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Navigation axis. `'vertical'` (default) uses ArrowUp/Down for movement. */
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');

  /**
   * Selection presentation. `'highlight'` (default) keeps the `aria-selected`
   * contract; `'checkbox'` switches each `treeitem` to `aria-checked` and is
   * inherently multi-select (each node toggles independently).
   */
  readonly selectionMode = input<'highlight' | 'checkbox'>('highlight');

  private readonly multiSelect = computed(
    () => this.multiple() || this.selectionMode() === 'checkbox',
  );

  /**
   * Enables cascade selection in `selectionMode="checkbox"`: checking or
   * unchecking a node propagates to all its descendants, and a parent derives
   * `aria-checked="mixed"` when only some descendants are checked. A cascade
   * never checks or unchecks a mounted disabled node, and a toggle follows the
   * descendants it can write: when all of them are checked it unchecks them,
   * otherwise it checks them. Toggling a node also keeps each mounted ancestor's
   * own entry in `value` in step, so an ancestor is present exactly when all its
   * descendants are, disabled ones included; a disabled ancestor, or one outside
   * a virtualized window, is left as it is. The `multiple` shortcuts
   * (Shift+Arrow, Shift+Space, Ctrl/Cmd+A) cascade the same way. Ignored in
   * `'highlight'` mode. Requires {@link ForTree.descendantsOf}. Default `false`.
   */
  readonly cascade = input(false, { transform: booleanAttribute });

  /**
   * Returns the selectable descendant values of a node (excluding the node
   * itself), used to cascade selection and derive `'mixed'` across collapsed —
   * possibly unmounted — subtrees. **Required** when {@link ForTree.cascade} is
   * `true`; the tree throws a `[forty-cdk/tree]` error otherwise.
   *
   * Leave out the values of any `[selectable]="false"` node: a mounted one is
   * dropped here anyway, but an unmounted one the tree cannot see would hold
   * its ancestors at `'mixed'` forever.
   *
   * Keep a disabled descendant in the list: it counts toward its ancestors'
   * state, and a cascade leaves it as it is while it is mounted. A disabled node
   * in a collapsed subtree is unknown to the tree and is checked or unchecked
   * with it, unless it is left out here, which also stops it counting.
   */
  readonly descendantsOf = input<(value: T) => readonly T[]>();

  /**
   * Emitted once per press on a node — a click on its `[forTreeItemLabel]` or
   * `[forTreeItemCheckbox]`, or `Enter` / `Space` on the focused node, on the
   * roving and the virtualized path alike — before the selection is applied.
   * `event` is the `click` or `keydown` of that press.
   *
   * Calling `preventDefault()` skips the selection, so `[(value)]` stays as it
   * was and `(valueChange)` does not fire; focus (or `aria-activedescendant`)
   * still moves to the node. Fires for a `[selectable]="false"` node too, where
   * the press selects nothing and `preventDefault()` has nothing to veto. Never
   * fires for a disabled node, nor for {@link ForTree.select} called directly.
   */
  readonly itemActivate = output<ForTreeItemActivateEvent<T>>();

  /**
   * Manual `aria-label` for the tree. Use this when no visible label element
   * exists; otherwise prefer pointing `aria-labelledby` at one. A `null`
   * (default) or empty value emits no attribute.
   */
  readonly ariaLabel = input<string | null>(null);

  private readonly resolvedAriaLabel = hostAriaLabel(() => this.ariaLabel() || null);

  /**
   * Writing direction. When unset (default `null`), the inherited ambient direction is resolved
   * from the nearest ancestor carrying a `dir` attribute (or `<html dir>`), defaulting to `'ltr'`.
   * An explicit `[dir]` always wins. The resolved value is reflected to the host `dir` attribute
   * when a direction is set or declared, and swaps the expand / collapse arrow semantics in RTL.
   */
  readonly _dirInput = input<WritingDirection | null>(null, { alias: 'dir' });
  readonly dir = injectTextDirection(this._dirInput);
  private readonly reflectedDir = injectReflectedDirection(this._dirInput);

  /**
   * Single-mode only: when true, every keyboard focus move (arrow navigation,
   * entering a child, leaving to the parent, a typeahead match) also selects
   * the focused node. Ignored under `multiple` or `selectionMode="checkbox"`,
   * where a move never changes the value. When unset (default `undefined`), falls back to
   * `ForTreeDefaults.selectionFollowsFocus` from the surrounding `provideForTreeDefaults` scope
   * (`false` unless configured).
   *
   * Not supported together with virtualization (`[forTreeVirtualized]` with
   * `totalCount` set): the virtualized `aria-activedescendant` focus model resolves off-window
   * navigation targets asynchronously, so selection cannot follow focus there
   * without deriving the committed value from a render side effect. A virtualized tree does not
   * inherit the scope default, and keyboard-navigating a virtualized single-select tree that binds
   * it to `true` throws in dev mode, from the move the combination degrades.
   *
   * The input is aliased to `selectionFollowsFocus`; read the effective value through the public
   * `selectionFollowsFocus` computed below.
   */
  readonly _selectionFollowsFocusInput = input(undefined, {
    alias: 'selectionFollowsFocus',
    transform: (v: unknown): boolean | undefined => (v == null ? undefined : booleanAttribute(v)),
  });

  /** Effective `selectionFollowsFocus`: the input when set, else the scope default. */
  readonly selectionFollowsFocus = computed<boolean>(
    () => this._selectionFollowsFocusInput() ?? this.#defaults.selectionFollowsFocus,
  );

  /**
   * Read-only single-select convenience view of {@link value}. Returns the
   * sole selected value when exactly one node is selected, otherwise `null`
   * (empty selection, or multiple selections in `multiple` mode).
   */
  readonly selected = computed<T | null>(() => {
    const v = this.value();
    return v.length === 1 ? v[0]! : null;
  });

  /** Root container hosts level-1 items. */
  readonly level = signal(1);
  readonly roving = new RovingTabindex(() => this.#visibleHandles(), { fallback: 'nearest' });

  readonly #typeahead = injectTypeahead();
  readonly #items = new Collection<ForTreeItemHandle<T>>();
  readonly #anchorValue = signal<T | null>(null);
  readonly #isSelected = selectionMembership(this.value, this.compareWith);
  readonly #isExpanded = selectionMembership(this.expanded, this.compareWith);

  readonly items = this.#items.items;

  readonly #visibleEntries = computed<readonly VisibleEntry<T>[]>(() => {
    const isOpen = this.#isExpanded();
    const result: VisibleEntry<T>[] = [];
    const walk = (container: ForTreeContainerContext<T>, parentHost: HTMLElement | null): void => {
      for (const handle of container.items()) {
        const value = handle.value();
        if (isUnset(value)) {
          continue;
        }
        result.push({ handle, value, parentHost });
        if (isOpen(value)) {
          const child = handle.childContainer();
          if (child) {
            walk(child, handle.host);
          }
        }
      }
    };
    walk(this, null);
    return result;
  });

  /**
   * Flattened currently-visible nodes in DOM order, each with its resolved parent host. Exposed for
   * drag-drop composition (`[forTreeNodeDrag]`). Reflects expansion: collapsed subtrees are absent,
   * and so is an item whose `[value]` binding is not written yet — it folds in on the run that
   * writes it.
   */
  readonly visibleNodes: Signal<readonly ForTreeVisibleNode<T>[]> = this.#visibleEntries;

  readonly #visibleHandles = computed(() => this.#visibleEntries().map((entry) => entry.handle));

  readonly #nonSelectableValues = computed<readonly T[]>(() =>
    this.#visibleEntries()
      .filter((entry) => !entry.handle.selectable())
      .map((entry) => entry.value),
  );

  readonly #isNonSelectable = selectionMembership(this.#nonSelectableValues, this.compareWith);

  /**
   * The first enabled visible item, found by a pre-order walk that returns at the first hit, so it
   * depends only on the items it visited rather than on every visible item.
   */
  readonly #firstEnabledVisible = computed(() =>
    this.#firstEnabledVisibleIn(this, this.#isExpanded()),
  );

  /** Per container, the first selected enabled visible host under it; built on first read. */
  readonly #firstSelectedByContainer = new WeakMap<
    ForTreeContainerContext<T>,
    Signal<HTMLElement | null>
  >();

  readonly #firstSelectedHost = computed<HTMLElement | null>(() =>
    this.value().length === 0 ? null : this.#firstSelectedIn(this),
  );

  readonly #virtualization = signal<TreeVirtualization<T> | null>(null);

  readonly #virtualized = computed(() => this.#virtualization()?.totalCount() !== undefined);

  /**
   * Length of the flattened visible-node list while a `[forTreeVirtualized]`
   * virtualizes the tree, `undefined` in the roving-tabindex path.
   */
  readonly totalCount = computed(() => this.#virtualization()?.totalCount());

  readonly #active = signal<{ readonly id: string; readonly value: T | Unset } | null>(null);

  readonly #activeId = computed<string | null>(() => {
    const active = this.#active();
    if (active === null) {
      return null;
    }
    const items = this.#items.items();
    const target = active.value;
    if (isUnset(target)) {
      return items.some((handle) => handle.id() === active.id) ? active.id : null;
    }
    const equals = this.compareWith();
    const shown = items.find((handle) => {
      const value = handle.value();
      return !isUnset(value) && equals(value, target);
    });
    return shown ? shown.id() : null;
  });

  readonly #pointer = createPointerHighlight({
    items: () => this.#visibleHandles(),
    activeDescendant: {
      active: () => this.#virtualized(),
      claim: (id) => this.#setActiveId(id),
    },
  });

  /**
   * The active node's `id` when using the activedescendant focus model,
   * `null` in the roving-tabindex path. The host reflects this as
   * `aria-activedescendant`; items read it to compute `data-highlighted`.
   */
  readonly activeDescendantId = computed<string | null>(() =>
    this.#virtualized() ? this.#activeId() : null,
  );

  /**
   * Tabindex for the tree host. In the virtualized path the host is always the
   * single tab stop. In the roving path the host carries no tabindex (items own
   * their own tab stop). A disabled tree is never tabbable.
   */
  private readonly hostTabindex = computed<'0' | null>(() => {
    if (this.disabled()) return null;
    return this.#virtualized() ? '0' : null;
  });

  readonly #selection = new TreeSelection<T>({
    value: this.value,
    expanded: this.expanded,
    compareWith: this.compareWith,
    selectedMembership: this.#isSelected,
    multiple: this.multiple,
    multiSelect: this.multiSelect,
    disabled: this.disabled,
    selectionMode: this.selectionMode,
    cascade: this.cascade,
    descendantsOf: this.descendantsOf,
    visibleNodes: this.#visibleEntries,
    isSelectable: (value) => this.#isSelectable(value),
    roving: this.roving,
    setValue: (next) => this.value.set(next),
    setExpanded: (next) => this.expanded.set(next),
    anchorValue: () => this.#anchorValue(),
    setAnchorValue: (value) => this.#anchorValue.set(value),
  });

  #rovingModel: RovingFocusModel<T> | null = null;

  /** The virtualized focus model; only reached while {@link #virtualized} holds. */
  #virtualModel(): TreeVirtualization<T> {
    return this.#virtualization()!;
  }

  #setActiveId(id: string | null): void {
    const handle = id === null ? undefined : this.#items.items().find((h) => h.id() === id);
    if (handle) {
      this.#virtualization()?.resume.retain(handle.itemIndex(), handle.value());
    } else {
      this.#virtualization()?.resume.clear();
    }
    this.#active.set(id === null ? null : { id, value: handle ? handle.value() : unsetInput<T>() });
  }

  private registerVirtualization(virtualization: TreeVirtualization): TreeVirtualizationHost {
    this.#virtualization.set(virtualization as unknown as TreeVirtualization<T>);
    return {
      items: this.#items.items,
      typeahead: this.#typeahead,
      getActiveId: () => this.#activeId(),
      setActiveId: (id) => this.#setActiveId(id),
      suppressPointer: () => this.#pointer.suppress(),
    };
  }

  #focusModel(): FocusModel<T> {
    if (this.#virtualized()) {
      return this.#virtualModel().focusModel();
    }
    return (this.#rovingModel ??= new RovingFocusModel<T>({
      roving: this.roving,
      typeahead: this.#typeahead,
      visibleNodes: this.#visibleEntries,
      visibleHandles: this.#visibleHandles,
      selectOnFocus: (value) => {
        if (this.selectionFollowsFocus() && !this.multiSelect() && !isUnset(value)) {
          this.value.set([value]);
          this.#anchorValue.set(value);
        }
      },
      beforeKeyboardMove: () => this.#pointer.suppress(),
    }));
  }

  constructor() {
    injectRovingFocusRestore(this.roving);
  }

  isExpanded(value: T | Unset): boolean {
    return !isUnset(value) && this.#isExpanded()(value);
  }

  isSelected(value: T | Unset): boolean {
    return !isUnset(value) && this.#isSelected()(value);
  }

  /**
   * Whether a value belongs to a mounted node that declined selection
   * (`[selectable]="false"`). Unmounted nodes are unknowable here, which is why
   * {@link ForTree.descendantsOf} is documented to return selectable values only.
   */
  #isSelectable(value: T): boolean {
    return !this.#isNonSelectable()(value);
  }

  /**
   * Tri-state check status of a node in `selectionMode="checkbox"`. Without
   * cascade (or in `'highlight'` mode) returns `'true'` / `'false'` by direct
   * membership. With cascade a parent returns `'true'` when all its descendants
   * are checked, `'false'` when none are, and `'mixed'` otherwise.
   *
   * An item whose `[value]` binding is not written yet reports `'false'`, and
   * your `descendantsOf` is never called for it.
   */
  checkState(value: T | Unset): 'true' | 'false' | 'mixed' {
    if (isUnset(value)) {
      return 'false';
    }
    return this.#selection.checkState(value);
  }

  /**
   * Open or close a node. An item whose `[value]` binding is not written yet is
   * ignored, so it never enters the `expanded` model.
   */
  setExpanded(value: T | Unset, open: boolean): void {
    if (isUnset(value)) {
      return;
    }
    const current = this.expanded();
    const equals = this.compareWith();
    const has = isInArray(current, value, equals);
    if (open && !has) {
      this.expanded.set([...current, value]);
    } else if (!open && has) {
      this.expanded.set(current.filter((v) => !equals(v, value)));
    }
  }

  /**
   * Single mode replaces the selection; multi and checkbox modes toggle the
   * value. An item whose `[value]` binding is not written yet is dropped, and
   * so is one belonging to a `[selectable]="false"` node.
   */
  select(value: T | Unset): void {
    if (isUnset(value)) {
      return;
    }
    this.#selection.select(value);
  }

  navigate(currentItem: HTMLElement, action: ListNavigationAction): void {
    if (this.disabled()) {
      return;
    }
    this.#assertSelectionFollowsFocusSupported();
    this.#focusModel().navigate(action, currentItem);
  }

  expandOrEnter(currentItem: HTMLElement): void {
    if (this.disabled()) {
      return;
    }
    const model = this.#focusModel();
    const cur = model.current(currentItem);
    if (!cur || !cur.expandable) {
      return;
    }
    if (!this.isExpanded(cur.value)) {
      if (cur.disabled) {
        return;
      }
      model.resumeActive();
      this.setExpanded(cur.value, true);
      return;
    }
    this.#assertSelectionFollowsFocusSupported();
    model.enterChild(currentItem);
  }

  collapseOrLeave(currentItem: HTMLElement): void {
    if (this.disabled()) {
      return;
    }
    const model = this.#focusModel();
    const cur = model.current(currentItem);
    if (!cur) {
      return;
    }
    if (!cur.disabled && cur.expandable && this.isExpanded(cur.value)) {
      model.resumeActive();
      this.setExpanded(cur.value, false);
      return;
    }
    this.#assertSelectionFollowsFocusSupported();
    model.moveToParent(currentItem);
  }

  expandSiblings(currentItem: HTMLElement): void {
    this.#selection.expandSiblings(currentItem);
  }

  extendByArrow(currentItem: HTMLElement, action: 'next' | 'prev'): void {
    this.#selection.extendByArrow(currentItem, action);
  }

  selectRangeToFocused(currentItem: HTMLElement): void {
    this.#selection.selectRangeToFocused(currentItem);
  }

  selectAll(): void {
    this.#selection.selectAll();
  }

  handleTypeahead(event: KeyboardEvent): boolean {
    return this.#focusModel().handleTypeahead(event, () =>
      this.#assertSelectionFollowsFocusSupported(),
    );
  }

  #firstEnabledVisibleIn(
    container: ForTreeContainerContext<T>,
    isOpen: (value: T) => boolean,
  ): HTMLElement | null {
    for (const handle of container.items()) {
      const value = handle.value();
      if (isUnset(value)) {
        continue;
      }
      if (!handle.disabled()) {
        return handle.host;
      }
      const child = isOpen(value) ? handle.childContainer() : null;
      const host = child ? this.#firstEnabledVisibleIn(child, isOpen) : null;
      if (host) {
        return host;
      }
    }
    return null;
  }

  #firstSelectedIn(container: ForTreeContainerContext<T>): HTMLElement | null {
    let found = this.#firstSelectedByContainer.get(container);
    if (!found) {
      const first = bucketedFind(
        container.items,
        (handle) => this.#selectedHostUnder(handle) !== null,
      );
      found = computed(() => {
        const handle = first();
        return handle ? this.#selectedHostUnder(handle) : null;
      });
      this.#firstSelectedByContainer.set(container, found);
    }
    return found();
  }

  #selectedHostUnder(handle: ForTreeItemHandle<T>): HTMLElement | null {
    const value = handle.value();
    if (isUnset(value)) {
      return null;
    }
    if (!handle.disabled() && this.#isSelected()(value)) {
      return handle.host;
    }
    if (!this.#isExpanded()(value)) {
      return null;
    }
    const child = handle.childContainer();
    return child ? this.#firstSelectedIn(child) : null;
  }

  isFirstFocusableItem(el: HTMLElement): boolean {
    const firstSelected = this.#firstSelectedHost();
    if (firstSelected) {
      return firstSelected === el;
    }
    return this.#firstEnabledVisible() === el;
  }

  private onHostKeyDown(event: KeyboardEvent): void {
    if (!this.#virtualized() || this.disabled()) return;
    const host = this.#host.nativeElement;
    if (this.multiple() && this.#isMultiSelectShortcut(event)) {
      cancelDefault(event);
      this.#virtualModel().rejectRangeSelect();
      return;
    }
    if (event.key === ' ' && this.handleTypeahead(event)) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      cancelDefault(event);
      this.#activateActiveDescendant(event);
      return;
    }
    const action = resolveListNavigation(event, {
      orientation: this.orientation(),
      dir: this.dir(),
    });
    if (action === 'next' || action === 'prev' || action === 'first' || action === 'last') {
      cancelDefault(event);
      this.navigate(host, action);
      return;
    }
    const intent = resolveTreeExpandCollapse(event, {
      orientation: this.orientation(),
      dir: this.dir(),
    });
    if (intent === 'expand') {
      cancelDefault(event);
      this.expandOrEnter(host);
      return;
    }
    if (intent === 'collapse') {
      cancelDefault(event);
      this.collapseOrLeave(host);
      return;
    }
    if (event.key === '*') {
      cancelDefault(event);
      return;
    }
    this.handleTypeahead(event);
  }

  /**
   * Seeds the active node when focus enters the virtualized tree with none active: the node the user
   * was on before it left the window, else the committed selection, else the first rendered enabled
   * node. The first two may be off-window, in which case `(scrollToIndex)` brings them in.
   */
  private onHostFocusIn(): void {
    if (!this.#virtualized() || this.disabled()) return;
    if (this.#activeId() !== null) return;
    const virtualization = this.#virtualModel();
    const model = virtualization.focusModel();
    if (model.resumeOnEntry()) return;
    const committed = resolveCommittedPosition({
      values: this.value(),
      snapshotByPos: model.snapshotByPos(),
      compareWith: this.compareWith(),
      selectedIndex: undefined,
      totalCount: virtualization.totalCount(),
    });
    if (committed !== null) {
      model.seedActive(committed);
      return;
    }
    const items = this.#items.items();
    if (items.length === 0) return;
    const ordered = [...items].sort((a, b) => (a.itemIndex() ?? 0) - (b.itemIndex() ?? 0));
    const isSelected = this.#isSelected();
    const selectedFirst = ordered.find((h) => {
      if (h.disabled()) return false;
      const value = h.value();
      return !isUnset(value) && isSelected(value);
    });
    const target = selectedFirst ?? ordered.find((h) => !h.disabled());
    if (target) this.#setActiveId(target.id());
  }

  #activateActiveDescendant(event: KeyboardEvent): void {
    const model = this.#focusModel();
    const cur = model.current();
    if (!cur || cur.disabled) return;
    model.resumeActive();
    if (this.#activationVetoed(cur.value, event) || !cur.selectable) return;
    this.select(cur.value);
  }

  private highlightFromPointer(host: HTMLElement, id: string): void {
    this.#pointer.claim(host, id);
  }

  private isItemHighlighted(host: HTMLElement): boolean {
    if (this.#pointer.hasPointed()) {
      return this.#pointer.isPointed(host);
    }
    return this.roving.isActive(host);
  }

  private notifyItemFocus(host: HTMLElement): void {
    this.#pointer.release();
    this.roving.setActive(host);
  }

  private onPointerLeave(): void {
    this.#pointer.release();
  }

  private activateItem(item: ForTreeItemContext<T>, event: MouseEvent | KeyboardEvent): void {
    if (item.effectiveDisabled() || this.#activationVetoed(item.value(), event)) {
      return;
    }
    item.select();
  }

  #activationVetoed(value: T | Unset, event: MouseEvent | KeyboardEvent): boolean {
    if (isUnset(value)) {
      return true;
    }
    const activation = Object.assign(createVetoableNativeEvent(event), { value });
    this.itemActivate.emit(activation);
    return activation.defaultPrevented;
  }

  #isMultiSelectShortcut(event: KeyboardEvent): boolean {
    if (event.altKey) {
      return false;
    }
    if (
      (event.ctrlKey || event.metaKey) &&
      !event.shiftKey &&
      (event.key === 'a' || event.key === 'A')
    ) {
      return true;
    }
    if (event.shiftKey && !event.ctrlKey && !event.metaKey) {
      if (event.key === ' ' || event.key === 'Spacebar') {
        return true;
      }
      const action = resolveListNavigation(event, {
        orientation: this.orientation(),
        dir: this.dir(),
      });
      return action === 'next' || action === 'prev';
    }
    return false;
  }

  /**
   * Guards the `selectionFollowsFocus` + virtualization invariant at every
   * keyboard move of the virtualized activedescendant: arrow / Home / End
   * navigation, entering a child or leaving to a parent, and a typeahead match
   * all move focus without carrying selection. It sits inside those four
   * methods rather than in {@link onHostKeyDown} because each is shared with
   * the non-virtualized path (where `[forTreeItem]` handles its own keys), and
   * because expanding or collapsing in place moves no focus and so degrades
   * nothing — the `#virtualized()` gate makes the roving path inert.
   */
  #assertSelectionFollowsFocusSupported(): void {
    if (this.#virtualized()) {
      assertVirtualizedSelectionFollowsFocusSupported(
        { bound: this._selectionFollowsFocusInput(), multiple: this.multiSelect() },
        { primitive: 'tree', focusModel: 'roving-tabindex', collection: 'tree' },
      );
    }
  }

  registerItem(handle: ForTreeItemHandle<T>): void {
    this.#items.register(handle);
  }

  notifyItemClick(itemId: string): void {
    if (!this.#virtualized()) return;
    this.#setActiveId(itemId);
    this.#host.nativeElement.focus();
  }

  unregisterItem(handle: ForTreeItemHandle<T>): void {
    this.#items.unregister(handle);
  }

  indexOfHost(el: HTMLElement): number {
    return this.#items.indexOfHost(el);
  }
}
