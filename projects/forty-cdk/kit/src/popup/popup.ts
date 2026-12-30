import {
  afterNextRender,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  inject,
  InjectionToken,
  Injector,
  linkedSignal,
  type Signal,
  signal,
  untracked,
  type WritableSignal,
} from '@angular/core';

import {
  cancelDefault,
  findTabbableEdges,
  injectFieldAnchor,
  isHistoryChord,
  isImeComposing,
  LayerOrder,
  leavesTabSequence,
  type OrderedLayer,
  registerHandle,
  resolveActiveElement,
  resolveEventTarget,
  type RootedHandle,
  RootedRegistry,
  runInitialFocusMove,
  TopLayer,
} from 'forty-cdk/core';
import { anchorSlot } from 'forty-cdk/core-anchored';

import { around, encloses } from '../host/around';
import { host, type Host, plainButton } from '../host/host';
import { pressesWithSpace } from '../host/order';
import { skippedByTab } from '../items/items';
import { because, type Reason } from './cause';
import { OUTSIDE, type OutsideSurface } from './outside';
import type { Isolation } from './isolate';

interface Trigger extends RootedHandle<Popup> {
  readonly part: Host;
  readonly controls: boolean;
}

const LEAVING: ReadonlySet<Reason | null> = /* @__PURE__ */ new Set([
  'tab',
  'pointerDownOutside',
  'focusOutside',
]);

/** The surfaces that are open. */
const OPEN = /* @__PURE__ */ new Set<Element>();
/** The popups that are giving focus back to their trigger. */
const RETURNING = /* @__PURE__ */ new WeakSet<Popup>();
/** The `Tab` presses that closed a surface and went on from its trigger. */
const LEFT = /* @__PURE__ */ new WeakSet<Event>();

const TRIGGERS = /* @__PURE__ */ new InjectionToken<RootedRegistry<Popup, Trigger>>(
  'POPUP_TRIGGERS',
  { providedIn: 'root', factory: () => new RootedRegistry() },
);

/**
 * A place in the page. An element is one too.
 *
 * @experimental It can change in any version.
 */
export interface PopupPoint {
  /** Its rectangle in the viewport, now. */
  getBoundingClientRect(): DOMRect;
}

/**
 * The element a surface is placed against, when it is not the trigger.
 *
 * @experimental It can change in any version.
 */
export interface PopupAnchor {
  /** The element registered last, or `null`. */
  readonly element: Signal<HTMLElement | null>;
  /** Makes `element` the anchor. */
  register(element: HTMLElement): void;
  /** Forgets `element`, and the one registered before it is the anchor again. */
  unregister(element: HTMLElement): void;
}

/**
 * An open state, the elements that open it and the surface it shows. `R` is what it closes for.
 *
 * @experimental It can change in any version.
 */
export interface Popup<R extends Reason = Reason> {
  /** Whether it is open. */
  readonly open: Signal<boolean>;
  /** The elements that open and control it, in the order they were created. Areas are not here. */
  readonly triggers: Signal<readonly Host[]>;
  /** The trigger or area that opened it last, else the newest one, else the {@link holder}. */
  readonly trigger: Signal<Host | null>;
  /** The element that works the popup without being a trigger, such as a text field. */
  readonly holder: WritableSignal<Host | null>;
  /** The mounted surface. */
  readonly surface: WritableSignal<Host | null>;
  /** The element the surface is placed against, when it is not the trigger. It holds one. */
  readonly anchor: PopupAnchor;
  /** A place in the page to put the surface at, such as where the pointer was. It comes first. */
  readonly point: WritableSignal<PopupPoint | null>;
  /** What the surface is placed against: the point, the anchor, the field or the trigger. */
  readonly reference: Signal<PopupPoint | null>;
  /** Why it closed last, or `null` when the application closed it. */
  readonly closedBy: Signal<R | null>;
  /** The event that opened it last, or `null` when the application did. */
  readonly openedBy: Signal<Event | null>;
  /** How many times the user opened it, so closing it and opening it at once is not missed. */
  readonly round: Signal<number>;
  /** Opens it. `from` is where focus was inside `trigger`, when it has to go back there. */
  show(event?: Event, trigger?: Host, from?: HTMLElement | null): void;
  /**
   * Closes it. The first reason stays, as when the application moves focus out and it closes twice.
   * With `tab`, the browser takes focus on without stopping in the surface.
   */
  hide(reason: R, event?: Event): void;
  /** Takes focus to where it opened from, if that is still in the page, or to its trigger. */
  focusBack(): void;
}

