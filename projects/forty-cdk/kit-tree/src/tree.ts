import {
  afterEveryRender,
  booleanAttribute,
  computed,
  Directive,
  inject,
  input,
  model,
  numberAttribute,
  output,
  type Signal,
  signal,
} from '@angular/core';

import {
  appendMissing,
  createVetoableNativeEvent,
  defaultCompareWith,
  fortyError,
  injectReflectedDirection,
  injectTextDirection,
  isUnset,
  pressFocusesDescendant,
  preventPointerFocus,
  selectionMembership,
  singleSelected,
  type Unset,
  type VetoableNativeEvent,
  type WritingDirection,
} from 'forty-cdk/core';
import { FOR_TREE_DEFAULTS } from 'forty-cdk/defaults';

import {
  activate,
  around,
  branches,
  either,
  highlight,
  host,
  type Items,
  items,
  late,
  linear,
  pointerFocus,
  pointerHighlight,
  rangeSelection,
  ReplayedEvents,
  role,
  rovingFocus,
  type Selection,
  selectionOf,
  type Total,
  typeahead,
  virtualFocus,
} from 'forty-cdk/kit';
import { cascade, valuesOf } from './tree-cascade';
import { FOR_TREE_CONTEXT, type ForTreeNode, levelUnder } from './tree-context';

/**
 * A node was pressed. `preventDefault()` leaves the selection as it is.
 *
 * @experimental It can change in any version.
 */
export interface ForTreeItemActivateEvent<T = string> extends VetoableNativeEvent<
  MouseEvent | KeyboardEvent
> {
  /** The value of the node. */
  readonly value: T;
}

/** Where a node is among its siblings, from 1, and how many there are. */
interface TreePosition {
  readonly at: number;
  readonly of: Total;
}

/** One of `items`, or a value that hangs from one. */
class ListedNode<T> implements ForTreeNode<T> {
  readonly #tree: ForTree<T>;
  readonly #value: T;
  readonly #level: number;
  readonly #expandable: boolean;

  constructor(
    tree: ForTree<T>,
    value: T,
    readonly parent: ListedNode<T> | null,
    expandable: boolean,
    private readonly at: number,
    private readonly siblings: readonly T[],
  ) {
    this.#tree = tree;
    this.#value = value;
    this.#level = levelUnder(parent, tree);
    this.#expandable = expandable;
  }

  /** Where it is among its siblings. */
  place(): TreePosition {
    return { at: this.at, of: this.siblings.length };
  }

  value(): T {
    return this.#value;
  }

  level(): number {
    return this.#level;
  }

  expandable(): boolean {
    return this.#expandable;
  }

  selectable(): boolean {
    return this.#tree.isItemSelectable()(this.#value);
  }

  disabled(): boolean {
    return this.#tree.isItemDisabled()(this.#value);
  }
}

