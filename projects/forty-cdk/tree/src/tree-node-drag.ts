import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  InjectionToken,
  inject,
  Injector,
  input,
  output,
  PLATFORM_ID,
  signal,
  type Signal,
} from '@angular/core';

import {
  arbitrateLiftPress,
  cancelDefault,
  consumeUnmappedLiftedKey,
  createDragPreview,
  focusWhenMounted,
  type FocusWhenMountedRef,
  fortyWarn,
  LiveAnnouncer,
  type PreviewPoint,
  PreviewController,
  isDragLiftKey,
  createKeyboardDragMediator,
  createPointerDragSession,
  type PointerDragSession,
} from 'forty-cdk/core';
import { resolveTreeDragLiftedAction } from './tree-drag-keys';
import {
  gapFromPointerY,
  levelFromPointerX,
  resolveDropIndicator,
  resolveTreeDrop,
  type TreeDropRow,
  type TreeDropTarget,
} from './tree-drop-resolver';
import {
  buildTreeDropRows,
  isInsideGrabArea,
  resolveTreeLiftContext,
  treeDropTotal,
  treeNodeLabel,
  treeParentLabel,
} from './tree-drag-rows';
import { injectTreeContext, type ForTreeVisibleNode } from './tree-context';
import { FOR_DRAG_DROP_DEFAULTS, FOR_TREE_DEFAULTS } from 'forty-cdk/defaults';
import type { ForTreeDragDropEvent } from './tree-drag-drop-event';

const POINTER_ARM_THRESHOLD_PX = 5;

function ownedGroups(item: HTMLElement): HTMLElement[] {
  return [...item.querySelectorAll<HTMLElement>('[role="group"]')].filter(
    (group) => group.closest('[role="treeitem"]') === item,
  );
}

/**
 * Where the lifted node will land, for rendering an insertion indicator. `null` when idle.
 */
export interface ForTreeDropIndicator<T = string> {
  /** The visible row the indicator anchors to (the node value). */
  readonly anchor: T;
  /** Whether the line sits just before or just after the anchor row in DOM order. */
  readonly position: 'before' | 'after';
  /** Resolved 1-based depth of the drop (mirror of `--for-tree-drop-level`). */
  readonly level: number;
  /**
   * Whether `[canDrop]` accepts a drop at this position. `false` marks the anchor row with
   * `data-drop-invalid`, and the drop would be refused.
   */
  readonly valid: boolean;
}

/** The coordination contract the handle uses to register with the coordinator. */
export interface ForTreeNodeDragContext {
  /** Whether `[forTreeNodeDrag]` itself is disabled. */
  readonly disabled: Signal<boolean>;
  /** Register a drag handle element for the item that contains it. */
  registerHandle(el: HTMLElement): void;
  /** Unregister a previously registered handle element. */
  unregisterHandle(el: HTMLElement): void;
  /** Resolved drop indicator while a drag is live; `null` when idle. */
  readonly dropIndicator: Signal<ForTreeDropIndicator<unknown> | null>;
}

/** InjectionToken for the `[forTreeNodeDrag]` coordinator. */
export const FOR_TREE_NODE_DRAG_CONTEXT = new InjectionToken<ForTreeNodeDragContext>(
  'FOR_TREE_NODE_DRAG_CONTEXT',
);

type DragMode = 'idle' | 'keyboard' | 'pointer';

