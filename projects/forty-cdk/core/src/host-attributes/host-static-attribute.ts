import { computed, ElementRef, inject, type Signal } from '@angular/core';

import { authoredAttribute, markServerGeneratedBinding } from './server-generated';

export function hostStaticAttribute(
  name: string,
  fallback: () => string | null,
): Signal<string | null> {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const consumer = authoredAttribute(host, name);
  if (consumer === null) {
    markServerGeneratedBinding(host, name, fallback);
  }
  return computed(() => fallback() ?? consumer);
}
