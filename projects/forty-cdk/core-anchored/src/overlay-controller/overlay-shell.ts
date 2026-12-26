import { DestroyRef, effect, ElementRef, inject, type Signal } from '@angular/core';
import type { ReferenceElement } from '@floating-ui/dom';

import {
  afterNextRenderCancellable,
  cancelDefault,
  findFirstFocusable,
  findTabbableEdges,
  fromSurfaceIn,
  isInitialFocusTarget,
  leavesTabSequence,
  resolveActiveElement,
  resolveEventTarget,
  runInitialFocusMove,
  type VetoableNativeEvent,
} from 'forty-cdk/core';
import {
  buildOutsideVetoOptions,
  injectDismissibleLayer,
  ModalPeerRegistry,
  ModalActivationOrder,
  outsideVetoChannels,
  type DismissibleLayerActivateOptions,
  type DismissibleLayerNesting,
} from 'forty-cdk/core-overlay';

import { CloseReasonState } from './close-reason-state';

/**
 * The positioning strategy a trigger-anchored surface hands the shell, built by
 * `floatingPositioner` or `itemAlignedPositioner`. The shell installs it once at construction, so
 * switching strategies means remounting the surface. The installed positioner portals the host
 * by default, so the shell never calls `injectPortal` itself.
 */
export interface OverlayShellPositioner {
  /** The element the surface anchors to, also read to resolve the modal that owns the surface. */
  readonly reference: Signal<ReferenceElement | null>;
  /** Whether the surface is open. The shell scopes the closes it requests itself to one open. */
  readonly open: Signal<boolean>;
  /** Installs the positioner on the host. Called once, from the shell's injection context. */
  readonly attach: () => void;
}

/**
 * Outside-interaction wiring for a trigger-anchored overlay.
 *
 * Each wired channel builds one `VetoableNativeEvent` and hands it to both the specific emitter and
 * the composite `interactOutside` one, so a `preventDefault()` from either vetoes the close. When
 * nothing vetoes and `dismissible()` is `true`, the shell calls `requestClose` with the channel's
 * reason. `dismissible` and `requestClose` are required whenever any outside channel is wired.
 *
 * `exemptElements` is re-read on every event, so newly portaled siblings and swapped triggers are
 * honoured.
 *
 * Escape is forwarded verbatim and never participates in the outside-close: its close behaviour
 * differs per primitive, so emitting and closing stay the consumer's decision.
 *
 * Every callback is optional; the shell registers a listener only for the channels supplied.
 */
export interface OverlayShellDismissConfig {
  /**
   * Whether an un-vetoed outside interaction fires the implicit
   * `requestClose`. Required when any outside channel
   * (`emitPointerDownOutside` / `emitFocusOutside` / `emitInteractOutside`)
   * is wired.
   */
  readonly dismissible?: Signal<boolean>;
  /**
   * Called with the matching reason when the consumer doesn't veto an outside
   * interaction. The consumer owns the close (and any bookkeeping such as
   * marking the control touched); the shell never touches the directive's
   * close output directly. Required alongside `dismissible`. Each wired outside
   * channel fires its own close, so a specific channel (`emitPointerDownOutside`
   * / `emitFocusOutside`) closes even without `emitInteractOutside` wired. A
   * close requested here does not return focus on destroy, unless the surface
   * reopens before it unmounts and then closes some other way.
   */
  readonly requestClose?: (reason: 'pointerDownOutside' | 'focusOutside') => void;
  /** Forwards the raw Escape `KeyboardEvent` to the consumer; close is consumer-owned. */
  readonly emitEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** Forwards the pointer-down-outside veto to the directive's `(pointerDownOutside)` output. */
  readonly emitPointerDownOutside?: (veto: VetoableNativeEvent<PointerEvent>) => void;
  /** Forwards the focus-outside veto to the directive's `(focusOutside)` output. */
  readonly emitFocusOutside?: (veto: VetoableNativeEvent<FocusEvent>) => void;
  /** Forwards the composite veto to the directive's `(interactOutside)` output. */
  readonly emitInteractOutside?: (veto: VetoableNativeEvent<PointerEvent | FocusEvent>) => void;
  /**
   * Extra elements whose subtrees count as "inside" for outside-pointer /
   * outside-focus checks (e.g. an anchored trigger that lives outside the
   * portaled content). Recomputed on every event so DOM mutations are
   * picked up, and handed the node being tested.
   */
  readonly exemptElements?: (target: Node) => readonly Element[];
  /**
   * Declared nesting position of this surface inside a chain of structurally
   * nested overlays (a menu and its submenus). Forwarded verbatim to the
   * dismissible layer so the stack orders the chain by depth instead of by the
   * order the levels happened to render in. Omit for a standalone overlay.
   */
  readonly nesting?: DismissibleLayerNesting;
  /**
   * Whether the surface also closes on an outside press the overlay stacked directly above it
   * closed on, instead of leaving that press to the topmost overlay alone. Read on every press.
   */
  readonly cascadeOutsidePress?: () => boolean;
  /**
   * Called after a surface opened from inside this one closes, that is an
   * overlay whose anchor lies inside this surface or inside an overlay opened
   * from it.
   */
  readonly onNestedLayerRemoved?: () => void;
}

