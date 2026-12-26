import { CSP_NONCE, DestroyRef, DOCUMENT, inject, Injectable } from '@angular/core';

/** On the elements the library shows in the top layer only because something else is there. */
export const RAISED_ATTRIBUTE = 'data-for-raised';

const RESET =
  '@layer forty-cdk{' +
  `:where([data-for-surface],[${RAISED_ATTRIBUTE}]){margin:0;inset:auto;border:0;padding:0;` +
  'overflow:visible;color:inherit;background:none}' +
  `:where([${RAISED_ATTRIBUTE}]){width:auto;height:auto}}`;

/**
 * Keeps overlays that live in `document.body` in front of the surfaces the browser paints in its top
 * layer, which no `z-index` reaches. While there is no such surface it touches no element.
 *
 * Once one is shown, an overlay that opens after it joins it in the top layer, and so in front. A
 * tooltip or a toast viewport, declared with {@link keepInFront}, is in front of whatever opens.
 * Overlays inside a container of the application are left where they are.
 *
 * Internal core tier — exported from `forty-cdk/core` for the library's own entry points, with
 * no semver guarantee.
 */
@Injectable({ providedIn: 'root' })
export class TopLayer {
  readonly #document = inject(DOCUMENT);
  readonly #nonce = inject(CSP_NONCE, { optional: true });
  readonly #shown = new Set<Element>();
  readonly #raised = new Set<Element>();
  readonly #front = new Set<HTMLElement>();
  readonly #styled = new WeakSet<Node>();

  /** Records a surface that has just been shown in the top layer. Returns how to forget it. */
  enter(surface: HTMLElement): () => void {
    this.#shown.add(surface);
    this.#front.forEach((element) => this.#raise(element));
    return () => this.#shown.delete(surface);
  }

  /**
   * Shows an overlay that has just moved to `document.body` in front of what is in the top layer, if
   * anything is. `above` is the one that has to stay over it, such as the dialog of a backdrop.
   * Returns how to forget it.
   */
  join(overlay: HTMLElement, above: Element | null = null): () => void {
    const forget = (): void => {
      this.#shown.delete(overlay);
      this.#raised.delete(overlay);
    };
    if (this.#front.has(overlay)) {
      if (this.#shown.size > 0 || [...this.#front].some((other) => this.#raised.has(other))) {
        this.#raise(overlay);
      }
    } else if (this.#shown.size > 0 && this.#raise(overlay)) {
      if (above && this.#raised.has(above)) {
        this.#raise(above as HTMLElement);
      }
      this.enter(overlay);
    }
    return forget;
  }

  /** Keeps an overlay in front of every surface, until the caller is destroyed. */
  keepInFront(overlay: HTMLElement): void {
    this.#front.add(overlay);
    inject(DestroyRef).onDestroy(() => this.#front.delete(overlay));
  }

  /**
   * Removes the browser's own look from popovers in the document or shadow root of `element`. The
   * rules go first and in a layer, so any style of the application wins over them.
   */
  unstyle(element: HTMLElement): void {
    const root = element.getRootNode();
    if (this.#styled.has(root)) {
      return;
    }
    this.#styled.add(root);
    const style = this.#document.createElement('style');
    style.textContent = RESET;
    if (this.#nonce) {
      style.nonce = this.#nonce;
    }
    (root instanceof ShadowRoot ? root : this.#document.head).prepend(style);
  }

  #raise(overlay: HTMLElement): boolean {
    const known = this.#raised.has(overlay);
    if (
      typeof overlay.showPopover !== 'function' ||
      overlay.parentElement !== this.#document.body ||
      (!known && overlay.hasAttribute('popover'))
    ) {
      return false;
    }
    if (known) {
      overlay.hidePopover();
    } else {
      this.#raised.add(overlay);
      this.unstyle(overlay);
      overlay.setAttribute(RAISED_ATTRIBUTE, '');
      overlay.setAttribute('popover', 'manual');
    }
    overlay.showPopover();
    return true;
  }
}
