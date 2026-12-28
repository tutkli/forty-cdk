import { effect } from '@angular/core';

/**
 * Names, on a server-rendered element, the attributes whose value the library generated. The value
 * itself carries no trace of who wrote it, so without this list a hydrating piece reads its own
 * server output as an attribute the consumer authored.
 */
const SERVER_GENERATED_ATTRIBUTE = 'data-for-generated';

/**
 * Whether a server render is running. Both reads are needed. An application build replaces the bare
 * identifier with a constant and leaves the global unset; without one, or in the test bundle, where
 * the constant is `false` even for a server render, `@angular/platform-server` sets the global.
 */
function isServerRender(): boolean {
  return (typeof ngServerMode !== 'undefined' && ngServerMode) || globalThis.ngServerMode === true;
}

/** Whether the server render wrote any attribute of `element` on the library's behalf. */
export function hasServerGenerated(element: Element): boolean {
  return element.hasAttribute(SERVER_GENERATED_ATTRIBUTE);
}

/** Whether the server render wrote `name` on `element` on the library's behalf. */
export function isServerGenerated(element: Element, name: string): boolean {
  return element.getAttribute(SERVER_GENERATED_ATTRIBUTE)?.split(' ').includes(name) ?? false;
}

/**
 * The static value the consumer authored for `name`, or `null` when there is none, it is empty, or
 * the value present is the one the library generated in the server render.
 */
export function authoredAttribute(element: Element, name: string): string | null {
  return isServerGenerated(element, name) ? null : element.getAttribute(name) || null;
}

/** Records that the library generated `name` on `element`. A no-op outside a server render. */
export function markServerGenerated(element: Element, name: string): void {
  if (!isServerRender() || isServerGenerated(element, name)) {
    return;
  }
  const generated = element.getAttribute(SERVER_GENERATED_ATTRIBUTE);
  element.setAttribute(SERVER_GENERATED_ATTRIBUTE, generated ? `${generated} ${name}` : name);
}

/**
 * {@link markServerGenerated} for an attribute a host binding writes, once `value` resolves one.
 * Must be invoked in an injection context.
 */
export function markServerGeneratedBinding(
  element: Element,
  name: string,
  value: () => string | null,
): void {
  if (!isServerRender()) {
    return;
  }
  effect(() => {
    if (value() !== null) {
      markServerGenerated(element, name);
    }
  });
}