/**
 * Root of the Tree primitive, which implements the
 * [WAI-ARIA tree view pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/).
 *
 * The hierarchy is the one of the elements, or the one of `items` and `childrenOf` when only part of
 * the nodes is mounted.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTree]',
  exportAs: 'forTree',
  hostDirectives: [ReplayedEvents],
  host: {
    '[attr.tabindex]': 'virtual() && !disabled() ? 0 : null',
    '[attr.data-orientation]': 'orientation()',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.dir]': 'reflectedDir()',
    '(focusin)': 'enter($event.target)',
    '(focusout)': 'leave()',
  },
  providers: [{ provide: FOR_TREE_CONTEXT, useExisting: ForTree }],
})
export class ForTree<T = string> {
  private readonly self = host();
  readonly #defaults = inject(FOR_TREE_DEFAULTS);

  /** The selected values, with at most one unless several can be selected. */
  readonly value = model<readonly T[]>([]);
  /** The values of the nodes that show what hangs from them. */
  readonly expanded = model<readonly T[]>([]);
  /** Whether two values are the same node. */
  readonly compareWith = input<(a: T, b: T) => boolean>(defaultCompareWith);
  readonly #value = late(() => this.value);
  readonly #compareWith = computed(() => this.compareWith());
  readonly #sameNode = computed(() => {
    const equals = this.compareWith();
    if (equals === defaultCompareWith) {
      return defaultCompareWith;
    }
    return (a: ForTreeNode<T>, b: ForTreeNode<T>): boolean => {
      const values = valuesOf([a, b]);
      return values.length === 2 && equals(values[0]!, values[1]!);
    };
  });
  /** Whether several nodes can be selected. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Whether the whole tree is disabled. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Axis of the nodes, which decides the arrows that move and the ones that open. */
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  /** How selection is announced. `'checkbox'` always lets several nodes be selected. */
  readonly selectionMode = input<'highlight' | 'checkbox'>('highlight');
  /** Whether checking a node checks everything under it. Only in `'checkbox'` mode. */
  readonly cascade = input(false, { transform: booleanAttribute });
  /**
   * Every value under one, which `cascade` needs. With {@link items} it is only for the values that
   * {@link childrenOf} does not have yet. A value left out keeps its state when the one above changes.
   */
  readonly descendantsOf = input<((value: T) => readonly T[]) | undefined>(undefined);
  /** Whether moving with the keyboard selects, unless several nodes can be selected. */
  readonly selectionFollowsFocus = input(this.#defaults.selectionFollowsFocus, {
    transform: (value: unknown) =>
      value == null ? this.#defaults.selectionFollowsFocus : booleanAttribute(value),
  });
  /** Accessible name. A static `aria-label` wins over it. */
  readonly ariaLabel = input<string | null>(null);
  /** Reading direction. Default: the one inherited from the nearest `dir`. */
  readonly _dirInput = input<WritingDirection | null>(null, { alias: 'dir' });
  /** The resolved reading direction. */
  readonly dir = injectTextDirection(this._dirInput);
  private readonly reflectedDir = injectReflectedDirection(this._dirInput);

  /**
   * The values at the first level, to mount only some of the nodes in {@link visible}. DOM focus then
   * stays on the tree. Every value has to be different.
   */
  readonly items = input<readonly T[] | undefined>(undefined);
  /** The values that hang from one of {@link items}, or `undefined` when none can. */
  readonly childrenOf = input<(value: T) => readonly T[] | undefined>(() => undefined);
  /** Whether one of {@link items}, or a value that `descendantsOf` returns, is disabled. */
  readonly isItemDisabled = input<(value: T) => boolean>(() => false);
  /** Whether one of {@link items}, or a value that `descendantsOf` returns, can be selected. */
  readonly isItemSelectable = input<(value: T) => boolean>(() => true);
  /** What typing looks for in one of {@link items}, and what is announced of it when it is dragged. */
  readonly itemToLabel = input<(value: T) => string>(String);
  /**
   * How many nodes hang from one, or are at the first level for `null`, when only part of them is
   * loaded: `'unknown'` if nobody knows yet, or `undefined` to count the ones there are.
   */
  readonly totalOf = input<(parent: T | null) => Total | undefined>(() => undefined);
  /**
   * How many nodes come before the first loaded one under a parent, or at the first level for `null`,
   * as in a page from the middle.
   */
  readonly offsetOf = input<(parent: T | null) => number>(() => 0);
  /** The level of the first nodes, for a tree that shows only a branch of a larger one. */
  readonly firstLevel = input(1, { transform: (value: unknown) => numberAttribute(value, 1) });
  /** The node at this index of {@link visible} has to be shown, and it is not mounted. */
  readonly scrollToIndex = output<number>();

  /** A node was pressed, by pointer or keyboard. */
  readonly itemActivate = output<ForTreeItemActivateEvent<T>>();

  /** The only selected value, or `null` when there is none or more than one. */
  readonly selected = singleSelected(this.#value);
  /** Whether DOM focus stays on the tree. */
  readonly virtual = computed(() => this.items() !== undefined);
  /** Whether several nodes can be selected, by `multiple` or by the mode. */
  readonly multiselectable = computed(() => this.multiple() || this.selectionMode() === 'checkbox');

  readonly #isSelected = selectionMembership(this.#value, this.#compareWith);
  readonly #isExpanded = selectionMembership(
    computed(() => this.expanded()),
    this.#compareWith,
  );
  protected readonly inside = signal(false);
  #awaitsNodes = false;

  /** The nodes, in depth-first order. */
  readonly nodes: Items<ForTreeNode<T>> = items<ForTreeNode<T>>({
    from: () => this.#listed(),
    key: (node) => (this.virtual() ? node.value() : node),
    compareWith: () => this.#sameNode(),
    isDisabled: (node) => node.disabled(),
    text: (node) => {
      const value = node.value();
      return isUnset(value) ? '' : this.itemToLabel()(value);
    },
    scrollTo: (index) => this.scrollToIndex.emit(index),
    disabled: () => this.disabled(),
    tabStop: () => !this.virtual(),
    auto: () => this.virtual() && this.inside(),
    start: () => (this.value().length === 0 ? null : this.#firstSelected()),
  });
  /** The nodes the user can go to, for a virtualizer. */
  readonly visible = computed<readonly ForTreeNode<T>[]>(
    () => this.#listed() ?? this.nodes.entries().map((entry) => entry.value as ForTreeNode<T>),
  );
  /** The node the user is on, by pointer or by keyboard. */
  readonly highlight = highlight(this.nodes);

  readonly #firstSelected = computed(() =>
    this.visible().find(
      (node, index) => !this.nodes.entries()[index]!.disabled && this.isSelected(node.value()),
    ),
  );
  readonly #listed = computed(() => {
    const roots = this.items();
    if (!roots) {
      return undefined;
    }
    const childrenOf = this.childrenOf();
    const isExpanded = this.#isExpanded();
    const listed: ListedNode<T>[] = [];
    const list = (values: readonly T[], parent: ListedNode<T> | null): void => {
      values.forEach((value, index) => {
        const children = childrenOf(value);
        const node = new ListedNode(this, value, parent, children !== undefined, index + 1, values);
        listed.push(node);
        if (children && isExpanded(value)) {
          list(children, node);
        }
      });
    };
    list(roots, null);
    return listed;
  });
  readonly #positions = computed(() => {
    const siblings = new Map<ForTreeNode<T> | null, ForTreeNode<T>[]>();
    for (const node of this.visible()) {
      const known = siblings.get(node.parent);
      if (known) {
        known.push(node);
      } else {
        siblings.set(node.parent, [node]);
      }
    }
    const positions = new Map<ForTreeNode<T>, TreePosition>();
    for (const group of siblings.values()) {
      group.forEach((node, index) => positions.set(node, { at: index + 1, of: group.length }));
    }
    return positions;
  });
  readonly #isStructural = this.#anyThat(
    (node) => !node.selectable(),
    (value) => !this.isItemSelectable()(value),
  );
  readonly #isDisabled = this.#anyThat(
    (node) => node.disabled(),
    (value) => this.isItemDisabled()(value),
  );
  readonly #pressable = new Set<Element>();
  readonly #cascades = computed(() => this.selectionMode() === 'checkbox' && this.cascade());
  readonly #flat = selectionOf(this.#value, this.#compareWith);
  readonly #cascade = cascade<T>({
    value: this.#value,
    compareWith: this.#compareWith,
    nodes: () => this.visible(),
    descendantsOf: (value) => this.#descendantsOf(value),
    isDisabled: this.#isDisabled,
  });

  constructor() {
    const { highlight, nodes, virtual } = this;
    const orientation = (): 'vertical' | 'horizontal' => this.orientation();
    role('tree', {
      label: () => this.ariaLabel(),
      disabled: () => this.disabled(),
      multiselectable: () => this.multiselectable(),
      orientation,
    });
    const nodeAt = (index: number): ForTreeNode<T> => this.visible()[index]!;
    const moved = (node: ForTreeNode<T>): void => {
      const [value] = valuesOf([node]);
      if (
        value !== undefined &&
        this.selectionFollowsFocus() &&
        !this.multiselectable() &&
        node.selectable()
      ) {
        this.value.set([value]);
      }
    };
    rangeSelection(nodes, {
      selection: {
        add: (chosen) => this.#change('add', valuesOf(chosen)),
        toggle: (chosen) => this.#change('toggle', valuesOf(chosen)),
      },
      when: () => this.multiple(),
      axis: orientation,
      dir: this.dir,
      goTo: highlight.goTo,
    });
    this.self.on('keydown', (event) => {
      const at = nodes.keyedAt(event);
      if (event.key !== '*' || at < 0 || this.disabled()) {
        return false;
      }
      this.#expandBeside(nodeAt(at));
      return true;
    });
    typeahead(() => nodes, {
      from: (event) => nodes.keyedAt(event),
      when: (event) => nodes.keyedAt(event) >= 0 && !this.disabled(),
      onMatch: (index) => {
        highlight.goTo(index);
        moved(nodeAt(index));
      },
    });
    const move = either(
      linear({ axis: orientation }),
      branches({
        axis: orientation,
        parentOf: (index) => {
          const { parent } = nodeAt(index);
          return parent ? nodes.indexOf(parent) : -1;
        },
        isOpen: (index) => {
          const node = nodeAt(index);
          return node.expandable() ? this.isExpanded(node.value()) : null;
        },
        setOpen: (index, open) => {
          this.setExpanded(nodeAt(index).value(), open);
          this.#show(index);
        },
      }),
    );
    const moving = { dir: this.dir, onMove: moved, goTo: highlight.goTo };
    rovingFocus(nodes, move, { ...moving, when: () => !virtual() });
    virtualFocus(nodes, move, { ...moving, when: virtual });
    afterEveryRender(() => {
      if (this.#awaitsNodes) {
        this.#settle();
      }
    });
    pointerHighlight(nodes, highlight);
    pointerFocus(nodes, highlight, virtual);
    activate(nodes, (node, event) => this.#press(node, event), {
      onKeyDown: true,
      when: (event) => event.type === 'keydown' || this.#isPressable(event),
    });
    preventPointerFocus((event) => {
      const index = nodes.indexAt(event);
      const node = nodes.hostAt(index)?.element;
      return (
        node !== undefined &&
        (nodes.entries()[index]!.disabled || (virtual() && !pressFocusesDescendant(event, node)))
      );
    });
  }

  /** Makes a press on `element` press its node. Returns how to undo it. */
  pressesNode(element: HTMLElement): () => void {
    this.#pressable.add(element);
    return () => this.#pressable.delete(element);
  }

  /** Whether `value` shows what hangs from it. */
  isExpanded(value: T | Unset): boolean {
    return !isUnset(value) && this.#isExpanded()(value);
  }

  /** Whether `value` is selected. */
  isSelected(value: T | Unset): boolean {
    return !isUnset(value) && this.#isSelected()(value);
  }

  /** Whether a node is checked. With `cascade`, it is what the ones under it say. */
  checkState(value: T | Unset): boolean | 'mixed' {
    const descendants = isUnset(value) || !this.#cascades() ? [] : this.#descendantsOf(value);
    if (descendants.length === 0) {
      return this.isSelected(value);
    }
    const checked = descendants.filter(this.#isSelected()).length;
    return checked > 0 && checked < descendants.length ? 'mixed' : checked > 0;
  }

  /** Shows or hides what hangs from a node. */
  setExpanded(value: T | Unset, open: boolean): void {
    if (isUnset(value) || this.isExpanded(value) === open) {
      return;
    }
    const equals = this.compareWith();
    this.expanded.update((all) =>
      open ? [...all, value] : all.filter((other) => !equals(other, value)),
    );
  }

  /** Selects a node as if the user pressed it. */
  select(value: T | Unset): void {
    if (this.disabled() || isUnset(value)) {
      return;
    }
    if (this.multiselectable()) {
      this.#change('toggle', [value]);
    } else if (!this.#isStructural()(value)) {
      this.value.set([value]);
    }
  }

  /** The one of {@link items} that `item` shows, or `item` itself without them. */
  nodeOf(item: ForTreeNode<T>): ForTreeNode<T> {
    return (this.virtual() && this.visible()[this.nodes.indexOf(item)]) || item;
  }

  /** Where `item` is among its siblings, or `undefined` once it is gone. */
  positionOf(item: ForTreeNode<T>): { readonly at: number; readonly of: Total } | undefined {
    const node = this.nodeOf(item);
    const place = node instanceof ListedNode ? node.place() : this.#positions().get(node);
    const parent = node.parent ? node.parent.value() : null;
    if (!place || isUnset(parent)) {
      return place;
    }
    const before = this.offsetOf()(parent as T | null);
    const of = this.totalOf()(parent as T | null) ?? before + (place.of as number);
    return { at: before + place.at, of };
  }

  /** Takes the user to a node, unless it is disabled. */
  focusNode(node: ForTreeNode<T>): void {
    const index = this.nodes.indexOf(node);
    if (index >= 0 && !this.nodes.entries()[index]!.disabled) {
      this.highlight.goTo(index);
      if (this.virtual()) {
        this.self.element.focus();
      }
    }
  }

  protected enter(target: EventTarget | null): void {
    this.inside.set(true);
    if (this.virtual() && target === this.self.element) {
      this.#settle();
    }
  }

  protected leave(): void {
    this.inside.set(false);
    this.#awaitsNodes = false;
  }

  /** Keeps the user on the node they enter at, or on the first one they could once there is any. */
  #settle(): void {
    const at = this.nodes.at();
    this.#awaitsNodes = at < 0;
    if (at >= 0) {
      this.#show(at);
      this.nodes.focused(at);
    }
  }

  #show(index: number): void {
    if (!this.nodes.hostAt(index)) {
      this.highlight.reveal(index);
    }
  }

  #press(node: ForTreeNode<T>, event: MouseEvent | KeyboardEvent): void {
    const [value] = valuesOf([node]);
    if (event.type === 'click') {
      this.focusNode(node);
    } else {
      this.#show(this.nodes.indexOf(node));
    }
    if (value === undefined) {
      return;
    }
    const activation = Object.assign(createVetoableNativeEvent(event), { value });
    this.itemActivate.emit(activation);
    if (!activation.defaultPrevented) {
      this.select(value);
    }
  }

  #change(how: keyof Selection<T>, values: readonly T[]): void {
    const isStructural = this.#isStructural();
    const selectable = values.filter((value) => !isStructural(value));
    if (selectable.length > 0) {
      (this.#cascades() ? this.#cascade : this.#flat)[how](selectable);
    }
  }

  #expandBeside(node: ForTreeNode<T>): void {
    const beside = this.visible().filter(
      (other) => other.parent === node.parent && other.expandable() && !other.disabled(),
    );
    this.expanded.set(appendMissing(this.expanded(), valuesOf(beside), this.compareWith()));
  }

  /** Which values are the ones of a node that passes `test`, or pass `testItem` with `items`. */
  #anyThat(
    test: (node: ForTreeNode<T>) => boolean,
    testItem: (value: T) => boolean,
  ): Signal<(value: T) => boolean> {
    const mounted = selectionMembership(
      computed(() => valuesOf(this.visible().filter(test))),
      this.#compareWith,
    );
    return computed(() => (this.virtual() ? testItem : mounted()));
  }

  #loadedUnder(value: T): T[] {
    const children = this.childrenOf()(value) ?? [];
    return children.flatMap((child) => [child, ...this.#loadedUnder(child)]);
  }

  #descendantsOf(value: T): readonly T[] {
    const descendantsOf =
      this.descendantsOf() ??
      (this.virtual() ? (parent: T) => this.#loadedUnder(parent) : undefined);
    if (!descendantsOf) {
      throw fortyError({
        code: 'FORCDK-KIT-TREE-005',
        message: '`cascade` is enabled but no `descendantsOf` is bound.',
        cause: 'A node that is not mounted is unknown to the tree, so it cannot be checked.',
        fix: 'Bind [descendantsOf] to a function returning every value under a node.',
      });
    }
    const isStructural = this.#isStructural();
    return descendantsOf(value).filter((descendant) => !isStructural(descendant));
  }

  #isPressable(event: Event): boolean {
    for (const element of around(event)) {
      if (element === this.self.element || this.#pressable.has(element)) {
        return this.#pressable.has(element);
      }
    }
    return false;
  }
}
