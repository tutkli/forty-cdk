import { Directive } from '@angular/core';

import { role } from 'forty-cdk/kit';
import { MenuItemBase } from './menu-item-base';

/**
 * An item that runs an action.
 *
 * @experimental It can change in any version.
 */
@Directive({ selector: '[forMenuItem]', exportAs: 'forMenuItem' })
export class ForMenuItem extends MenuItemBase {
  constructor() {
    super('ForMenuItem');
    role('menuitem', {});
  }
}