/**
 * How to name a popup in development warnings.
 *
 * @experimental It can change in any version.
 */
export interface PopupNames {
  /** What the popup belongs to, such as `'swatch-picker'`. */
  readonly primitive: string;
  /** The selector of its root. */
  readonly owner: string;
  /** The selector of the piece that sets its anchor. */
  readonly claimant: string;
}

/**
 * Relates triggers and a surface through `open`. Call it in an injection context.
 *
 * To know every reason it closes for, name them: `popup<PopupReason | 'select'>(…)`.
 *
 * @experimental It can change in any version.
 */
export function popup<R extends Reason = Reason>(
  open: WritableSignal<boolean>,
  names: PopupNames,
): Popup<R> {
  const closedBy = linkedSignal<boolean, R | null>({
    source: open,
    computation: (isOpen, last) => (isOpen ? null : (last?.value ?? null)),
  });
  const openedBy = signal<Event | null>(null);
  const used = signal<Host | null>(null);
  const round = signal(0);
  let origin: HTMLElement | null = null;
  const openers = computed(() => registered().map(({ part }) => part));
  const triggers = computed(() =>
    registered().flatMap(({ part, controls }) => (controls ? part : [])),
  );
  const field = injectFieldAnchor();
  const self: Popup<R> = {
    open,
    triggers,
    trigger: computed(() => {
      const last = used();
      return last && openers().includes(last) ? last : (openers().at(-1) ?? self.holder());
    }),
    holder: signal(null),
    surface: signal(null),
    anchor: anchorSlot(names),
    point: signal(null),
    reference: computed(
      () => self.point() ?? self.anchor.element() ?? field() ?? self.trigger()?.element ?? null,
    ),
    closedBy,
    openedBy,
    round: round.asReadonly(),
    show: (event, trigger, from = null) => {
      const wasOpen = untracked(open);
      because('press', event, () => open.set(true));
      if (untracked(open)) {
        round.update((count) => (wasOpen ? count : count + 1));
        origin = from;
        openedBy.set(event ?? null);
        closedBy.set(null);
        if (trigger) {
          used.set(trigger);
        }
      }
    },
    hide: (reason, event) => {
      const wasOpen = untracked(open);
      because(reason, event, () => open.set(false));
      if (!untracked(open)) {
        closedBy.update((earlier) => (wasOpen ? reason : (earlier ?? reason)));
        openedBy.set(null);
        if (reason === 'tab') {
          skipOnTab(self.surface()?.element);
        }
      }
    },
    focusBack: () => {
      RETURNING.add(self);
      try {
        (origin?.isConnected ? origin : self.trigger()?.element)?.focus();
      } finally {
        RETURNING.delete(self);
      }
    },
  };
  const registered = inject(TRIGGERS).of(self);
  return self;
}

/** Whether the focus that is moving now is the one `target` gives back to its trigger. */
export const isReturningFocus = (target: Popup): boolean => RETURNING.has(target);

/**
 * What {@link opens} announces, and which keys it takes.
 *
 * @experimental It can change in any version.
 */
export interface OpensOptions {
  /** What the surface is, announced on the trigger. */
  readonly has: 'dialog' | 'grid' | 'listbox' | 'menu' | 'tree';
  /** Keys that open it, besides the ones that press the element. */
  readonly keys?: readonly string[];
}