/**
 * Handle returned by {@link injectOverlayShell}.
 */
export interface OverlayShell {
  /**
   * Whether a surface opened from inside this one is still open above it: an
   * overlay anchored inside this surface, or inside an overlay opened from it.
   * Always `false` for a shell without `dismiss` wiring.
   */
  hasNestedLayer(): boolean;
}

/**
 * Where initial focus should land when the surface mounts.
 *
 * - `'first'` — first focusable descendant of the host (uses the shared
 *   `findFirstFocusable` selector). Falls back to the host element itself.
 * - `'container'` — host element (gets `tabindex="-1"` semantics from the
 *   primitive's host bindings).
 * - `move()` — primitive-owned focus algorithm (e.g. Menu's
 *   `focusInitialEnabledItem`, Select's `focusSelectedOption`). Should return
 *   `true` on success and `false` if no candidate was found, so the shell can
 *   fall back to focusing the host element.
 */
export type OverlayShellInitialFocusMove = 'first' | 'container' | (() => boolean);

/**
 * Optional initial-focus wiring. Absent when the consumer wants focus to
 * stay where it is (Combobox keeps focus in the input; Tooltip / HoverCard
 * have no focus moves).
 *
 * `veto` corresponds to the `(autoFocusOnOpen)` output: returning `true`
 * skips the imperative focus move.
 */
export interface OverlayShellInitialFocusConfig {
  readonly move: OverlayShellInitialFocusMove;
  readonly veto?: () => boolean;
  /**
   * Element the consumer marked as the initial focus target, read once at mount. When it resolves
   * to an element that passes `isInitialFocusTarget`, focus lands there instead of running `move`.
   */
  readonly target?: () => HTMLElement | null;
}

/**
 * Optional return-focus wiring. Absent when the consumer never wants to
 * return focus on destroy (Combobox closes back into the input via its own
 * keydown / blur paths; Tooltip / HoverCard are non-focusing).
 *
 * - `enabled` — the primitive's `[returnFocus]` input. When `false`, the
 *   shell skips the return-focus call entirely.
 * - `target` — the element to focus on destroy (typically the trigger).
 *   Returning `null` is a safe no-op (the trigger may have unmounted).
 * - `veto` — `(autoFocusOnClose)` veto. Returning `true` skips the focus
 *   call.
 * - `skip` — additional opt-out, read before `veto`. The shell already skips
 *   the return after a close it requested itself, through an outside channel
 *   or a Tab out, since focus is then where the user moved it. `skip` covers
 *   the closes that reach the root another way, such as a Tab the root handles
 *   or a close propagated from a nested surface. The shell's own skip lasts one
 *   open: a surface reopened while still mounted returns focus on its next
 *   close like any other.
 */
export interface OverlayShellReturnFocusConfig {
  readonly enabled: Signal<boolean>;
  readonly target: () => HTMLElement | null;
  readonly veto?: () => boolean;
  readonly skip?: () => boolean;
}

