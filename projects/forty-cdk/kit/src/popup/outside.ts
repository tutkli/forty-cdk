import { DOCUMENT, inject, InjectionToken } from '@angular/core';

/** Tells a surface about an event. Returns whether the surfaces under it have to know too. */
export type OutsideListener = (event: Event) => boolean;

/** Tells the open surfaces what happens in the page. */
export interface Outside {
  /** Adds a surface over the ones already open. Returns how to take it out. */
  listen(listener: OutsideListener): () => void;
  /** Tells every surface about an event, once. */
  tell(event: Event): void;
}

/** The open surfaces, each over the ones that opened before it. */
export const OUTSIDE = /* @__PURE__ */ new InjectionToken<Outside>('POPUP_OUTSIDE', {
  providedIn: 'root',
  factory: () => {
    const document = inject(DOCUMENT);
    const listeners: OutsideListener[] = [];
    let told: Event | null = null;
    const tell = (event: Event): void => {
      if (event !== told) {
        told = event;
        [...listeners].reverse().every((listener) => listener(event));
      }
    };
    const types = ['pointerdown', 'focusin'];
    return {
      tell,
      listen: (listener) => {
        if (listeners.push(listener) === 1) {
          types.forEach((type) => document.addEventListener(type, tell, true));
        }
        return () => {
          listeners.splice(listeners.indexOf(listener), 1);
          if (listeners.length === 0) {
            told = null;
            types.forEach((type) => document.removeEventListener(type, tell, true));
          }
        };
      },
    };
  },
});
