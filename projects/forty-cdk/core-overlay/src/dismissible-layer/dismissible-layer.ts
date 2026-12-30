import { DOCUMENT, DestroyRef, ElementRef, Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

import {
  composedContains,
  EscapeArbiter,
  isImeComposing,
  LayerOrder,
  type OrderedLayer,
  resolveActiveElement,
  resolveEventTarget,
} from 'forty-cdk/core';

/**
 * The outside-interaction channels a {@link DismissibleLayer} can own. A layer
 * declares the channels it wants routed to it at {@link DismissibleLayer.activate};
 * {@link DismissibleLayerStack} dispatches an outside `pointerdown` / `focusin`
 * to the topmost layer that declared the matching channel. Escape is not a
 * channel — it is dispatched to the topmost active layer, and to a layer below
 * only while every layer above it declines the key (see
 * {@link DismissibleLayerActivateOptions.onEscapeKeyDown}).
 */
export type DismissibleLayerChannel = 'pointer' | 'focus';

/**
 * Declared nesting position of a layer inside a chain of layers that are
 * structurally nested (a menubar menu and its submenus, a submenu and its own
 * submenu). {@link DismissibleLayerStack} orders such a chain by `depth` rather
 * than by activation order, so a deeper level is always dispatched to before
 * its ancestors even when both levels mount in the same render pass and the
 * `afterNextRender` callbacks fire child-before-parent.
 *
 * A layer that declares no nesting keeps the plain LIFO behaviour: it is pushed
 * on top of everything, and never reorders relative to a chain it does not
 * belong to (a Dialog opened from inside a submenu still lands topmost).
 */
export interface DismissibleLayerNesting {
  /**
   * Identity of the chain this layer belongs to — typically the coordination
   * context of the outermost level. Only layers sharing a chain are ordered
   * against each other by `depth`.
   */
  readonly chain: object;
  /** `0` for the outermost level, `+1` per nesting level below it. */
  readonly depth: number;
}

/**
 * Options passed to `DismissibleLayer.activate`. Each handler receives the
 * native event; the consumer owns the close decision inside its own handler
 * (there is no separate default-dismiss callback).
 */
export interface DismissibleLayerActivateOptions {
  /**
   * The outside-interaction channels this layer owns. The stack routes an
   * outside `pointerdown` to the topmost layer declaring `'pointer'` and an
   * outside `focusin` to the topmost layer declaring `'focus'`, so an
   * Escape-only surface (Tooltip, HoverCard) declares `[]` and stays
   * transparent to the real dismissible layers beneath it. Escape is dispatched
   * from the topmost layer down regardless of this declaration.
   */
  channels: readonly DismissibleLayerChannel[];

  /**
   * Declared position of this layer inside a chain of structurally nested
   * layers. When present, {@link DismissibleLayerStack} inserts the layer by
   * depth within its chain instead of pushing it on top, so the stack order
   * reflects the nesting rather than the order the levels happened to activate
   * in. Omit for a standalone overlay.
   */
  nesting?: DismissibleLayerNesting;

  /**
   * The element the surface was opened from. A layer whose anchor lies inside
   * another layer, or inside a layer stacked above that one, counts as nested
   * in it (see {@link DismissibleLayer.hasNestedLayer}).
   */
  anchor?: Element;

  /**
   * Fired when a layer nested in this one is removed from the stack, after the
   * removal.
   */
  onNestedLayerRemoved?: () => void;

  /**
   * Fired when the user presses `Escape` while this is the topmost layer, or while every layer
   * stacked above it declined the key. Return `false` to decline it too: the key is then offered
   * to the layer below, unless this layer is
   * {@link DismissibleLayerActivateOptions.modal | modal}. Any other return value keeps it.
   */
  onEscapeKeyDown?: (event: KeyboardEvent) => unknown;

  /**
   * Fired when the user pointer-downs outside this layer's host. Return `true` when the handler
   * closed the layer: only then is the press offered to the pointer layer below, and only when that
   * layer opted in through {@link DismissibleLayerActivateOptions.cascadeOutsidePress}.
   */
  onPointerDownOutside?: (event: PointerEvent) => unknown;

  /**
   * Fired when the user pointer-downs **inside** this layer's host or one of its `exemptElements`
   * — the mirror of `onPointerDownOutside`.
   *
   * It answers "was that press mine?" with the same containment rule the dismissal path uses,
   * instead of the owner re-deriving the surface set from its own host listeners.
   */
  onPointerDownInside?: (event: PointerEvent) => void;

  /**
   * Fired when focus moves outside this layer's host. That includes focus moving into an
   * `<iframe>` outside it, which the host document observes only as its window losing focus:
   * `event` is then the window's `blur`.
   */
  onFocusOutside?: (event: FocusEvent) => void;

  /**
   * Fired in addition to `onPointerDownOutside` / `onFocusOutside` for
   * consumers that don't care which one occurred.
   */
  onInteractOutside?: (event: PointerEvent | FocusEvent) => void;

  /**
   * Extra elements whose subtrees count as "inside" for outside-pointer /
   * outside-focus checks (e.g. a portaled popover content owned by this
   * layer). Recomputed on every event so that DOM mutations are picked up,
   * and handed the node being tested so an owner can leave part of an exempt
   * subtree outside.
   */
  exemptElements?: (target: Node) => readonly Element[];

  /**
   * Whether this layer also closes on an outside press that the pointer layer directly above it
   * closed on. Read on every press. Without it, an outside press reaches only the topmost pointer
   * layer.
   *
   * The cascade walks down one pointer layer at a time and stops at the first layer that contains
   * the press, keeps itself open, did not opt in, or is
   * {@link DismissibleLayerActivateOptions.modal | modal}.
   */
  cascadeOutsidePress?: () => boolean;

  /**
   * Whether this layer is a modal surface. A modal layer ends an outside-press cascade: a press it
   * receives is never offered to the layers beneath it.
   */
  modal?: boolean;
}

const EMPTY_ACTIVATE_OPTIONS: DismissibleLayerActivateOptions = { channels: [] };

/**
 * Application-scoped registry that owns the document listeners used by
 * dismissible layers. Created once per Angular bootstrap (one per SSR
 * request), tied to the root injector lifetime.
 *
 * Listeners are installed on the first layer activation and removed with the last, and a
 * `DestroyRef` hook clears both the listeners and the stack, so no bootstrap leaves listeners
 * behind. Installation is a no-op off-browser.
 *
 * **Stack order** is activation order for standalone layers, but a layer declaring a
 * {@link DismissibleLayerNesting} is inserted by nesting depth within its chain. Activation order
 * is a render-timing artifact — a menu and its submenu mounted in one pass run their
 * `afterNextRender` callbacks child-before-parent — so ordering by timing would place an ancestor
 * above its own descendant, making the descendant's first focus read as `focusOutside` and collapse
 * the chain.
 *
 * **Listener phases are asymmetric.** `pointerdown` and `focusin` register on the
 * capture phase, so an outside interaction is detected even when overlay content stops
 * propagation. `keydown` registers on the bubble phase instead, because the per-overlay Escape
 * handlers call `stopPropagation()` after closing — which is what keeps one Escape from closing an
 * ancestor layer too. The accepted trade-off is that overlay content with its own bubble-phase
 * `keydown` handler calling `stopPropagation()` can swallow Escape before it arrives.
 *
 * An Escape that belongs to an IME composition (see `isImeComposing`) is never dispatched: it
 * cancels the conversion, not the topmost layer.
 *
 * **A press inside an `<iframe>` reaches no document listener**: it is dispatched in the frame's
 * own document, and engines do not consistently fire `focusin` on the `<iframe>` element either.
 * What the host document does observe is its window's `blur` with the frame as the active element,
 * resolved through open shadow roots, so the stack also listens for that and dispatches it on the
 * `'focus'` channel as focus moving to the frame — once, even in an engine that also reports the
 * frame's `focusin`.
 */
@Injectable({ providedIn: 'root' })
export class DismissibleLayerStack {
  readonly #document = inject(DOCUMENT);
  readonly #isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly #order = inject(LayerOrder);

  readonly #stack: DismissibleLayer[] = [];
  #listening = false;
  #lastFocusInTarget: EventTarget | null = null;

  readonly #onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || isImeComposing(event)) {
      return;
    }
    if (event.defaultPrevented) {
      return;
    }
    if (this.#order.quiet) {
      return;
    }
    for (const layer of [...this.#stack].reverse()) {
      if (this.#surfacesAbove(layer).length > 0) {
        return;
      }
      if (layer.isActive && (layer.handleEscape(event) || layer.isModal)) {
        return;
      }
    }
  };
  readonly #onPointerDown = (event: Event): void => {
    if (this.#order.quiet) {
      return;
    }
    const [topmost, ...below] = this.#layersForChannel('pointer');
    if (!topmost || this.#keptAbove(topmost, event)) {
      return;
    }
    if (!topmost.handlePointerDown(event as PointerEvent) || topmost.isModal) {
      return;
    }
    for (const layer of below) {
      if (!layer.isActive || !layer.cascadesOutsidePress() || this.#keptAbove(layer, event)) {
        return;
      }
      if (!layer.handlePointerDown(event as PointerEvent) || layer.isModal) {
        return;
      }
    }
  };
  readonly #onFocusIn = (event: Event): void => {
    this.#lastFocusInTarget = resolveEventTarget(event);
    if (this.#order.quiet) {
      return;
    }
    this.#onFocusOn(event as FocusEvent);
  };
  readonly #onWindowBlur = (event: FocusEvent): void => {
    if (this.#order.quiet) {
      return;
    }
    const frame = resolveActiveElement(this.#document);
    if (!(frame instanceof HTMLIFrameElement) || frame === this.#lastFocusInTarget) {
      return;
    }
    this.#lastFocusInTarget = frame;
    this.#onFocusOn(event, frame);
  };

  constructor() {
    const unregisterEscapeQuery = inject(EscapeArbiter).register((node) =>
      this.#hasEscapeLayerAbove(node),
    );
    inject(DestroyRef).onDestroy(() => {
      unregisterEscapeQuery();
      this.#removeListeners();
      this.#stack.forEach((layer) => layer.leaveOrder?.());
      this.#stack.length = 0;
    });
  }

  /** @internal */
  push(layer: DismissibleLayer): void {
    const index = this.#insertionIndex(layer);
    layer.leaveOrder = this.#order.enter(layer, this.#stack[index]);
    this.#stack.splice(index, 0, layer);
    if (this.#stack.length === 1) {
      this.#installListeners();
    }
  }

  /** @internal */
  remove(layer: DismissibleLayer): void {
    const idx = this.#stack.indexOf(layer);
    if (idx < 0) {
      return;
    }
    const anchor = layer.anchor;
    const hosts = anchor
      ? this.#stack.slice(0, idx).filter((below) => this.containsFromLayer(below, anchor))
      : [];
    this.#stack.splice(idx, 1);
    layer.leaveOrder?.();
    if (this.#stack.length === 0) {
      this.#removeListeners();
    }
    for (const host of hosts) {
      host.nestedLayerRemoved();
    }
  }

  /**
   * @internal Whether `target` is inside `layer` or inside any layer stacked
   * above it, surfaces of the kit included. A layer stacked above the chosen
   * channel handler (e.g. an interactive Escape-only HoverCard over a Popover)
   * counts as "inside", so an interaction within it never leaks an "outside"
   * dismissal to the layer below.
   */
  containsFromLayer(layer: DismissibleLayer, target: Node): boolean {
    const idx = this.#stack.indexOf(layer);
    if (idx < 0) {
      return layer.contains(target);
    }
    for (let i = idx; i < this.#stack.length; i++) {
      const above = this.#stack[i];
      if (above && above.contains(target)) {
        return true;
      }
    }
    return this.#surfacesAbove(layer).some((surface) => surface.contains(target));
  }

  /**
   * @internal Whether a layer stacked above `layer` was opened from inside it:
   * its anchor is inside `layer` or inside another layer stacked above it.
   */
  hasNestedLayer(layer: DismissibleLayer): boolean {
    const idx = this.#stack.indexOf(layer);
    if (idx < 0) {
      return false;
    }
    for (let i = idx + 1; i < this.#stack.length; i++) {
      const anchor = this.#stack[i]?.anchor;
      if (anchor && this.containsFromLayer(layer, anchor)) {
        return true;
      }
    }
    return false;
  }

  /**
   * @internal Whether `layer` is the topmost layer declaring `channel`, i.e. the
   * one an outside interaction on that channel is dispatched to.
   */
  isTopmostForChannel(layer: DismissibleLayer, channel: DismissibleLayerChannel): boolean {
    return (
      this.#topmostForChannel(channel) === layer && this.#surfacesAbove(layer, channel).length === 0
    );
  }

  /**
   * Runs `fn` with the dispatcher suppressed. While suppressed, neither
   * Escape, pointer-down outside, nor focus-outside events are forwarded
   * to the topmost layer. Refcounted so nested teardowns nest correctly.
   */
  suppress<T>(fn: () => T): T {
    return this.#order.quietly(fn);
  }

  /**
   * Whether an `Escape` pressed inside `node` reaches an active layer before any layer containing
   * `node`: walking down from the top, an active layer comes first. Answers `false` while the
   * dispatcher is suppressed, since it would then dispatch to no layer.
   */
  #hasEscapeLayerAbove(node: Node): boolean {
    if (this.#order.quiet) {
      return false;
    }
    for (let i = this.#stack.length - 1; i >= 0; i--) {
      const layer = this.#stack[i];
      if (!layer) {
        continue;
      }
      if (layer.contains(node)) {
        return false;
      }
      if (layer.isActive) {
        return true;
      }
    }
    return false;
  }

  /** The surfaces of the kit opened over `layer`, or only the ones that hear `channel`. */
  #surfacesAbove(
    layer: DismissibleLayer,
    channel?: DismissibleLayerChannel,
  ): readonly OrderedLayer[] {
    return this.#order
      .above(layer)
      .filter((other) => other.closedBy && (!channel || other.owns(channel)));
  }

  /**
   * Whether a press outside goes no further down than a surface of the kit opened over `layer`: the
   * surface stayed open, or `layer` did not opt into the presses that close what is over it.
   */
  #keptAbove(layer: DismissibleLayer, event: Event): boolean {
    const target = resolveEventTarget(event);
    const surfaces = this.#surfacesAbove(layer, 'pointer');
    if (surfaces.length === 0 || !target || this.containsFromLayer(layer, target)) {
      return false;
    }
    const closed = surfaces.filter(({ closedBy }) => closedBy?.(event));
    return closed.length < surfaces.length || !layer.cascadesOutsidePress();
  }

  #onFocusOn(event: FocusEvent, target?: Node): void {
    const topmost = this.#topmostForChannel('focus');
    if (topmost && this.#surfacesAbove(topmost, 'focus').length === 0) {
      topmost.handleFocusIn(event, target);
    }
  }

  #installListeners(): void {
    if (!this.#isBrowser || this.#listening) {
      return;
    }
    this.#listening = true;
    this.#document.addEventListener('keydown', this.#onKeyDown);
    this.#document.addEventListener('pointerdown', this.#onPointerDown, true);
    this.#document.addEventListener('focusin', this.#onFocusIn, true);
    this.#document.defaultView?.addEventListener('blur', this.#onWindowBlur);
  }

  #removeListeners(): void {
    if (!this.#listening) {
      return;
    }
    this.#listening = false;
    this.#document.removeEventListener('keydown', this.#onKeyDown);
    this.#document.removeEventListener('pointerdown', this.#onPointerDown, true);
    this.#document.removeEventListener('focusin', this.#onFocusIn, true);
    this.#document.defaultView?.removeEventListener('blur', this.#onWindowBlur);
    this.#lastFocusInTarget = null;
  }

  /**
   * Where a newly activated layer belongs. Plain LIFO (the top of the stack)
   * unless the layer declared a {@link DismissibleLayerNesting}: then it slides
   * down past the trailing run of layers from the same chain that sit deeper
   * than it, so an ancestor activating after its own descendant still lands
   * below it. The scan stops at the first layer that is not a deeper
   * level of the same chain, so an unrelated overlay (a Dialog opened from
   * inside a submenu) is never jumped over.
   */
  #insertionIndex(layer: DismissibleLayer): number {
    const nesting = layer.nesting;
    let idx = this.#stack.length;
    if (!nesting) {
      return idx;
    }
    while (idx > 0) {
      const below = this.#stack[idx - 1]?.nesting;
      if (!below || below.chain !== nesting.chain || below.depth <= nesting.depth) {
        break;
      }
      idx--;
    }
    return idx;
  }

  #layersForChannel(channel: DismissibleLayerChannel): DismissibleLayer[] {
    const layers: DismissibleLayer[] = [];
    for (let i = this.#stack.length - 1; i >= 0; i--) {
      const layer = this.#stack[i];
      if (layer && layer.owns(channel)) {
        layers.push(layer);
      }
    }
    return layers;
  }

  #topmostForChannel(channel: DismissibleLayerChannel): DismissibleLayer | undefined {
    for (let i = this.#stack.length - 1; i >= 0; i--) {
      const layer = this.#stack[i];
      if (layer && layer.owns(channel)) {
        return layer;
      }
    }
    return undefined;
  }
}

