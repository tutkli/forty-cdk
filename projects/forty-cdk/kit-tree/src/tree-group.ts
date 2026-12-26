import { Directive } from '@angular/core';

import { role } from 'forty-cdk/kit';
import { injectTreeItem } from './tree-context';

/**
 * The nodes that hang from another one. Render it inside `@if (item.expanded())`.
 *
 * @experimental It can change in any version.
 */
@Directive({ selector: '[forTreeGroup]', exportAs: 'forTreeGroup' })
export class ForTreeGroup {
  constructor() {
    injectTreeItem('ForTreeGroup');
    role('group', {});
  }
}
