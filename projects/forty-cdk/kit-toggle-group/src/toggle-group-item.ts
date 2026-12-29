import { booleanAttribute, computed, Directive, input, type InputSignal } from '@angular/core';

import { assertInputBound, isUnset, type Unset, unsetInput } from 'forty-cdk/core';

import { item, member } from 'forty-cdk/kit';
import { injectToggleGroupContext } from './toggle-group-context';

/**
 * One toggle of a `[forToggleGroup]`, on a `<button>`.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: 'button[forToggleGroupItem]',
  exportAs: 'forToggleGroupItem',
  host: {
    '[attr.aria-pressed]': 'pressed()',
    '[attr.data-state]': 'pressed() ? "checked" : "unchecked"',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-orientation]': 'group.orientation()',
  },
})
export class ForToggleGroupItem {
  private readonly group = injectToggleGroupContext('ForToggleGroupItem');

  /** This toggle's value. Mandatory. */
  readonly value: InputSignal<string | Unset> = input(unsetInput<string>());

  /** Disables this toggle alone. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Whether this toggle is pressed. */
  readonly pressed = computed(() => {
    const value = this.value();
    return !isUnset(value) && this.group.value().includes(value);
  });

  /** Whether this toggle, its group or the toolbar around them is disabled. */
  readonly effectiveDisabled = computed(() => this.disabled() || this.group.items.disabled());

  constructor() {
    assertInputBound(this.value, 'kit-toggle-group', '[forToggleGroupItem]', 'value');
    const { items, outer } = this.group;
    const own = { value: () => this.value(), disabled: () => this.disabled() };
    if (outer) {
      member(items, own);
      item(outer, { disabled: () => this.effectiveDisabled() });
    } else {
      item(items, own);
    }
  }
}