/**
 * Coordinates the standard "dismissible surface" interactions used by modal
 * dialogs, popovers, dropdown menus, drawers, and any other transient
 * overlay: Escape, pointer-down outside, focus-outside.
 *
 * Dispatch is per channel. Escape goes to the topmost active layer, and reaches
 * a layer below only when every layer above it declined the key, so one Escape
 * still closes at most one layer and never crosses a modal layer.
 * Pointer-down-outside and focus-outside instead go to the topmost
 * layer that declared the matching channel: a layer that owns only Escape (e.g.
 * a Tooltip, declaring `channels: []`) is transparent to outside-pointer /
 * focus for the real dismissible layers beneath it, so a tooltip visible over
 * an open menu never shadows the menu's outside-click dismissal. Nested
 * real layers (a popover inside a dialog) still resolve to a single topmost
 * handler per channel, so single-dismiss semantics hold — unless a lower layer
 * opts into `cascadeOutsidePress`, in which case an outside press the layer
 * above it closed on reaches it too.
 *
 * Containment is stack-aware: an interaction inside a layer stacked *above* the
 * chosen handler counts as "inside", so an interactive Escape-only surface (a
 * HoverCard over a Popover) never leaks an outside dismissal to the layer below.
 *
 * Dispatch goes through a single shared document listener, so synchronous
 * changes to the stack from a handler don't leak into sibling listeners.
 */
