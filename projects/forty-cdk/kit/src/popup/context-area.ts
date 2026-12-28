import { DestroyRef, DOCUMENT, inject } from '@angular/core';

import { composedContains, fromSurfaceIn, resolveActiveElement } from 'forty-cdk/core';

import { encloses } from '../host/around';
import { host } from '../host/host';
import { area, type Popup, type PopupPoint } from './popup';

const LONG_PRESS = { delay: 500, tolerance: 10 };
const PRESSED = new WeakSet<Event>();

/**
 * How the user asked for the popup of a context area.
 *
 * @experimental It can change in any version.
 */
export interface AreaOpening {
  /** What the user did. */
  readonly event: Event;
  /** Whether it was with the pointer and not from the keyboard. */
  readonly byPointer: boolean;
  /** Where the pointer was, or the element that had focus. */
  readonly point: PopupPoint;
  /** What had focus inside the area, when the keyboard asked. */
  readonly from: HTMLElement | null;
}

/**
 * How {@link contextArea} behaves.
 *
 * @experimental It can change in any version.
 */
export interface ContextAreaOptions {
  /** Whether it opens now. When it does not, the browser shows its own menu. */
  readonly when?: () => boolean;
  /** Opens the popup. Default: shows it at the point. */
  readonly open?: (opening: AreaOpening) => void;
}

/**
 * Makes the element an area that opens a popup where the user right-clicks or presses for long, and
 * beside what has focus with `Shift+F10` or the menu key. The innermost area wins, and a piece inside
 * that prevents the event keeps it.
 *
 * @experimental It can change in any version.
 */
export function contextArea(target: () => Popup, options: ContextAreaOptions = {}): void {
  const self = host();
  const document = inject(DOCUMENT);
  const { open = show(target) } = options;
  const inside = (event: Event): boolean =>
    fromSurfaceIn(self.element, event) || encloses(target().surface()?.element, event);
  const when = (): boolean => options.when?.() ?? true;
  let byPointer = false;
  let opened = false;
  let release: (() => void) | undefined;
  let press: {
    readonly event: PointerEvent;
    readonly timer: ReturnType<typeof setTimeout>;
  } | null = null;

  const lift = (): void => {
    clearTimeout(press?.timer);
    press = null;
  };
  const atPointer = (event: MouseEvent): void => {
    const { clientX, clientY } = event;
    const getBoundingClientRect = (): DOMRect => new DOMRect(clientX, clientY, 0, 0);
    open({ event, byPointer: true, point: { getBoundingClientRect }, from: null });
  };
  const atFocus = (event: Event): void => {
    const focused = resolveActiveElement(document) as HTMLElement | null;
    const within = !!focused && focused !== self.element && composedContains(self.element, focused);
    const from = within ? focused : null;
    const rect = (from ?? self.element).getBoundingClientRect();
    open({ event, byPointer: false, point: { getBoundingClientRect: () => rect }, from });
  };
  area(target);
  self.on('pointerdown', (event) => {
    if (inside(event)) {
      return;
    }
    const { button, ctrlKey, pointerType } = event;
    byPointer = button === 2 || (button === 0 && ctrlKey) || ['touch', 'pen'].includes(pointerType);
    opened = false;
    lift();
    if (pointerType === 'touch' && !PRESSED.has(event) && when()) {
      PRESSED.add(event);
      const timer = setTimeout(() => {
        press = null;
        if (when() && !target().open()) {
          opened = true;
          atPointer(event);
        }
      }, LONG_PRESS.delay);
      press = { event, timer };
    }
  });
  self.on('pointermove', ({ clientX, clientY }) => {
    if (press) {
      const { event } = press;
      if (Math.hypot(clientX - event.clientX, clientY - event.clientY) > LONG_PRESS.tolerance) {
        lift();
      }
    }
  });
  self.on('pointerup', lift);
  self.on('pointercancel', () => {
    lift();
    byPointer = false;
  });
  self.on('click', () => {
    byPointer = false;
  });
  self.on('contextmenu', (event) => {
    const wasPointer = byPointer;
    const wasOpened = opened;
    lift();
    byPointer = opened = false;
    if (event.defaultPrevented || inside(event) || !when()) {
      return false;
    }
    event.preventDefault();
    if (wasPointer && !wasOpened) {
      atPointer(event);
    } else if (!wasOpened && !target().open()) {
      atFocus(event);
    }
    return true;
  });
  self.on('keydown', (event) => {
    byPointer = false;
    const asks = event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey);
    if (!asks || event.defaultPrevented || inside(event) || !when()) {
      return false;
    }
    atFocus(event);
    if (target().open()) {
      release?.();
      release = swallowNext(document, () => target().open());
    }
    return true;
  });
  inject(DestroyRef).onDestroy(() => {
    lift();
    release?.();
  });
}

/**
 * Keeps the browser from showing its menu when the key that opened ours is released, which it asks
 * for with a `contextmenu` of its own. Returns how to stop.
 */
function swallowNext(document: Document, isOpen: () => boolean): () => void {
  const waiting = new AbortController();
  const stop = (): void => waiting.abort();
  const early = { capture: true, signal: waiting.signal };
  const swallow = (event: Event): void => {
    stop();
    if (isOpen()) {
      event.preventDefault();
    }
  };
  document.addEventListener('contextmenu', swallow, early);
  document.addEventListener('pointerdown', stop, early);
  return stop;
}

function show(target: () => Popup): (opening: AreaOpening) => void {
  const self = host();
  return ({ event, point, from }) => {
    target().point.set(point);
    target().show(event, self, from);
  };
}