/**
 * Root-level drag-drop coordinator for `ForTree`. Apply on the same element as `[forTree]` to
 * enable reordering and re-parenting of tree nodes by pointer and keyboard.
 *
 * Keyboard: focus a node, then press the lift key (`ForDragDropDefaults.liftKey`, Shift+Enter by
 * default). While lifted, ArrowUp/Down move the sibling position, Home/End jump to the first /
 * last position, ArrowRight/Left change depth, Space/Enter drops, Escape cancels. Every other key
 * is kept from the tree items until the drag ends, and Ctrl / Cmd / Alt chords and function keys
 * keep their browser meaning. A press on another node cancels a keyboard drag.
 *
 * Pointer: drag any enabled item to a new position; an optional `[forTreeNodeDragHandle]` on an
 * item constrains the grab area. Escape cancels the drag.
 *
 * The `(nodeDrop)` output fires once per committed move. Apply `moveTreeNode` in the handler to
 * update the consumer's data. Provide a `[canDrop]` function to veto specific moves.
 *
 * A virtualized tree (`[forTreeVirtualized]` with `[totalCount]` set) is left untouched: no drag
 * starts by pointer or by key, the lift key keeps its meaning in the tree, and dev mode warns once
 * on the first attempt.
 *
 * Generic over the tree's node value type `T`, which defaults to `string` like `ForTree`'s own.
 * Unlike `ForTree`, this directive has no input that carries `T` on its own, so **a tree whose
 * node values are not `string` must bind `[canDrop]` typed at the node value** — that is the one
 * channel Angular's template type checker can infer `T` from. Without it `T` stays `string` and
 * `(nodeDrop)` reports `ForTreeDragDropEvent<string>` while the runtime carries the node value:
 * a handler typed at the real node fails with `TS2345`, and retyping that handler to `string` to
 * satisfy the diagnostic is what makes `moveTreeNode` silently return its `roots` unchanged.
 * A `[canDrop]` that vetoes nothing (`() => true`) is enough to carry the inference. Annotating a
 * `viewChild` reference recovers `T` only for reading {@link ForTreeNodeDrag.dropIndicator} from
 * TypeScript; it cannot retype a template binding.
 */
@Directive({
  selector: '[forTreeNodeDrag]',
  exportAs: 'forTreeNodeDrag',
  providers: [{ provide: FOR_TREE_NODE_DRAG_CONTEXT, useExisting: ForTreeNodeDrag }],
  host: {
    '[attr.data-dragging]': '_dragging() ? "" : null',
    '[attr.data-drop-target]': '_dropTargetValid() ? "" : null',
    '[style.--for-tree-drop-level]': '_dropLevel()',
  },
})
export class ForTreeNodeDrag<T = string> implements ForTreeNodeDragContext {
  readonly #ctx = injectTreeContext<T>('ForTreeNodeDrag');
  readonly #hostEl = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #document = inject(DOCUMENT);
  readonly #isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly #announcer = inject(LiveAnnouncer);
  readonly #destroyRef = inject(DestroyRef);
  readonly #defaults = inject(FOR_TREE_DEFAULTS);
  readonly #dragDefaults = inject(FOR_DRAG_DROP_DEFAULTS);
  readonly #injector = inject(Injector);

  /** Disables all drag interactions on this tree. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Optional veto callback. Return `false` to reject a specific drop — the node is returned to its
   * original position and an announcement is made. When omitted, all drops are accepted.
   *
   * It is also consulted for every position the drag resolves while live, to reflect
   * `data-drop-target` and `data-drop-invalid` and to announce a refused position, so it must not
   * have side effects.
   */
  readonly canDrop = input<((event: ForTreeDragDropEvent<T>) => boolean) | undefined>(undefined);

  /**
   * Emitted once per committed move. Apply `moveTreeNode` in the handler to update your data.
   *
   * After a drop made while focus was on the lifted node, by keyboard or by pointer, focus
   * follows the node once the next render settles: onto the node in its new place, or onto its
   * new parent when that parent is collapsed. Focus something else inside this handler to keep
   * it. A drop made while focus was elsewhere never moves focus.
   */
  readonly nodeDrop = output<ForTreeDragDropEvent<T>>();

  private readonly _dragging = signal(false);
  private readonly _dropTargetValid = signal(false);
  private readonly _dropLevel = signal<number | null>(null);

  readonly #dropIndicator = signal<ForTreeDropIndicator<T> | null>(null);