export class DismissibleLayer {
  /** @internal Takes the layer out of the order it shares with the surfaces of the kit. */
  leaveOrder?: () => void;

  readonly #host: HTMLElement;
  readonly #stack: DismissibleLayerStack;
  #options: DismissibleLayerActivateOptions = EMPTY_ACTIVATE_OPTIONS;
  #channels: ReadonlySet<DismissibleLayerChannel> = new Set();
  #active = false;

  constructor(host: HTMLElement, stack: DismissibleLayerStack) {
    this.#host = host;
    this.#stack = stack;
  }

  get host(): HTMLElement {
    return this.#host;
  }

  /** @internal The same as {@link host}, for the order shared with the surfaces of the kit. */
  get element(): HTMLElement {
    return this.#host;
  }

  get isActive(): boolean {
    return this.#active;
  }

  /**
   * @internal The nesting position declared at `activate`, or `undefined` for a
   * standalone layer. Read by {@link DismissibleLayerStack} to place the layer
   * by nesting depth instead of activation order. Public only so the stack can
   * read it, not part of the supported API.
   */
  get nesting(): DismissibleLayerNesting | undefined {
    return this.#options.nesting;
  }

  /**
   * @internal The anchor declared at `activate`. Read by
   * {@link DismissibleLayerStack} to tell which layers are nested in which.
   */
  get anchor(): Element | undefined {
    return this.#options.anchor;
  }

