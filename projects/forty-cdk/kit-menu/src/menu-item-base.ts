import { booleanAttribute, computed, Directive, input, output } from '@angular/core';

import {
  accessibleTextContent,
  createVetoableEvent,
  emitVetoableEvent,
  type VetoableEvent,
} from 'forty-cdk/core';

import { host, item } from 'forty-cdk/kit';
import { injectMenu } from './menu-context';
import type { MenuPiece, MenuRoot } from './menu-root';

const CHECKS = new WeakMap<MenuItemBase, () => void>();

/** Makes `item` one that can be checked. `check` runs before the application knows of the press. */
export function checksWith(item: MenuItemBase, check: () => void): void {
  CHECKS.set(item, check);
}

/** What every item of a menu has. */
@Directive({
  host: {
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-highlighted]': 'highlighted() ? "" : null',
  },
})
export abstract class MenuItemBase {
  readonly #self = host();
  readonly #menu: MenuRoot;

  /** Whether it cannot be pressed. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** What typing looks for. Default: its accessible text. */
  readonly textValue = input<string>('');
  /** Whether it or the whole menu is disabled. */
  readonly effectiveDisabled = computed(() => this.disabled() || this.#menu.disabled());
  /** Whether the user is on it. */
  readonly highlighted = computed(() => this.#menu.isHighlighted(this.#self));
  /** It was pressed. `preventDefault()` keeps the menu open. */
  readonly activate = output<VetoableEvent>();

  constructor(name: string) {
    const menu = injectMenu(name);
    const check = (): (() => void) | undefined => CHECKS.get(this);
    this.#menu = menu;
    const piece: MenuPiece = {
      get checkable() {
        return !!check();
      },
      press: (stay) => {
        check()?.();
        if (stay) {
          this.activate.emit(createVetoableEvent());
        } else if (!emitVetoableEvent(this.activate)) {
          menu.popup.hide('select');
        }
      },
    };
    item(menu.options, {
      value: () => piece,
      disabled: () => this.disabled(),
      text: () => this.textValue() || accessibleTextContent(this.#self.element),
    });
  }
}