/**
 * Optional Tab-out wiring for a non-modal surface portaled away from its trigger. A Tab past the
 * surface's last tabbable lands on the element after `target` in the page's tab order, and a
 * Shift+Tab before its first lands on `target` itself, as if the surface sat right after it.
 *
 * - `target` — the element the surface follows in the tab order (typically the trigger).
 *   Returning `null` leaves Tab to the browser.
 * - `close` — closes the surface after the focus move, unless `dismiss.dismissible()` is
 *   `false`. Return focus is skipped for that close.
 */
export interface OverlayShellTabOutConfig {
  readonly target: () => HTMLElement | null;
  readonly close: () => void;
}

/**
 * Single config for the overlay-content lifecycle. Each sub-bundle is
 * individually optional so each trigger-anchored primitive (Popover, the menu
 * roots, Combobox, Select, DatePicker, TimePicker, Tooltip, HoverCard) can opt
 * in to only the pieces it needs.
 *
 * The shell never reads any of the primitive's own context tokens — the
 * caller forwards each piece as plain signals / callbacks so the shell stays
 * orthogonal to the primitive surface and trivially mockable in tests.
 */
export interface OverlayShellConfig {
  readonly positioner: OverlayShellPositioner;
  readonly dismiss?: OverlayShellDismissConfig;
  readonly initialFocus?: OverlayShellInitialFocusConfig;
  readonly returnFocus?: OverlayShellReturnFocusConfig;
  readonly tabOut?: OverlayShellTabOutConfig;
}

/**
 * Owns the lifecycle of a portaled, trigger-anchored overlay surface — the `*-content` directives
 * of Popover, the menu family, Combobox, Select, Tooltip and HoverCard.
 *
 * Positioning is delegated to the configured positioner, which portals the host itself: the caller
 * must not also call `injectPortal`.
 *
 * When configured, the shell activates a dismissible layer after the first render, performs the
 * initial focus move — falling back to the host when the move finds no candidate — and restores
 * focus to the return target on destroy. Both focus moves are skipped when their `veto()` returns
 * truthy, which is how `autoFocusOnOpen` / `autoFocusOnClose` are honoured. The return is also
 * skipped when the surface closed through one of its own outside channels or a Tab out, without
 * consulting `veto`: focus already moved where the user put it. That skip belongs to the open the
 * close ended, so a surface reopened before it unmounts returns focus on its next close, and one
 * reopened after a Tab out gets its dismissible layer back.
 *
 * Return focus runs after the portaled node has been detached, so the trigger receives the focus
 * event in a settled layout.
 *
 * Must be called from an injection context. The host's `ElementRef` is forwarded to the dismissible
 * layer and the positioner.
 */
