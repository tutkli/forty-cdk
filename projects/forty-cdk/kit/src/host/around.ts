import { composedParentElement, resolveEventTarget } from 'forty-cdk/core';

const startOf = (at: Event | EventTarget | null): Element | null =>
  at && 'composedPath' in at ? (resolveEventTarget(at) as Element | null) : (at as Element | null);

/**
 * The elements around `at` as the user sees them, itself first: an open shadow root continues in its
 * host, and what a slot shows continues in the slot. An event starts at the element it lands on.
 *
 * Internal kit tier — exported from `forty-cdk/kit` for the library's own entry points, with no
 * semver guarantee.
 *
 * @experimental It can change in any version.
 */
export function* around(at: Event | EventTarget | null): Generator<Element> {
  for (let element = startOf(at); element;) {
    yield element;
    element = element.assignedSlot ?? composedParentElement(element);
  }
}

/** Whether `at` is `element` or is {@link around | inside it}. */
export function encloses(
  element: Element | null | undefined,
  at: Event | EventTarget | null,
): boolean {
  return !!element && [...around(at)].includes(element);
}

/**
 * The elements that are `at` itself, each as seen from one of the trees it is in: the element, and
 * the host of every open shadow root around it.
 */
export function* standingFor(at: Event | EventTarget | null): Generator<Element> {
  for (let element = startOf(at); element;) {
    yield element;
    const root = element.getRootNode();
    element = root instanceof ShadowRoot ? root.host : null;
  }
}
