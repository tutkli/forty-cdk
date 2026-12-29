import { booleanAttribute, computed, Directive, input } from '@angular/core';

import { injectDisabledClickGuard } from 'forty-cdk/core';

import { item } from 'forty-cdk/kit';
import { injectToolbarContext } from './toolbar-context';

/**
 * A push button inside `[forToolbar]`. On a `<button>` it never submits a form.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forToolbarButton]',
  exportAs: 'forToolbarButton',
  host: {
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-orientation]': 'toolbar.orientation()',
  },
})
export class ForToolbarButton {
  private readonly toolbar = injectToolbarContext('ForToolbarButton');

  /** Disables this button alone. The arrows skip it. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Whether this control, or the whole toolbar, is disabled. */
  readonly effectiveDisabled = computed(() => this.disabled() || this.toolbar.disabled());

  constructor() {
    injectDisabledClickGuard({ disabled: this.effectiveDisabled });
    item(this.toolbar.items, { disabled: () => this.disabled() });
  }
}
