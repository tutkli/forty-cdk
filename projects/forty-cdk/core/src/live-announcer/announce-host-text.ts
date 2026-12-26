import { afterEveryRender, ElementRef, inject } from '@angular/core';

import { LiveAnnouncer } from './live-announcer';

/**
 * Announces the text of the host, politely, each time `shown` turns true and each time the text
 * changes while it is.
 *
 * For a message that enters the accessibility tree already written: a screen reader may stay
 * silent when a `role="status"` appears together with its text. The host declares no live channel
 * of its own, so the message is read once.
 */
export function announceHostText(shown: () => boolean): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const announcer = inject(LiveAnnouncer);
  let announced = '';
  afterEveryRender({
    read: () => {
      const text = shown() ? (host.textContent ?? '').replace(/\s+/g, ' ').trim() : '';
      if (text && text !== announced) {
        announcer.announce(text);
      }
      announced = text;
    },
  });
}