/**
 * What {@link controls} announces.
 *
 * @experimental It can change in any version.
 */
export interface ControlsOptions extends Pick<OpensOptions, 'has'> {
  /** The element it controls, when it is not the surface. */
  readonly shows?: () => Host | null | undefined;
}

/**
 * Makes the element the holder of a popup that it opens in its own way. `Escape` on it closes the
 * popup, whatever the consumer did with the key, and goes no further.
 *
 * @experimental It can change in any version.
 */
export function controls(target: Popup, options: ControlsOptions): void {
  const self = host();
  fills(target.holder, self);
  announces(() => target, options);
  self.on('keydown', (event) => dismisses(target, event));
}

/**
 * Closes the popup when the key is an `Escape` for it, and stops the key there. Call it from an
 * element that works the popup from outside its surface. Returns whether the key was for it, also
 * when the application kept it open.
 *
 * @experimental It can change in any version.
 */
export function dismisses(target: Popup, event: KeyboardEvent): boolean {
  if (!escapes(target, event)) {
    return false;
  }
  event.stopPropagation();
  target.hide('escape', event);
  return true;
}

/** Keeps `self` in `slot` while it is there. */
function fills(slot: WritableSignal<Host | null>, self: Host): void {
  registerHandle(
    self,
    () => slot.set(self),
    () => slot.update((current) => (current === self ? null : current)),
  );
}

function announces(target: () => Popup, { has, shows }: ControlsOptions): void {
  const self = host();
  reflects(self, target);
  self.attr('aria-haspopup', () => has);
  self.state('aria-expanded', () => target().open());
  self.attr('aria-controls', () =>
    target().open() ? (shows?.() ?? target().surface())?.id : null,
  );
}

function reflects(self: Host, target: () => Popup): void {
  void self.id;
  self.state('data-state', () => (target().open() ? 'open' : 'closed'));
}

/**
 * Relates the element to a popup it opens in its own way, as one of its triggers.
 *
 * @experimental It can change in any version.
 */
export function trigger(target: () => Popup, { has }: Pick<OpensOptions, 'has'>): void {
  register(target, true);
  announces(target, { has });
}

/**
 * Relates the element to a popup that opens somewhere in it. It is not a control, so nothing is
 * announced on it, it does not name the surface and a press on it is outside.
 */
export function area(target: () => Popup): void {
  register(target, false);
  reflects(host(), target);
}

function register(target: () => Popup, controls: boolean): void {
  const triggers = inject(TRIGGERS);
  registerHandle<Trigger>(
    { part: host(), root: computed(target), controls },
    (handle) => triggers.add(handle),
    (handle) => triggers.remove(handle),
  );
}

/**
 * Makes the element open and close a popup.
 *
 * @experimental It can change in any version.
 */
export function opens(target: () => Popup, { has, keys = [] }: OpensOptions): void {
  const self = host();
  if ((typeof ngDevMode === 'undefined' || ngDevMode) && keys.includes(' ')) {
    pressesWithSpace(self);
  }
  plainButton(self);
  trigger(target, { has });
  self.on('click', (event) => {
    if (target().open()) {
      target().hide('press', event);
    } else {
      target().show(event, self);
    }
    return true;
  });
  self.on('keydown', (event) => {
    if (!keys.includes(event.key)) {
      return false;
    }
    if (!target().open()) {
      target().show(event, self);
    }
    return true;
  });
}

/**
 * How {@link surface} behaves.
 *
 * @experimental It can change in any version.
 */
