import { effect } from '@angular/core';

/**
 * Names, on a server-rendered element, the attributes whose value the library generated. The value
 * itself carries no trace of who wrote it, so without this list a hydrating piece reads its own
 * server output as an attribute the consumer authored.
 */
const SERVER_GENERATED_ATTRIBUTE = 'data-for-generated';

/**
 * Whether a server render is running. Read off `globalThis`, where `@angular/platform-server` sets
 * it: the bare identifier is a build-time constant that a browser-targeted build, the test bundle
 * included, replaces with `false` even when it renders for the server.
 */
function isServerRender(): boolean {
  return globalThis.ngServerMode === true;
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