  /**
   * Whether this layer is active and a layer opened from inside it is still
   * stacked above it: one whose anchor lies inside this layer, or inside a
   * layer stacked above this one.
   */
  hasNestedLayer(): boolean {
    return this.#active && this.#stack.hasNestedLayer(this);
  }

  /**
   * @internal Called by {@link DismissibleLayerStack} after a layer nested in
   * this one was removed.
   */
  nestedLayerRemoved(): void {
    this.#options.onNestedLayerRemoved?.();
  }

  /**
   * Pushes this layer onto the dispatch stack. Calling `activate` twice
   * without an intervening `deactivate` is a no-op.
   */
  activate(options: DismissibleLayerActivateOptions): void {
    if (this.#active) {
      return;
    }
    this.#active = true;
    this.#options = options;
    this.#channels = new Set(options.channels);
    this.#stack.push(this);
  }

  /** Removes this layer from the stack. */
  deactivate(): void {
    if (!this.#active) {
      return;
    }
    this.#active = false;
    this.#stack.remove(this);
    this.#options = EMPTY_ACTIVATE_OPTIONS;
    this.#channels = new Set();
  }

  /**
   * Convenience wrapper around the stack's `suppress`. Lets owners
   * suppress the dispatcher without needing a fresh injection context
   * (e.g. inside `DestroyRef.onDestroy` or imperative teardown closures).
   */
  suppress<T>(fn: () => T): T {
    return this.#stack.suppress(fn);
  }

