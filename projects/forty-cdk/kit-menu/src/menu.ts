import { booleanAttribute, Directive, inject, input } from '@angular/core';

import {
  injectReflectedDirection,
  injectTextDirection,
  type WritingDirection,
} from 'forty-cdk/core';
import type { FloatingFallbackAxisSideDirection } from 'forty-cdk/core-anchored';
import { warnIfOpenWithoutContent } from 'forty-cdk/core-overlay';
import { FOR_MENU_DEFAULTS } from 'forty-cdk/defaults';

import { FOR_MENU_CONTEXT } from './menu-context';
import { StandaloneMenu } from './standalone-menu';

/**
 * Root of a menu that any trigger opens, which implements the
 * [WAI-ARIA menu pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/).
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forMenu]',
  exportAs: 'forMenu',
  host: {
    '[attr.data-state]': 'open() ? "open" : "closed"',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.dir]': 'reflectedDir()',
  },
  providers: [{ provide: FOR_MENU_CONTEXT, useExisting: ForMenu }],
})
export class ForMenu extends StandaloneMenu {
  readonly #defaults = inject(FOR_MENU_DEFAULTS);
  protected readonly positioningDefaults = {
    ...this.#defaults,
    side: this.#defaults.side ?? 'bottom',
  };
  /** Whether the arrows wrap around at the ends. */
  readonly loop = input(this.#defaults.loop, { transform: booleanAttribute });
  /** Whether the menu cannot be opened nor its items pressed. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The side to try across the axis when neither side of the trigger has room. */
  readonly fallbackAxisSideDirection = input<FloatingFallbackAxisSideDirection>(
    this.#defaults.fallbackAxisSideDirection,
  );
  /** Reading direction. Default: the one inherited from the nearest `dir`. */
  readonly _dirInput = input<WritingDirection | null>(null, { alias: 'dir' });
  /** The resolved reading direction. */
  readonly dir = injectTextDirection(this._dirInput);
  private readonly reflectedDir = injectReflectedDirection(this._dirInput);

  constructor() {
    super();
    warnIfOpenWithoutContent({
      primitive: 'kit-menu',
      piece: '[forMenuContent]',
      condition: 'menu.open()',
      open: () => this.open(),
      content: () => this.popup.surface()?.element ?? null,
    });
  }

  /** Places the menu at a point of the window instead of beside its trigger. */
  setVirtualAnchor(x: number, y: number): void {
    this.popup.point.set({ getBoundingClientRect: () => new DOMRect(x, y, 0, 0) });
  }
}