export function injectOverlayShell(config: OverlayShellConfig): OverlayShell {
  const host = inject<ElementRef<HTMLElement>>(ElementRef);
  const el = host.nativeElement;
  const peerRegistry = inject(ModalPeerRegistry);
  const order = inject(ModalActivationOrder);

  // 1. Dismissible layer. Created BEFORE the positioner so its
  //    `DestroyRef.onDestroy` (dismissible.deactivate) registers first and
  //    therefore runs first on teardown — i.e. the layer is removed from
  //    the stack before the positioner's portal removes the node from the
  //    DOM. That ordering matches every pre-shell *-content directive and
  //    avoids a window where a focusin fired during DOM removal could
  //    route through `handleFocusIn` and trigger a spurious onFocusOutside.
  const dismissCfg = config.dismiss;
  const layer = dismissCfg !== undefined ? injectDismissibleLayer() : null;
  let layerOptions: DismissibleLayerActivateOptions | null = null;
  const ownClose = new CloseReasonState<'outside' | 'tab'>(config.positioner.open);

  // 2. Positioner.
  config.positioner.attach();

  // 3. afterNextRender — activate the layer and run initial focus once
  //    input bindings have settled. Both pieces depend on having a
  //    fully-rendered host element (exempt-element queries, focus targets).
  //    `afterNextRenderCancellable` makes the destroy-before-render path safe.
  //    On the true-async path (queued render after destroy) the callback is
  //    cancelled, so the dismissible layer is never pushed onto the stack. On
  //    the synchronous-teardown path the callback flushes just before the
  //    layer's own `DestroyRef.onDestroy` (registered above via
  //    `injectDismissibleLayer`, so it runs first among the destroy hooks),
  //    which pops the just-pushed layer. Either way the stack is left without
  //    a dead topmost entry that would swallow every later Escape /
  //    pointer-down-outside.
  let destroyed = false;
  let releasePeer: (() => void) | null = null;
  inject(DestroyRef).onDestroy(() => {
    destroyed = true;
    releasePeer?.();
    releasePeer = null;
  });
  afterNextRenderCancellable(() => {
    const anchor = resolveModalAnchor(config);
    order.after(order.enclosingHeld(anchor), () => {
      if (!destroyed) {
        activate(anchor);
      }
    });
  });

  const activate = (anchor: Element | null): void => {
    // Modal-peer registration (#676). The positioner's portal ran in an
    // earlier hook of this same render batch, so the host is already in
    // `body`. Registering it with the anchor lets the inert-siblings stack leave it
    // live while the anchor belongs to the topmost modal — opened from inside a
    // Dialog / Drawer (a Select in a form, a context menu on dialog content) —
    // and inert it under any other owner, so a toast / background overlay stays
    // isolated (#388) and a background modal's overlay is inerted under a
    // nested modal. The registration lands before the inert observer's
    // microtask inspects the portaled host.
    if (anchor !== null) {
      releasePeer = peerRegistry.registerPeer(el, [anchor]);
    }

    if (layer && dismissCfg) {
      const requestClose = dismissCfg.requestClose;
      const options: DismissibleLayerActivateOptions = {
        channels: outsideVetoChannels(dismissCfg),
        ...buildOutsideVetoOptions(
          requestClose
            ? {
                ...dismissCfg,
                requestClose: (reason) => ownClose.close('outside', () => requestClose(reason)),
              }
            : dismissCfg,
        ),
      };

      if (dismissCfg.exemptElements) {
        options.exemptElements = dismissCfg.exemptElements;
      }
      if (dismissCfg.nesting) {
        options.nesting = dismissCfg.nesting;
      }
      if (dismissCfg.cascadeOutsidePress) {
        options.cascadeOutsidePress = dismissCfg.cascadeOutsidePress;
      }
      if (dismissCfg.onNestedLayerRemoved) {
        options.onNestedLayerRemoved = dismissCfg.onNestedLayerRemoved;
      }
      if (anchor !== null) {
        options.anchor = anchor;
      }
      // Escape: forwarded verbatim. The consumer owns the emit + close
      // decision (combobox routes it through its input directive instead and
      // omits this channel; hover-card schedules a timed close).
      if (dismissCfg.emitEscapeKeyDown) {
        options.onEscapeKeyDown = dismissCfg.emitEscapeKeyDown;
      }

      layerOptions = options;
      layer.activate(options);
    }

    const focusCfg = config.initialFocus;
    if (focusCfg) {
      // Veto first — the `(autoFocusOnOpen)` output's `preventDefault`
      // returns true here, mirroring what the per-primitive code did.
      if (focusCfg.veto?.()) {
        return;
      }
      const marked = focusCfg.target?.() ?? null;
      const move = focusCfg.move;
      runInitialFocusMove(() => {
        if (marked !== null && isInitialFocusTarget(marked, el)) {
          marked.focus();
        } else if (move === 'first') {
          (findFirstFocusable(el) ?? el).focus();
        } else if (move === 'container') {
          el.focus();
        } else {
          // Primitive-owned focus algorithm (Menu's first/last item, Select's
          // selected option, etc.). Returns true on success; on miss we fall
          // back to the host so keyboard users land somewhere predictable.
          const moved = move();
          if (!moved) {
            el.focus();
          }
        }
      });
    }
  };

  const tabOutCfg = config.tabOut;
  if (tabOutCfg) {
    const closeOnTab = (): void => ownClose.close('tab', tabOutCfg.close);
    let layerParked = false;
    const onKeyDown = (event: KeyboardEvent): void => {
      const closes = dismissCfg?.dismissible?.() ?? true;
      if (handleTabOut(event, el, tabOutCfg.target, closes ? closeOnTab : null) && layer) {
        layerParked = true;
        layer.deactivate();
      }
    };
    el.addEventListener('keydown', onKeyDown);
    inject(DestroyRef).onDestroy(() => el.removeEventListener('keydown', onKeyDown));

    if (layer) {
      effect(() => {
        if (ownClose.reason() === null && layerParked && layerOptions !== null) {
          layerParked = false;
          layer.activate(layerOptions);
        }
      });
    }
  }

  // 4. Return focus on destroy. The hook is registered AFTER the layer's
  //    destroy hook (created above) and AFTER the positioner's portal hook
  //    (created inside the positioner's `attach`) so it
  //    runs last — same ordering as the pre-shell hand-rolled code.
  const rfCfg = config.returnFocus;
  if (rfCfg) {
    inject(DestroyRef).onDestroy(() => {
      if (ownClose.reason() !== null || rfCfg.skip?.()) {
        return;
      }
      if (rfCfg.veto?.()) {
        return;
      }
      if (!rfCfg.enabled()) {
        return;
      }
      rfCfg.target()?.focus();
    });
  }

  return { hasNestedLayer: () => layer?.hasNestedLayer() ?? false };
}

