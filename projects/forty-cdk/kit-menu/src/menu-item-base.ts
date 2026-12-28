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

/** What every item of a menu has. */
@Directive({
  host: {
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-highlighted]': 'highlighted() ? "" : null',
  },
})
export abstract class MenuItemBase implements MenuPiece {
  protected readonly self = host();
  protected readonly menu: MenuRoot;

  /** Whether it cannot be pressed. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** What typing looks for. Default: its accessible text. */
  readonly textValue = input<string>('');
  /** Whether it or the whole menu is disabled. */
  readonly effectiveDisabled = computed(() => this.disabled() || this.menu.disabled());
  /** Whether the user is on it. */
  readonly highlighted = computed(() => this.menu.isHighlighted(this.self));
  /** It was pressed. `preventDefault()` keeps the menu open. */
  readonly activate = output<VetoableEvent>();

  constructor(piece: string) {
    this.menu = injectMenu(piece);
    item(this.menu.options, {
      value: () => this,
      disabled: () => this.disabled(),
      text: () => this.textValue() || accessibleTextContent(this.self.element),
    });
  }

  press(stay: boolean): void {
    this.check();
    if (stay) {
      this.activate.emit(createVetoableEvent());
    } else if (!emitVetoableEvent(this.activate)) {
      this.menu.popup.hide('select');
    }
  }

  /** What pressing it changes, before the application knows. */
  protected check(): void {}
}
