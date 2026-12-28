import { computed, Directive, InjectionToken, input } from '@angular/core';

import { role } from 'forty-cdk/kit';
import { MenuItemBase } from './menu-item-base';
import { injectMenuRadioGroupContext } from './menu-radio-group-context';

/**
 * The radio item a piece such as `[forMenuItemIndicator]` belongs to.
 *
 * @experimental It can change in any version.
 */
export const FOR_MENU_RADIO_ITEM = new InjectionToken<ForMenuRadioItem>('FOR_MENU_RADIO_ITEM');

/**
 * An item that is the chosen one of its group. `Space` chooses it without closing the menu.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forMenuRadioItem]',
  exportAs: 'forMenuRadioItem',
  host: { '[attr.data-state]': 'checked() ? "checked" : "unchecked"' },
  providers: [{ provide: FOR_MENU_RADIO_ITEM, useExisting: ForMenuRadioItem }],
})
export class ForMenuRadioItem extends MenuItemBase {
  readonly #group = injectMenuRadioGroupContext('ForMenuRadioItem');
  /** The value it gives the group. */
  readonly value = input.required<string>();
  /** Whether it is the chosen one. */
  readonly checked = computed(() => this.#group.isSelected(this.value()));
  /** Whether `Space` checks it without closing the menu. */
  readonly checkable = true;

  constructor() {
    super('ForMenuRadioItem');
    role('menuitemradio', { checked: () => this.checked() });
  }

  protected override check(): void {
    this.#group.select(this.value());
  }
}
