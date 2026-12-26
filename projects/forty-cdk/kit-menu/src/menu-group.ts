import { Directive, signal } from '@angular/core';

import { hostLabelledBy } from 'forty-cdk/core';
import { FOR_MENU_GROUP_CONTEXT, type ForMenuGroupContext } from './menu-group-context';

/**
 * Logical grouping of menu items, exposed to assistive tech as
 * `role="group"`. Use with `[forMenuGroupLabel]` for an accessible name
 * (rendered as a section header in most designs).
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forMenuGroup]',
  exportAs: 'forMenuGroup',
  host: {
    role: 'group',
  },
  providers: [{ provide: FOR_MENU_GROUP_CONTEXT, useExisting: ForMenuGroup }],
})
export class ForMenuGroup implements ForMenuGroupContext {
  readonly #labelIds = signal<readonly string[]>([]);
  /** Id of the label that names the group, or `null`. */
  readonly labelledBy = hostLabelledBy(() => {
    const ids = this.#labelIds();
    return ids.length === 0 ? null : ids.join(' ');
  });

  /** Names the group with the label of this id. */
  registerLabel(id: string): void {
    this.#labelIds.update((arr) => (arr.includes(id) ? arr : [...arr, id]));
  }

  /** Forgets the label of this id. */
  unregisterLabel(id: string): void {
    this.#labelIds.update((arr) => arr.filter((x) => x !== id));
  }
}
