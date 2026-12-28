import { booleanAttribute, computed, Directive, input } from '@angular/core';

import {
  assertRootContext,
  hostButtonType,
  reflectDisabled,
  unresolvedRootError,
} from 'forty-cdk/core';

import { host, ReplayedEvents, trigger } from 'forty-cdk/kit';
import { findMenu, type MenuPlacement, type MenuRoot, placesMenu } from 'forty-cdk/kit-menu';

/**
 * The button that opens the menu.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forDropdownMenuTrigger]',
  exportAs: 'forDropdownMenuTrigger',
  hostDirectives: [ReplayedEvents],
  host: {
    '[attr.type]': 'buttonType()',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
  },
})
export class ForDropdownMenuTrigger {
  private readonly self = host();
  private readonly buttonType = hostButtonType();
  readonly #around = findMenu();
  /** The menu it opens, for a trigger outside it. Default: the one around it. */
  readonly forDropdownMenuTrigger = input<MenuRoot | ''>('');
  readonly #menu = computed(() => {
    const menu = this.forDropdownMenuTrigger() || this.#around;
    if (!menu) {
      throw unresolvedRootError({
        code: 'FORCDK-KIT-DROPDOWN-MENU-001',
        trigger: '[forDropdownMenuTrigger]',
        root: '[forDropdownMenu]',
        token: 'FOR_MENU_CONTEXT',
        exportAs: 'forDropdownMenu',
      });
    }
    assertRootContext({
      entryPoint: 'kit-dropdown-menu',
      token: 'FOR_MENU_CONTEXT',
      root: '[forDropdownMenu]',
      piece: 'ForDropdownMenuTrigger',
      probe: () => menu.popup.show,
    });
    return menu;
  });
  /** Where this trigger wants the menu. What it leaves out is as the menu says. */
  readonly menuPositioning = input<MenuPlacement | null>(null);
  /** Whether it cannot open the menu. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Whether it or the menu is disabled. */
  readonly effectiveDisabled = computed(() => this.disabled() || this.#menu().disabled());

  constructor() {
    const { self } = this;
    let byPointer = false;
    self.on('pointerdown', () => {
      byPointer = true;
    });
    self.on('click', (event) => {
      const menu = this.#menu();
      if (menu.open()) {
        menu.popup.hide('press', event);
      } else if (!this.effectiveDisabled()) {
        menu.enter('first', byPointer, { event, trigger: self });
      }
      byPointer = false;
    });
    self.on('keydown', (event) => {
      byPointer = false;
      if (!['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key) || this.effectiveDisabled()) {
        return false;
      }
      const target = event.key === 'ArrowUp' ? 'last' : 'first';
      this.#menu().enter(target, false, { event, trigger: self });
      return true;
    });
    trigger(() => this.#menu().popup, { has: 'menu' });
    placesMenu(self, () => this.menuPositioning());
    reflectDisabled(this.effectiveDisabled);
  }
}
