import { computed, DestroyRef, DOCUMENT, inject, untracked } from '@angular/core';

import {
  composedContains,
  createPressFocus,
  isInitialFocusMove,
  isNonTouchPointer,
  LayerOrder,
  resolveActiveElement,
} from 'forty-cdk/core';
import {
  createHoverIntent,
  createHoverSurfaceState,
  forceCloseWhenDisabled,
  type HoverSurfaceState,
  ScrollDismissDispatcher,
} from 'forty-cdk/core-anchored';

import { host, type Host } from '../host/host';
import { type Reason, writable } from './cause';
import { area, isReturningFocus, type Popup } from './popup';

/**
 * How {@link peek} behaves.
 *
 * @experimental It can change in any version.
 */
export interface PeekOptions {
  /** How long the pointer rests on a trigger before it opens, in milliseconds. */
  readonly openDelay: () => number;
  /** How long it waits when a trigger takes keyboard focus, in milliseconds. Default `0`. */
  readonly focusDelay?: () => number;
  /** How long it stays open once the pointer and focus leave, in milliseconds. */
  readonly closeDelay: () => number;
  /** Whether the user cannot open it. It closes when this becomes true. */
  readonly disabled?: () => boolean;
  /** Whether the pointer can go from the trigger to the surface and stay there. Default `true`. */
  readonly hoverable?: () => boolean;
}

/**
 * A popup that shows while the user is on one of its triggers.
 *
 * @experimental It can change in any version.
 */
export interface Peek {
  /** The popup it opens. */
  readonly popup: Popup;
  /** Makes the element the one that keeps it open while the pointer or focus is in it. */
  surface(): void;
  /** Whether focus is in the surface. */
  hasFocus(): boolean;
  /** Opens it as the pointer does: after its delay, and not while disabled or during a scroll. */
  show(): void;
  /** Closes it after its delay. */
  hide(): void;
  /** Forgets what it was about to do. */
  cancel(): void;
}

interface Work {
  readonly popup: Popup;
  readonly state: HoverSurfaceState;
  /** Makes `trigger` the one it is about. */
  enter(trigger: Host, event: Event): void;
  /** Forgets `trigger`, which is leaving the page or its popup. */
  release(trigger: Host): void;
  open(by: 'pointer' | 'focus', event?: Event): void;
  /** Runs `change`, which can close it because of `reason`. */
  leaving(reason: Reason, change: () => void): void;
  /** Whether the pointer can cross to the surface from the trigger. */
  crosses(): boolean;
}

const WORK = /* @__PURE__ */ new WeakMap<Peek, Work>();

/**
 * Opens a popup while the user is on one of its triggers, with the pointer or with keyboard focus,
 * and closes it once they leave both the trigger and the surface. Call it in an injection context.
 *
 * It stays open while something opened from its surface is open. It closes at once when what contains
 * the trigger scrolls under a still pointer, and does not open during that scroll. Give the surface
 * the `passive` option, so that what happens outside reaches the surfaces below.
 *
 * Besides the reasons of every popup, it closes for `'scroll'`, `'disabled'` and `'programmatic'`,
 * which is for {@link Peek.hide}.
 *
 * @experimental It can change in any version.
 */
