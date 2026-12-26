import { Directive, model, signal } from '@angular/core';

import { hostLabelledBy } from 'forty-cdk/core';
import { FOR_MENU_GROUP_CONTEXT, type ForMenuGroupContext } from './menu-group-context';
import {
  FOR_MENU_RADIO_GROUP_CONTEXT,
  type ForMenuRadioGroupContext,
} from './menu-radio-group-context';

/**
 * Container for a set of `[forMenuRadioItem]` elements. Acts as a
 * `role="group"` plus a coordination point for the shared `value`.
 *
 * Give the group an accessible name with a projected `[forMenuGroupLabel]`
 * (rendered as a section header in most designs) — the group references it
 * via `aria-labelledby`, the same labelling mechanism as `[forMenuGroup]`.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forMenuRadioGroup]',
  exportAs: 'forMenuRadioGroup',
  host: {
    role: 'group',
  },
  providers: [
    { provide: FOR_MENU_RADIO_GROUP_CONTEXT, useExisting: ForMenuRadioGroup },
    { provide: FOR_MENU_GROUP_CONTEXT, useExisting: ForMenuRadioGroup },
  ],
})
export class ForMenuRadioGroup implements ForMenuRadioGroupContext, ForMenuGroupContext {
  /**
   * Two-way bindable. The selected radio item's `value`, or `null` when
   * nothing is selected. `null` is the canonical unset state — distinct from
   * an item whose `value` is the empty string `''`, which is a legal,
   * selectable value. The `model()` change emitter (`(valueChange)`) fires
   * only on internal selection.
   */
  readonly value = model<string | null>(null);

  readonly #labelIds = signal<readonly string[]>([]);

  /**
   * `aria-labelledby` target: a consumer-set static `aria-labelledby` when
   * present, else the space-joined ids of every projected
   * `[forMenuGroupLabel]`, or `null` when none are present.
   */
  readonly labelledBy = hostLabelledBy(() => {
    const ids = this.#labelIds();
    return ids.length === 0 ? null : ids.join(' ');
  });

  /** Whether `value` is the checked one. */
  isSelected(v: string): boolean {
    return this.value() === v;
  }

  /** Checks the item of `value`. */
  select(v: string): void {
    this.value.set(v);
  }

  /** Registers a `[forMenuGroupLabel]` id for `aria-labelledby`. */
  registerLabel(id: string): void {
    this.#labelIds.update((arr) => (arr.includes(id) ? arr : [...arr, id]));
  }

  /** Unregisters a previously registered `[forMenuGroupLabel]` id. */
  unregisterLabel(id: string): void {
    this.#labelIds.update((arr) => arr.filter((x) => x !== id));
  }
}
