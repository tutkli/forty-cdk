import { Directive, signal } from '@angular/core';

import { hostLabelledBy } from 'forty-cdk/core';

/**
 * Optional grouping wrapper inside a `[forComboboxContent]`. Renders
 * `role="group"` and references the descendant `[forComboboxGroupLabel]`
 * (if any) via `aria-labelledby`. Options inside a group still register
 * with the root listbox normally, so keyboard navigation traverses across
 * groups in DOM order without special handling.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forComboboxGroup]',
  exportAs: 'forComboboxGroup',
  host: {
    role: 'group',
  },
})
export class ForComboboxGroup {
  readonly #labelId = signal<string | null>(null);

  /** The id of the registered group label (or `null` if none). */
  readonly labelId = this.#labelId.asReadonly();

  private readonly labelledBy = hostLabelledBy(() => this.labelId());

  /** Called by `ForComboboxGroupLabel` on mount. */
  registerLabel(id: string): void {
    this.#labelId.set(id);
  }

  /** Called by `ForComboboxGroupLabel` on destroy. Idempotent. */
  unregisterLabel(id: string): void {
    if (this.#labelId() === id) {
      this.#labelId.set(null);
    }
  }
}
