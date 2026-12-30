import { DOCUMENT, inject, InjectionToken } from '@angular/core';

import { resolveActiveElement, resolveEventTarget } from 'forty-cdk/core';

import { around } from '../host/around';

/** An open surface, as told about what happens outside it. */
export interface OutsideSurface {
  /** The element of the surface. */
  readonly element: Element;
  /** The element it was opened from. */
  opener(): Element | null;
  /** Whether `node` is in the surface, or in something that belongs to it. */
  contains(node: Node): boolean;
  /**
   * Tells it that `event` happened in `node`. Returns whether it closed because of it or was kept
   * open, `'covered'` when an overlay over it that is not in this list is the one to hear it, or
   * `null` when that was not outside it.
   */
  hears(event: Event, node: Node): 'closed' | 'kept' | 'covered' | null;
  /** Whether a press that closes a surface over it, not opened from it, goes on to it. */
  cascades(): boolean;
  /** Whether it cuts the page off, so a press that closes it goes no further. */
  readonly isolated: boolean;
}

/** Tells the open surfaces what happens in the page. */
export interface Outside {
  /** Adds a surface over the ones already open. Returns how to take it out. */
  listen(surface: OutsideSurface): () => void;
  /**
   * Tells the surfaces about an event, once: the last one opened, and while each one closes, the one
   * it was opened from, or one that {@link OutsideSurface.cascades}.
   */
  tell(event: Event): void;
  /** Says that the user closed `surface` with a key that also takes focus out of it. */
  left(surface: OutsideSurface): void;
}

/** Something the user did that closed a surface and is still to move focus. */
interface Gesture {
  /** Where the user pressed, or `null` when any focus that follows comes from it. */
  readonly pressed: Node | null;
  /** What it closed last, or `null` when that is an overlay that is not in the list. */
  readonly closed: OutsideSurface | null;
}

/** The open surfaces, each over the ones that opened before it. */
export const OUTSIDE = /* @__PURE__ */ new InjectionToken<Outside>('POPUP_OUTSIDE', {
  providedIn: 'root',
  factory: () => {
    const document = inject(DOCUMENT);
    const surfaces: OutsideSurface[] = [];
    let told: Event | null = null;
    let focused: Node | null = null;
    let gesture: Gesture | null = null;
    let listening: AbortController;

    const placeOf = (event: Event): Node | null => {
      if (event.type === 'blur') {
        const frame = resolveActiveElement(document);
        return frame?.localName === 'iframe' && frame !== focused ? frame : null;
      }
      return resolveEventTarget(event);
    };
    const tell = (event: Event): void => {
      if (event === told) {
        return;
      }
      told = event;
      const node = placeOf(event);
      if (!node) {
        return;
      }
      const pressing = event.type === 'pointerdown';
      const follows = !pressing && gesture && focuses(gesture.pressed, node);
      const known = follows ? gesture : null;
      focused = pressing ? focused : node;
      gesture = null;
      if (known && !known.closed) {
        return;
      }
      let closed = known?.closed ?? null;
      let covered = false;
      for (const surface of [...surfaces].reverse()) {
        const cascades = pressing && !closed?.isolated && surface.cascades();
        if (closed && !cascades && !related(closed, surface)) {
          break;
        }
        const heard = surface.hears(event, node);
        if (heard === 'closed') {
          closed = surface;
        } else if (heard) {
          covered = heard === 'covered';
          break;
        }
      }
      if (pressing && (closed || covered)) {
        gesture = { pressed: node, closed };
      }
    };
    const forget = (): void => {
      gesture = null;
    };
    const start = (): void => {
      listening = new AbortController();
      const { signal } = listening;
      const early = { capture: true, signal };
      document.addEventListener('pointerdown', tell, early);
      document.addEventListener('focusin', tell, early);
      document.addEventListener('keydown', forget, early);
      document.defaultView?.addEventListener('blur', tell, { signal });
    };
    return {
      tell,
      left: (closed) => {
        gesture = { pressed: null, closed };
      },
      listen: (surface) => {
        if (surfaces.push(surface) === 1) {
          start();
        }
        return () => {
          surfaces.splice(surfaces.indexOf(surface), 1);
          if (surfaces.length === 0) {
            listening.abort();
            told = focused = gesture = null;
          }
        };
      },
    };
  },
});

/** Whether one of the two surfaces was opened from the other. */
function related(a: OutsideSurface, b: OutsideSurface): boolean {
  const holds = (outer: OutsideSurface, inner: OutsideSurface): boolean => {
    const opener = inner.opener();
    return outer.contains(inner.element) || (!!opener && outer.contains(opener));
  };
  return holds(a, b) || holds(b, a);
}

/** Whether a press on `pressed` is what gives focus to `node`: it is around it, or labelled by it. */
function focuses(pressed: Node | null, node: Node): boolean {
  return (
    !pressed ||
    [...around(pressed)].some(
      (element) => element === node || (element as Partial<HTMLLabelElement>).control === node,
    )
  );
}