export interface SurfaceOptions {
  /** Puts the surface where it goes: `beside()` or `over()`. Without it, its styles decide. */
  readonly place?: (popup: Popup) => void;
  /** Cuts it off from the page while open. */
  readonly isolate?: Isolation;
  /** The focusable element that takes focus when it opens, or `null` to leave focus alone. */
  readonly focus: () => HTMLElement | null;
  /**
   * Whether focus goes back to the trigger when it closes. `elsewhere` says that the user closed it
   * by leaving, with `Tab` or to something outside, where bringing focus back would be a surprise.
   */
  readonly restore: (elsewhere: boolean) => boolean;
  /**
   * Closes it on `Tab`, after calling this, and focus goes on from the trigger. Return `false` for
   * `Shift+Tab` to stop at the trigger, or `null` to leave the key alone. While focus is on a control
   * that is not an item, it is only called when there is no other to go to in the surface.
   */
  readonly tabOut?: (event: KeyboardEvent) => boolean | null;
  /** Elements that are not outside, besides the surface and its triggers. */
  readonly inside?: (target: Node) => readonly Element[];
  /**
   * Whether a press outside that closes a surface opened over it closes it too, when that one was
   * not opened from it. One that was always takes it along. Default `false`.
   */
  readonly cascade?: () => boolean;
  /**
   * Whether a press or focus outside is not for it: it stays open, and the surface below hears it as
   * if this one were not there. For a surface that closes in its own way, as with `peek()`.
   */
  readonly passive?: boolean;
}

/**
 * Makes the element the surface of a popup: a native popover, above everything and still in its
 * place in the document, which closes with `Escape` and when a press or focus lands outside. The
 * elements of the page hear that `Escape` first, and one that prevents it keeps the surface open.
 *
 * @experimental It can change in any version.
 */
export function surface(target: Popup, options: SurfaceOptions): void {
  const self = host();
  const { element } = self;
  const document = inject(DOCUMENT);
  const injector = inject(Injector);
  const topLayer = inject(TopLayer);

  self.state('popover', () => 'manual');
  self.state('data-for-surface', () => '');
  reflects(self, () => target);
  fills(target.surface, self);
  options.place?.(target);

  const nested = (event: Event): boolean => {
    const node = resolveEventTarget(event);
    return !!node && !encloses(element, node) && reaches([element], node);
  };
  const order = inject(LayerOrder);
  const page = document.documentElement;
  const onEscape = (event: KeyboardEvent): void => {
    const again = event.currentTarget === document && event.target !== document;
    if (
      !again &&
      !event.defaultPrevented &&
      escapes(target, event) &&
      !nested(event) &&
      order.above(layer).length === 0
    ) {
      cancelDefault(event);
      target.hide('escape', event);
    }
  };
  const outside = inject(OUTSIDE);
  let closing: Event | null = null;
  const layer: OrderedLayer & OutsideSurface = {
    element,
    get anchor() {
      return target.trigger()?.element ?? null;
    },
    opener: () => target.trigger()?.element ?? null,
    contains: (node) =>
      reaches(
        [
          element,
          ...(options.passive ? [] : target.triggers().map((part) => part.element)),
          ...(options.isolate?.exempt() ?? []),
          ...(options.inside?.(node) ?? []),
        ],
        node,
      ),
    owns: () => !options.passive,
    cascades: () => options.cascade?.() ?? false,
    isolated: options.isolate !== undefined,
    closedBy: (event) => {
      if (options.passive) {
        return false;
      }
      outside.tell(event);
      return closing === event;
    },
    hears: (event, node) => {
      const channel = event.type === 'pointerdown' ? 'pointer' : 'focus';
      const over = order.above(layer);
      if (!target.open() || order.quiet || [layer, ...over].some((each) => each.contains(node))) {
        return null;
      }
      if (over.some((each) => !each.closedBy && each.owns(channel))) {
        return 'covered';
      }
      target.hide(channel === 'focus' ? 'focusOutside' : 'pointerDownOutside', event);
      closing = target.open() ? null : event;
      return closing ? 'closed' : 'kept';
    },
  };
  const hasNextStop = (event: KeyboardEvent): boolean => {
    const from = (
      LEFT.has(event) ? resolveActiveElement(document) : resolveEventTarget(event)
    ) as Element | null;
    return (
      from !== element &&
      !skippedByTab(from) &&
      !leavesTabSequence(findTabbableEdges(element), from, event.shiftKey)
    );
  };
  self.on('keydown', (event) => {
    const { tabOut } = options;
    if (!tabOut || event.key !== 'Tab' || event.ctrlKey || isHistoryChord(event)) {
      return false;
    }
    const passes = hasNextStop(event) ? null : tabOut(event);
    if (passes === null) {
      return false;
    }
    target.hide('tab', event);
    if (target.open()) {
      return false;
    }
    target.focusBack();
    LEFT.add(event);
    const stops = event.shiftKey && !passes;
    if (!stops && !options.passive) {
      outside.left(layer);
    }
    return stops;
  });

  let shown = false;
  let leave: (() => void) | undefined;
  inject(DestroyRef).onDestroy(() => leave?.());
  effect((onCleanup) => {
    const round = target.round();
    if (!target.open()) {
      if (shown) {
        shown = false;
        leave?.();
        element.hidePopover?.();
      }
      return;
    }
    const undo: (() => void)[] = [];
    const opening = afterNextRender(
      () => {
        target.closedBy();
        if (!shown) {
          shown = true;
          intoCell(element, target.trigger()?.element);
          topLayer.unstyle(element);
          element.showPopover?.();
          leave = topLayer.enter(element);
        }
        page.addEventListener('keydown', onEscape);
        document.addEventListener('keydown', onEscape);
        OPEN.add(element);
        undo.push(order.enter(layer), () => OPEN.delete(element));
        if (!options.passive) {
          undo.push(outside.listen(layer));
        }
        const release = options.isolate?.enter();
        if (release) {
          undo.push(release);
        }
        const focus = options.focus();
        if (focus) {
          runInitialFocusMove(() => focus.focus());
        }
      },
      { injector },
    );
    onCleanup(() => {
      opening.destroy();
      page.removeEventListener('keydown', onEscape);
      document.removeEventListener('keydown', onEscape);
      undo.forEach((run) => run());
      untracked(() => {
        const again = target.round() !== round;
        if (shown && !again && options.restore(LEAVING.has(target.closedBy()))) {
          target.focusBack();
        }
      });
    });
  });
}