  /**
   * @internal Whether this layer declared ownership of `channel`. Read by
   * {@link DismissibleLayerStack} to route an outside pointer-down / focus to
   * the topmost owning layer. Public only so the stack can read it, not part of
   * the supported API.
   */
  owns(channel: DismissibleLayerChannel): boolean {
    return this.#channels.has(channel);
  }

  /**
   * Whether this layer is active and is the topmost layer declaring `channel`, so no other layer
   * stacked above it would receive an outside interaction on that channel first.
   */
  isTopmostFor(channel: DismissibleLayerChannel): boolean {
    return this.#active && this.#stack.isTopmostForChannel(this, channel);
  }

  /**
   * @internal Whether `target` is inside this layer's host or its exempt
   * elements. Read by {@link DismissibleLayerStack} when walking the stack for
   * stack-aware containment. Public only so the stack can read it.
   *
   * Containment is composed-tree containment, the counterpart of the deep
   * target {@link resolveEventTarget} resolves: plain `Node.contains` answers
   * within one node tree, so a press on a control inside a web component's
   * shadow root — a target the composed path resolves precisely — would read as
   * a press outside the surface that renders it.
   */
  contains(target: Node): boolean {
    if (composedContains(this.#host, target)) {
      return true;
    }
    const exempt = this.#options.exemptElements?.(target);
    if (!exempt) {
      return false;
    }
    for (const el of exempt) {
      if (composedContains(el, target)) {
        return true;
      }
    }
    return false;
  }

  /**
   * @internal Dispatched by {@link DismissibleLayerStack} to the topmost layer
   * on `Escape`, and to each layer below it while the layers above decline the
   * key. Returns whether this layer kept it. Public only so the stack can call it
   * without exploiting a TS visibility loophole; not part of the supported API
   * (stripped from `.d.ts`).
   */
  handleEscape(event: KeyboardEvent): boolean {
    return this.#options.onEscapeKeyDown?.(event) !== false;
  }

  /**
   * @internal Dispatched by {@link DismissibleLayerStack} to the topmost layer
   * declaring the `'pointer'` channel on an outside `pointerdown`, and to each
   * layer below it an outside-press cascade reaches. Returns whether the press
   * was outside and the layer closed on it. See {@link handleEscape}.
   */
  handlePointerDown(event: PointerEvent): boolean {
    const target = resolveEventTarget(event);
    if (!target) {
      return false;
    }
    if (this.#stack.containsFromLayer(this, target)) {
      this.#options.onPointerDownInside?.(event);
      return false;
    }
    const closed = this.#options.onPointerDownOutside?.(event) === true;
    this.#options.onInteractOutside?.(event);
    return closed;
  }

  /**
   * @internal Whether this layer declared itself modal at `activate`. Read by
   * {@link DismissibleLayerStack} to end an outside-press cascade.
   */
  get isModal(): boolean {
    return this.#options.modal === true;
  }

  /**
   * @internal Whether this layer currently opts into an outside-press cascade.
   * Read by {@link DismissibleLayerStack} on every press.
   */
  cascadesOutsidePress(): boolean {
    return this.#options.cascadeOutsidePress?.() === true;
  }

  /**
   * @internal Dispatched by {@link DismissibleLayerStack} to the topmost layer
   * declaring the `'focus'` channel on an outside `focusin`, and on the
   * window `blur` that moves focus into an `<iframe>`, with that frame as
   * `target`. See {@link handleEscape}.
   */
  handleFocusIn(event: FocusEvent, target: Node | null = resolveEventTarget(event)): void {
    if (!target || this.#stack.containsFromLayer(this, target)) {
      return;
    }
    this.#options.onFocusOutside?.(event);
    this.#options.onInteractOutside?.(event);
  }
}

/**
 * Creates a `DismissibleLayer` for the directive's host element and wires
 * deactivation into `DestroyRef`. The host primitive owns activation
 * (typically via an `effect()` watching the open state).
 *
 * Use `layer.suppress(fn)` to run a callback with the dispatcher
 * suppressed (e.g. across a focus-return that would otherwise
 * cascade-dismiss the next topmost layer).
 */
export function injectDismissibleLayer(): DismissibleLayer {
  const host = inject<ElementRef<HTMLElement>>(ElementRef);
  const stack = inject(DismissibleLayerStack);
  const layer = new DismissibleLayer(host.nativeElement, stack);
  inject(DestroyRef).onDestroy(() => layer.deactivate());
  return layer;
}