/**
 * Moves focus to the tab-out target when a Tab press would leave the surface's Tab cycle, then
 * runs `close` when one is given. A forward Tab keeps its default action so the browser advances
 * from the target, with the surface inert until that action has run so the advance never lands
 * back inside it; a backward one is prevented so focus stays on it. Returns whether it closed.
 */
function handleTabOut(
  event: KeyboardEvent,
  host: HTMLElement,
  resolveTarget: () => HTMLElement | null,
  close: (() => void) | null,
): boolean {
  if (
    event.key !== 'Tab' ||
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    fromSurfaceIn(host, event)
  ) {
    return false;
  }
  const target = resolveTarget();
  if (target === null) {
    return false;
  }
  const from = resolveEventTarget(event);
  const backward = event.shiftKey;
  if (
    !leavesTabSequence(findTabbableEdges(host), from instanceof Element ? from : null, backward)
  ) {
    return false;
  }
  target.focus();
  if (resolveActiveElement(target.ownerDocument) !== target) {
    return false;
  }
  if (backward) {
    cancelDefault(event);
  } else {
    skipTabDefaultAction(host);
  }
  if (close === null) {
    return false;
  }
  close();
  return true;
}

/**
 * Keeps a surface out of a forward Tab's default action. Call it after moving focus out of the
 * surface from that Tab's `keydown`, without preventing the event: the browser then advances from
 * the element that took focus, and the surface is inert until that advance has run, so a surface
 * that is still mounted and tabbable is never the element focus advances into. The overlay shell's
 * Tab-out and `ListboxOverlayController.commitTabToTrigger` are its callers.
 */
export function skipTabDefaultAction(host: HTMLElement): void {
  if (host.hasAttribute('inert')) {
    return;
  }
  host.setAttribute('inert', '');
  setTimeout(() => host.removeAttribute('inert'), 0);
}

/**
 * Resolves the real DOM element an overlay is anchored to, for the modal-peer ownership check.
 *
 * Falls back to the `VirtualElement`'s `contextElement` and then to the return-focus target for
 * pointer-positioned overlays. Returns `null` when no backing element exists, leaving the overlay
 * unmarked.
 */
function resolveModalAnchor(config: OverlayShellConfig): Element | null {
  const ref = config.positioner.reference();
  if (ref instanceof Element) {
    return ref;
  }
  const contextElement = ref?.contextElement;
  if (contextElement instanceof Element) {
    return contextElement;
  }
  return config.returnFocus?.target() ?? null;
}