export function peek(popup: Popup, options: PeekOptions): Peek {
  const document = inject(DOCUMENT);
  const order = inject(LayerOrder);
  const isDisabled = computed(() => options.disabled?.() ?? false);
  let active: Host | null = null;
  let why: Reason = 'hover';
  let opening: { readonly by: 'pointer' | 'focus'; readonly event?: Event } = { by: 'pointer' };
  let focusWithin = false;

  const trigger = (): HTMLElement | null => (active ?? popup.trigger())?.element ?? null;
  const surface = (): HTMLElement | null => popup.surface()?.element ?? null;
  const open = writable(popup.open, (next) => {
    if (next) {
      popup.show(opening.event, active ?? undefined);
    } else if (untracked(popup.open)) {
      popup.hide(why);
    }
  });
  const intent = createHoverIntent({
    open,
    isDisabled,
    openDelay: () => (opening.by === 'focus' ? (options.focusDelay?.() ?? 0) : options.openDelay()),
    closeDelay: options.closeDelay,
    coordinator: { skipDelay: () => false, startSkipDelay: () => {} },
    document,
  });
  const state = createHoverSurfaceState({
    trigger,
    content: surface,
    side: () => 'bottom',
    nested: () => {
      const element = surface();
      return !!element && order.holds(element);
    },
    close: () => intent.scheduleClose(false),
  });
  const cancel = (): void => {
    state.disarmGrace();
    intent.cancelPending();
  };
  const leaving = (reason: Reason, change: () => void): void => {
    why = reason;
    change();
  };
  const scroll = inject(ScrollDismissDispatcher).register({
    dismiss: () => {
      if (!state.focused()) {
        cancel();
        leaving('scroll', () => open.set(false));
      }
    },
    scope: { anchor: trigger, surface },
    active: () => popup.open() || intent.isPending(),
  });
  forceCloseWhenDisabled({
    open,
    disabled: isDisabled,
    onForceClose: () => leaving('disabled', cancel),
  });
  inject(DestroyRef).onDestroy(() => {
    cancel();
    scroll.unregister();
  });

  const work: Work = {
    popup,
    state,
    leaving,
    enter: (self, event) => {
      active = self;
      if (popup.open()) {
        popup.show(event, self);
      }
    },
    release: (self) => {
      state.releaseTrigger(self.element);
      active = active === self ? null : active;
    },
    open: (by, event) => {
      if (by === 'focus' || popup.open() || !scroll.isSuppressed()) {
        opening = { by, event };
        intent.scheduleOpen();
      }
    },
    crosses: () => (options.hoverable?.() ?? true) && popup.open() && surface() !== null,
  };
  const self: Peek = {
    popup,
    cancel,
    hasFocus: () => focusWithin,
    show: () => work.open('pointer'),
    hide: () => {
      state.disarmGrace();
      leaving('programmatic', () => intent.scheduleClose(false));
    },
    surface: () => {
      const part = host();
      const { element } = part;
      focusWithin = false;
      const hoverable = (): boolean => options.hoverable?.() ?? true;
      const left = (): void => {
        focusWithin = false;
        leaving('focusOutside', () => state.blurContent());
      };
      const settle = (): void => {
        const active = resolveActiveElement(document);
        if (focusWithin && element.isConnected && !composedContains(element, active)) {
          left();
        }
      };
      part.on('pointerenter', () => {
        if (hoverable()) {
          state.enterContent();
          intent.cancelPending();
        }
      });
      part.on('pointerleave', () => {
        if (hoverable()) {
          leaving('hover', () => state.leaveContent());
        }
      });
      part.on('focusin', () => {
        focusWithin = true;
        state.focusContent();
        cancel();
      });
      part.on('focusout', ({ relatedTarget }) => {
        if (relatedTarget instanceof Node) {
          if (!composedContains(element, relatedTarget)) {
            left();
          }
          return;
        }
        queueMicrotask(settle);
      });
      const stop = order.onRelease(element, () => {
        queueMicrotask(settle);
        leaving('hover', state.nestedSurfaceClosed);
      });
      inject(DestroyRef).onDestroy(() => {
        stop();
        state.resetContent();
      });
    },
  };
  WORK.set(self, work);
  return self;
}

/**
 * Makes the element one the user can be on to open a {@link peek}, while `when` says so. It announces
 * nothing: how the element relates to the surface is up to you.
 *
 * A touch does not open it, and neither does the focus that comes from a press, from an overlay that
 * takes focus as it opens or from this popup giving focus back.
 *
 * @experimental It can change in any version.
 */
export function peekTrigger(target: () => Peek, when: () => boolean = () => true): void {
  const self = host();
  const { element } = self;
  const press = createPressFocus();
  let entered: Work | null = null;
  const work = (): Work => WORK.get(untracked(target))!;
  const enter = (event: Event): Work => {
    const next = work();
    if (entered !== next) {
      entered?.release(self);
      entered = next;
    }
    next.enter(self, event);
    return next;
  };

  area(() => target().popup);
  self.on('pointerenter', (event) => {
    if (isNonTouchPointer(event) && when()) {
      const { state, open } = enter(event);
      state.enterTrigger();
      open('pointer', event);
    }
  });
  self.on('pointerleave', (event) => {
    const { state, crosses, leaving } = work();
    const lifted = event.relatedTarget === null && isNonTouchPointer(event);
    state.leaveTrigger();
    leaving('hover', () => {
      if (state.triggerFocused()) {
        return;
      }
      if (!lifted && crosses()) {
        state.armGrace({ x: event.clientX, y: event.clientY });
      } else {
        state.closeIfInactive();
      }
    });
  });
  self.on('pointerdown', () => press.press());
  self.on('pointerup', () => press.release());
  self.on('focus', (event) => {
    if (event.target !== element || press.consume() || isInitialFocusMove() || !when()) {
      return;
    }
    const { popup, state, open } = enter(event);
    state.focusTrigger();
    if (!isReturningFocus(popup)) {
      open('focus', event);
    }
  });
  self.on('blur', ({ target: from, relatedTarget }) => {
    if (from !== element) {
      return;
    }
    press.reset();
    const { popup, state, leaving } = work();
    const surface = popup.surface()?.element;
    if (surface && relatedTarget instanceof Node && composedContains(surface, relatedTarget)) {
      state.focusContent();
    }
    leaving('focusOutside', () => state.blurTrigger());
  });
  inject(DestroyRef).onDestroy(() => entered?.release(self));
}
