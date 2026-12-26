import { Injectable } from '@angular/core';

import {
  composedClosest,
  composedContains,
  resolveEventTarget,
} from '../composed-tree/composed-tree';

/** An open overlay, as the others see it. */
export interface OrderedLayer {
  /** The element of the overlay. */
  readonly element: Element;
  /** Whether `node` is in the overlay, or in something that belongs to it. */
  contains(node: Node): boolean;
  /**
   * Whether the overlay is the one to hear what happens outside it. An overlay that is not, such as a
   * tooltip, lets it through to the one below.
   */
  owns(channel: 'pointer' | 'focus'): boolean;
  /**
   * Only on a surface of the kit, which has no place in the dismissible-layer stack: tells it about
   * a press, if it did not know yet, and returns whether it closed because of it.
   */
  readonly closedBy?: (event: Event) => boolean;
}

/**
 * The order in which the open overlays of the page were opened, shared by the dismissible-layer stack
 * and the surfaces of the kit. What happens outside goes to the last one opened, and what happens in
 * an overlay is not outside the ones it was opened over.
 *
 * Internal core tier — exported from `forty-cdk/core` for the library's own entry points, with
 * no semver guarantee.
 */
@Injectable({ providedIn: 'root' })
export class LayerOrder {
  readonly #layers: OrderedLayer[] = [];
  #quiet = 0;

  /** Whether what happens now is the doing of the library, and no overlay has to hear of it. */
  get quiet(): boolean {
    return this.#quiet > 0;
  }

  /**
   * Puts an overlay over the others, but under `under` and under the surfaces of the kit written
   * inside it. Returns how to take it out.
   */
  enter(layer: OrderedLayer, under?: OrderedLayer): () => void {
    const at = this.#layers.findIndex(
      (other) =>
        other === under ||
        (!!(layer.closedBy ?? other.closedBy) && layer.element.contains(other.element)),
    );
    this.#layers.splice(at < 0 ? this.#layers.length : at, 0, layer);
    return () => {
      const index = this.#layers.indexOf(layer);
      if (index >= 0) {
        this.#layers.splice(index, 1);
      }
    };
  }

  /** The overlays over `layer`, the last one opened first. */
  above(layer: OrderedLayer): readonly OrderedLayer[] {
    const index = this.#layers.indexOf(layer);
    return index < 0 ? [] : this.#layers.slice(index + 1).reverse();
  }

  /** Whether a surface of the kit is open over `node`, and hears `Escape` before what `node` is in. */
  surfaceOver(node: Node): boolean {
    const under = this.#layers.map((layer) => layer.contains(node)).lastIndexOf(true);
    return !this.quiet && this.#layers.slice(under + 1).some(({ closedBy }) => closedBy);
  }

  /** Runs `change` without any overlay hearing what happens meanwhile. */
  quietly<T>(change: () => T): T {
    this.#quiet++;
    try {
      return change();
    } finally {
      this.#quiet--;
    }
  }
}

/** Matches a surface of the kit, which stays in its place in the document while it is open. */
export const SURFACE_SELECTOR = '[data-for-surface]';

/**
 * Whether `event` comes from a surface of the kit written inside `element`. It bubbles through
 * `element`, but the user is in what the surface shows, over the page, and not in `element`.
 *
 * Internal core tier — exported from `forty-cdk/core` for the library's own entry points, with
 * no semver guarantee.
 */
export function fromSurfaceIn(element: Element, event: Event): boolean {
  const node = resolveEventTarget(event);
  const surface = node instanceof Element ? composedClosest(node, SURFACE_SELECTOR) : null;
  return !!surface && surface !== element && composedContains(element, surface);
}
