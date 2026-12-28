import { booleanAttribute, computed, Directive, input, type InputSignal } from '@angular/core';

import { assertInputBound, type Unset, unsetInput } from 'forty-cdk/core';

import { item, role } from 'forty-cdk/kit';
import { injectTabsContext } from './tabs-context';

/**
 * One tab, on a `<button>` or on any other element inside `[forTabsList]`.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTabsTrigger]',
  exportAs: 'forTabsTrigger',
  host: {
    '[attr.data-state]': 'selected() ? "active" : "inactive"',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-orientation]': 'group.orientation()',
  },
})
export class ForTabsTrigger {
  private readonly group = injectTabsContext('ForTabsTrigger');

  /** Value this tab selects, shared with its `[forTabsContent]`. Mandatory. */
  readonly value: InputSignal<string | Unset> = input(unsetInput<string>());

  /** Disables this tab alone. The arrows still reach it, so it is announced. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Whether this tab is the selected one. */
  readonly selected = computed(() => this.value() === this.group.value());

  /** Whether this tab, or the whole widget, is disabled. */
  readonly effectiveDisabled = computed(() => this.disabled() || this.group.disabled());

  constructor() {
    assertInputBound(this.value, 'kit-tabs', '[forTabsTrigger]', 'value');
    role('tab', {
      selected: () => this.selected(),
      controls: () => this.group.panels.idOf(this.value()),
    });
    item(this.group.triggers, { value: () => this.value(), disabled: () => this.disabled() });
  }
}
