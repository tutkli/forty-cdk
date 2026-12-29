import { Directive, InjectionToken, model } from '@angular/core';

import { role } from 'forty-cdk/kit';
import { checksWith, MenuItemBase } from './menu-item-base';

/**
 * The checkbox item a piece such as `[forMenuItemIndicator]` belongs to.
 *
 * @experimental It can change in any version.
 */
export const FOR_MENU_CHECKBOX_ITEM = new InjectionToken<ForMenuCheckboxItem>(
  'FOR_MENU_CHECKBOX_ITEM',
);

/**
 * An item that turns something on and off. `Space` does it without closing the menu.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forMenuCheckboxItem]',
  exportAs: 'forMenuCheckboxItem',
  host: { '[attr.data-state]': 'checked() ? "checked" : "unchecked"' },
  providers: [{ provide: FOR_MENU_CHECKBOX_ITEM, useExisting: ForMenuCheckboxItem }],
})
export class ForMenuCheckboxItem extends MenuItemBase {
  /** Whether it is on. */
  readonly checked = model<boolean>(false);

  constructor() {
    super('ForMenuCheckboxItem');
    checksWith(this, () => this.checked.update((checked) => !checked));
    role('menuitemcheckbox', { checked: () => this.checked() });
  }
}
