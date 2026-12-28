import { booleanAttribute, Directive, inject, input } from '@angular/core';

import {
  injectReflectedDirection,
  injectTextDirection,
  type WritingDirection,
} from 'forty-cdk/core';
import type { FloatingFallbackAxisSideDirection } from 'forty-cdk/core-anchored';
import { warnIfOpenWithoutContent } from 'forty-cdk/core-overlay';
import { FOR_DROPDOWN_MENU_DEFAULTS } from 'forty-cdk/defaults';

import { FOR_MENU_CONTEXT, StandaloneMenu } from 'forty-cdk/kit-menu';

/**
 * Root of a menu opened from a button, which implements the
 * [WAI-ARIA menu pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/).
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forDropdownMenu]',
  exportAs: 'forDropdownMenu',
  host: {
    '[attr.data-state]': 'open() ? "open" : "closed"',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.dir]': 'reflectedDir()',
  },
  providers: [{ provide: FOR_MENU_CONTEXT, useExisting: ForDropdownMenu }],
})
export class ForDropdownMenu extends StandaloneMenu {
  readonly #defaults = inject(FOR_DROPDOWN_MENU_DEFAULTS);
  protected readonly positioningDefaults = this.#defaults;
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
      primitive: 'kit-dropdown-menu',
      piece: '[forMenuContent]',
      condition: 'menu.open()',
      open: () => this.open(),
      content: () => this.popup.surface()?.element ?? null,
    });
  }
}