  /** Resolved drop indicator while a drag is live; `null` when idle. */
  readonly dropIndicator: Signal<ForTreeDropIndicator<T> | null> = this.#dropIndicator.asReadonly();

  readonly #handles = new Set<HTMLElement>();

  #mode: DragMode = 'idle';
  #liftedValue: T | null = null;
  #previousParent: T | null = null;
  #previousIndex = 0;
  #gapIndex = 0;
  #desiredLevel = 1;
  #liftLevel = 1;
  #pointerOriginX = 0;
  #previewController: PreviewController | null = null;
  #wasExpanded = false;
  #liftedHost: HTMLElement | null = null;
  #label = '';

  #pointerSession: PointerDragSession | null = null;
  #pendingFocus: FocusWhenMountedRef | null = null;
  /** Set once the unsupported-virtualization warning has been reported by this instance. */
  #warnedVirtualized = false;

  constructor() {
    if (!this.#isBrowser) {
      return;
    }

    createKeyboardDragMediator({
      host: this.#hostEl,
      document: this.#document,
      isBrowser: this.#isBrowser,
      destroyRef: this.#destroyRef,
      isLifted: () => this.#mode === 'keyboard',
      onIdleKeydown: (event) => this.#onIdleKeydown(event),
      onLiftedKeydown: (event) => this.#handleLiftedKeydown(event),
      onFocusLeave: () => this.#cancelSession(true),
    });

    this.#pointerSession = createPointerDragSession({
      host: this.#hostEl,
      document: this.#document,
      armThreshold: POINTER_ARM_THRESHOLD_PX,
      cancelOnEscape: true,
      capturePointer: true,
      canStart: (event) => this.#canStartPointer(event),
      onLift: (_event, start) => this.#onPointerLift(start),
      onMove: (event) => this.#onPointerMove(event),
      onCommit: (event) => this.#onPointerCommit(event),
      onCancel: () => this.#cancelSession(true),
    });

    this.#destroyRef.onDestroy(() => {
      this.#pointerSession?.destroy();
      if (this.#mode !== 'idle') {
        this.#cancelSession(false);
      }
    });
  }

  registerHandle(el: HTMLElement): void {
    this.#handles.add(el);
  }

  unregisterHandle(el: HTMLElement): void {
    this.#handles.delete(el);
  }

  #onIdleKeydown(event: KeyboardEvent): void {
    if (this.#mode !== 'idle' || !isDragLiftKey(event, this.#dragDefaults.liftKey)) {
      return;
    }
    if (this.disabled() || this.#ctx.disabled() || this.#blockedByVirtualization()) {
      return;
    }
    const target = event.target;
    const visible = this.#ctx.visibleNodes();
    const entry = visible.find((e) => e.handle.host === target);
    if (!entry || entry.handle.disabled()) {
      return;
    }
    cancelDefault(event);
    event.stopPropagation();
    this.#lift(entry.handle.host, visible.indexOf(entry), visible, 'keyboard');
  }

  #handleLiftedKeydown(event: KeyboardEvent): void {
    const action = resolveTreeDragLiftedAction(event, this.#ctx.dir());
    if (action === null) {
      consumeUnmappedLiftedKey(event);
      return;
    }
    cancelDefault(event);
    event.stopPropagation();

    if (action === 'cancel') {
      this.#cancelSession(true);
      return;
    }
    if (action === 'commit') {
      this.#commitSession();
      return;
    }

    const visible = this.#ctx.visibleNodes();
    if (action === 'down' || action === 'last') {
      const rowCount = buildTreeDropRows(
        visible,
        this.#liftedValue,
        this.#ctx.compareWith(),
        this.#ctx.dir(),
      ).length;
      this.#gapIndex = action === 'last' ? rowCount : Math.min(this.#gapIndex + 1, rowCount);
    } else if (action === 'up') {
      this.#gapIndex = Math.max(this.#gapIndex - 1, 0);
    } else if (action === 'first') {
      this.#gapIndex = 0;
    } else if (action === 'deepen') {
      this.#desiredLevel++;
    } else {
      this.#desiredLevel = Math.max(1, this.#desiredLevel - 1);
    }
    this.#resolveAndAnnounceMove(visible);
  }

  #canStartPointer(event: PointerEvent): boolean {
    const target = event.target;
    const entry = target instanceof Element ? this.#resolveVisibleNodeFromTarget(target) : null;
    const free = arbitrateLiftPress({
      keyboardLifted: this.#mode === 'keyboard',
      liftedHost: this.#liftedHost,
      pressedHost: entry?.handle.host ?? null,
      cancelKeyboardLift: () => this.#cancelSession(true),
    });
    if (
      !free ||
      this.disabled() ||
      this.#ctx.disabled() ||
      (event.pointerType === 'mouse' && event.button !== 0)
    ) {
      return false;
    }
    if (!(target instanceof Element) || !entry || entry.handle.disabled()) {
      return false;
    }
    const itemHost = entry.handle.host;
    if (!isInsideGrabArea(itemHost, target, this.#handles) || this.#blockedByVirtualization()) {
      return false;
    }
    this.#liftedHost = itemHost;
    this.#pointerOriginX = event.clientX;
    return true;
  }

  /**
   * Whether the tree is virtualized, which no drag supports: the rendered window holds neither a
   * scrolled-away parent nor the siblings outside it, so a drop cannot resolve its parent or index.
   * Called from a lift attempt, and warns on the first one.
   */
  #blockedByVirtualization(): boolean {
    if (this.#ctx.totalCount() === undefined) {
      return false;
    }
    if (!this.#warnedVirtualized) {
      this.#warnedVirtualized = true;
      fortyWarn({
        code: 'FORCDK-TREE-007',
        message:
          '[forTreeNodeDrag] is applied to a virtualized tree ([forTreeVirtualized] with ' +
          '[totalCount] set), so it starts no drag by pointer or by key.',
        cause:
          'A virtualized tree renders only a window of its nodes, so a drop cannot resolve a ' +
          'parent scrolled out of the window or a position among the siblings outside it.',
        fix: 'Remove [forTreeNodeDrag], or render the tree without [forTreeVirtualized].',
      });
    }
    return true;
  }

  #resolveVisibleNodeFromTarget(target: Element): ForTreeVisibleNode<T> | null {
    const hosts = new Map<Element, ForTreeVisibleNode<T>>(
      this.#ctx.visibleNodes().map((e) => [e.handle.host, e]),
    );
    let node: Element | null = target;
    while (node && node !== this.#hostEl) {
      const entry = hosts.get(node);
      if (entry) {
        return entry;
      }
      node = node.parentElement;
    }
    return null;
  }

  #onPointerLift(start: PreviewPoint): boolean {
    if (!this.#liftedHost) {
      return false;
    }
    const visible = this.#ctx.visibleNodes();
    const idx = visible.findIndex((e) => e.handle.host === this.#liftedHost);
    if (idx < 0) {
      this.#liftedHost = null;
      return false;
    }
    this.#lift(this.#liftedHost, idx, visible, 'pointer', start);
    return true;
  }

  #applyPointerPosition(event: PointerEvent): TreeDropRow<T>[] {
    const dir = this.#ctx.dir();
    const rows = buildTreeDropRows(
      this.#ctx.visibleNodes(),
      this.#liftedValue,
      this.#ctx.compareWith(),
      dir,
    );
    this.#gapIndex = gapFromPointerY(rows, event.clientY);
    this.#desiredLevel = levelFromPointerX(
      rows,
      this.#gapIndex,
      event.clientX,
      { level: this.#liftLevel, x: this.#pointerOriginX },
      dir,
    );
    return rows;
  }

  #onPointerMove(event: PointerEvent): void {
    if (this.#mode !== 'pointer') {
      return;
    }
    const rows = this.#applyPointerPosition(event);
    const target = resolveTreeDrop(
      rows,
      this.#gapIndex,
      this.#desiredLevel,
      this.#ctx.compareWith(),
    );
    this.#publishDropTarget(rows, target);

    this.#previewController?.moveTo({ x: event.clientX, y: event.clientY });
  }

  #onPointerCommit(event: PointerEvent): void {
    if (this.#mode !== 'pointer') {
      return;
    }
    this.#applyPointerPosition(event);
    this.#commitSession();
  }

  #lift(
    host: HTMLElement,
    visibleIdx: number,
    visible: readonly ForTreeVisibleNode<T>[],
    mode: 'keyboard' | 'pointer',
    point?: PreviewPoint,
  ): void {
    const entry = visible[visibleIdx];
    const origin = resolveTreeLiftContext(visible, visibleIdx);
    if (!entry || !origin) {
      return;
    }

    this.#pendingFocus?.cancel();
    this.#pendingFocus = null;
    this.#liftedValue = origin.value;
    this.#previousParent = origin.parentValue;
    this.#previousIndex = origin.previousIndex;
    this.#wasExpanded = this.#ctx.isExpanded(origin.value);
    this.#label = treeNodeLabel(entry);
    this.#mode = mode;
    this.#liftedHost = host;

    if (this.#wasExpanded) {
      this.#ctx.setExpanded(origin.value, false);
    }

    if (mode === 'pointer' && point) {
      this.#createPreview(host, point);
    }

    const equals = this.#ctx.compareWith();
    const rows = buildTreeDropRows(
      this.#ctx.visibleNodes(),
      this.#liftedValue,
      equals,
      this.#ctx.dir(),
    );
    this.#gapIndex = Math.min(visibleIdx, rows.length);
    this.#liftLevel = entry.handle.level();
    this.#desiredLevel = this.#liftLevel;

    this._dragging.set(true);
    this.#publishDropTarget(
      rows,
      resolveTreeDrop(rows, this.#gapIndex, this.#desiredLevel, equals),
    );

    this.#announcer.announce(this.#defaults.dragAnnounceLift(this.#label), 'assertive');
  }

  #createPreview(host: HTMLElement, point: PreviewPoint): void {
    const subtree = ownedGroups(host);
    const displays = subtree.map((group) => ({
      value: group.style.getPropertyValue('display'),
      priority: group.style.getPropertyPriority('display'),
    }));
    subtree.forEach((group) => group.style.setProperty('display', 'none', 'important'));
    const preview = createDragPreview(host, this.#document);
    subtree.forEach((group, i) =>
      group.style.setProperty('display', displays[i]!.value, displays[i]!.priority),
    );
    if (preview.element) {
      ownedGroups(preview.element).forEach((group) => group.remove());
    }
    this.#previewController = new PreviewController({
      source: host,
      point,
      preview,
      doc: this.#document,
      boundary: null,
      lockAxis: () => null,
    });
  }

  #publishDropTarget(rows: TreeDropRow<T>[], target: TreeDropTarget<T>): boolean {
    const indicator = resolveDropIndicator(rows, this.#gapIndex, target.level);
    const valid =
      this.#liftedValue !== null && this.#accepts(this.#dropEvent(this.#liftedValue, target));
    this._dropTargetValid.set(indicator !== null && valid);
    this._dropLevel.set(target.level);
    this.#dropIndicator.set(indicator === null ? null : { ...indicator, valid });
    return valid;
  }

  #dropEvent(node: T, target: TreeDropTarget<T>): ForTreeDragDropEvent<T> {
    return {
      node,
      previousParent: this.#previousParent,
      newParent: target.parentValue,
      previousIndex: this.#previousIndex,
      currentIndex: target.index,
    };
  }

  #accepts(event: ForTreeDragDropEvent<T>): boolean {
    const veto = this.canDrop();
    return veto === undefined || veto(event);
  }

  #commitSession(): void {
    if (this.#mode === 'idle' || this.#liftedValue === null) {
      return;
    }
    const visible = this.#ctx.visibleNodes();
    const equals = this.#ctx.compareWith();
    const rows = buildTreeDropRows(visible, this.#liftedValue, equals, this.#ctx.dir());
    const target = resolveTreeDrop(rows, this.#gapIndex, this.#desiredLevel, equals);

    const parentLabel = treeParentLabel(visible, target.parentValue, equals);
    const total = treeDropTotal(visible, target, (v) => this.#ctx.isExpanded(v), equals);
    const event = this.#dropEvent(this.#liftedValue, target);

    if (!this.#accepts(event)) {
      this.#restoreExpansion();
      this.#announcer.announce(this.#defaults.dragAnnounceInvalid(this.#label), 'assertive');
      this.#clearSession();
      return;
    }

    this.#restoreExpansion();
    if (this.#liftedHost !== null) {
      this.#followDroppedNode(this.#liftedHost, event.node, event.newParent);
    }
    this.nodeDrop.emit(event);
    this.#announcer.announce(
      this.#defaults.dragAnnounceDrop(this.#label, parentLabel, target.index + 1, total),
      'assertive',
    );
    this.#clearSession();
  }

  #followDroppedNode(from: HTMLElement, node: T, parent: T | null): void {
    this.#pendingFocus = focusWhenMounted({
      injector: this.#injector,
      document: this.#document,
      from,
      target: () => this.#visibleHost(node) ?? (parent === null ? null : this.#visibleHost(parent)),
      release: () => {
        this.#pendingFocus = null;
      },
    });
  }

  #visibleHost(value: T): HTMLElement | null {
    const equals = this.#ctx.compareWith();
    return this.#ctx.visibleNodes().find((e) => equals(e.value, value))?.handle.host ?? null;
  }

  #cancelSession(restore: boolean): void {
    if (restore) {
      this.#restoreExpansion();
      this.#announcer.announce(this.#defaults.dragAnnounceCancel(this.#label), 'assertive');
    }
    this.#clearSession();
  }

  #restoreExpansion(): void {
    if (this.#wasExpanded && this.#liftedValue !== null) {
      this.#ctx.setExpanded(this.#liftedValue, true);
    }
  }

  #clearSession(): void {
    this.#mode = 'idle';
    this.#liftedValue = null;
    this.#previousParent = null;
    this.#previousIndex = 0;
    this.#gapIndex = 0;
    this.#desiredLevel = 1;
    this.#wasExpanded = false;
    this.#liftedHost = null;
    this.#label = '';

    if (this.#previewController) {
      this.#previewController.destroy();
      this.#previewController = null;
    }

    this._dragging.set(false);
    this._dropTargetValid.set(false);
    this._dropLevel.set(null);
    this.#dropIndicator.set(null);
  }

  #resolveAndAnnounceMove(visible: readonly ForTreeVisibleNode<T>[]): void {
    const equals = this.#ctx.compareWith();
    const rows = buildTreeDropRows(visible, this.#liftedValue, equals, this.#ctx.dir());
    const target = resolveTreeDrop(rows, this.#gapIndex, this.#desiredLevel, equals);
    this.#desiredLevel = target.level;
    if (!this.#publishDropTarget(rows, target)) {
      this.#announcer.announce(this.#defaults.dragAnnounceInvalid(this.#label), 'polite');
      return;
    }

    const parentLabel = treeParentLabel(visible, target.parentValue, equals);
    const total = treeDropTotal(visible, target, (v) => this.#ctx.isExpanded(v), equals);

    this.#announcer.announce(
      this.#defaults.dragAnnounceMove(this.#label, parentLabel, target.index + 1, total),
      'polite',
    );
  }
}
