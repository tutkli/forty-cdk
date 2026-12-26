import { DOCUMENT, inject } from '@angular/core';

import { composedParentElement, injectFocusTrap, MODAL_EXEMPT_ATTRIBUTE } from 'forty-cdk/core';
import { BodyScrollLock } from 'forty-cdk/core-overlay';

import { host } from '../host/host';

/**
 * Cuts a surface off from the page while it is open.
 *
 * @experimental It can change in any version.
 */
export interface Isolation {
  /** Starts it, and returns what ends it. */
  enter(): () => void;
  /** What stays usable, such as toasts. */
  exempt(): readonly Element[];
}

/**
 * Makes everything outside the element inert, keeps `Tab` inside it and stops the page from
 * scrolling. Pass it to {@link SurfaceOptions.isolate}.
 *
 * @experimental It can change in any version.
 */
export function isolate(): Isolation {
  const { element } = host();
  const document = inject(DOCUMENT);
  const trap = injectFocusTrap();
  const scroll = inject(BodyScrollLock);
  const exempt = (): readonly Element[] => [
    ...document.querySelectorAll(`[${MODAL_EXEMPT_ATTRIBUTE}]`),
  ];
  return {
    exempt,
    enter: () => {
      const outside = new Set<Element>();
      const cut = (): void => {
        const usable = exempt();
        for (const [parent, inside] of path) {
          for (const sibling of parent.children) {
            const stays = sibling === inside || usable.some((part) => sibling.contains(part));
            if (!stays && !sibling.hasAttribute('inert')) {
              sibling.setAttribute('inert', '');
              outside.add(sibling);
            }
          }
        }
      };
      const path: [ParentNode, Element][] = [];
      const added = new MutationObserver(cut);
      for (let node: Element | null = element; node && node !== document.body;) {
        const parent = node.parentNode;
        if (parent) {
          path.push([parent as Node & ParentNode, node]);
          added.observe(parent, { childList: true });
        }
        node = composedParentElement(node);
      }
      cut();
      trap.activate({ preventInitialFocus: true, returnFocus: null });
      scroll.lock();
      return () => {
        added.disconnect();
        trap.deactivate({ returnFocus: false });
        outside.forEach((part) => part.removeAttribute('inert'));
        scroll.unlock();
      };
    },
  };
}
