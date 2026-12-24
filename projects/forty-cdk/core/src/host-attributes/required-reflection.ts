import { effect, ElementRef, inject, type Signal } from '@angular/core';

import { isServerGenerated, markServerGenerated } from './server-generated';

export function reflectRequired(
  required: Signal<boolean>,
  target?: () => HTMLElement | null,
): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const resolve = target ?? (() => host);
  let owner: HTMLElement | null = null;
  let previous: HTMLElement | null = null;
  effect(() => {
    const el = resolve();
    if (owner !== null && owner !== el) {
      owner.removeAttribute('required');
      owner = null;
    }
    const entered = el !== previous;
    previous = el;
    if (!el) {
      return;
    }
    if (entered && isServerGenerated(el, 'required')) {
      owner = el;
    }
    if (required()) {
      if (!el.hasAttribute('required')) {
        el.setAttribute('required', '');
        markServerGenerated(el, 'required');
        owner = el;
      }
    } else if (owner === el) {
      el.removeAttribute('required');
      owner = null;
    }
  });
}