/**
 * Keeps the `Tab` that closed a surface from going into it: it can still be there, as while it
 * animates out, and a browser takes focus to what scrolls.
 */
function skipOnTab(element: HTMLElement | undefined): void {
  if (element && !element.hasAttribute('inert')) {
    element.setAttribute('inert', '');
    setTimeout(() => element.removeAttribute('inert'));
  }
}

/**
 * Moves a surface written straight in a table row to a cell of that row: the trigger's, else the
 * last one. HTML has no place for it between cells, and WebKit can leave it there with no size.
 */
function intoCell(element: HTMLElement, trigger: HTMLElement | undefined): void {
  const parent = element.parentElement;
  if (parent?.matches('table, thead, tbody, tfoot, tr')) {
    const own = trigger?.closest('td, th');
    const cell = own && parent.contains(own) ? own : [...parent.querySelectorAll('td, th')].at(-1);
    cell?.append(element);
  }
}

/** Whether the key is an `Escape` for `target`: it is open, and no surface is open inside its own. */
function escapes(target: Popup, event: KeyboardEvent): boolean {
  const surface = target.surface()?.element;
  return (
    event.key === 'Escape' &&
    !isImeComposing(event) &&
    target.open() &&
    ![...OPEN].some((inner) => inner !== surface && encloses(surface, inner))
  );
}

/** Whether `node` is in one of `parts`, or in an element that something in them controls. */
function reaches(parts: readonly Element[], node: Node): boolean {
  const path = [...around(node)];
  const isControlled = ({ id }: Element): boolean =>
    !!id && parts.some((part) => part.querySelector(`[aria-controls~="${CSS.escape(id)}"]`));
  return path.some((element) => parts.includes(element)) || path.some(isControlled);
}
