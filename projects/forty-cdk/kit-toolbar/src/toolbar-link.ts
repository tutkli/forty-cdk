import { booleanAttribute, computed, Directive, input } from '@angular/core';

import { injectDisabledClickGuard } from 'forty-cdk/core';

import { item } from 'forty-cdk/kit';
import { injectToolbarContext } from './toolbar-context';

/**
 * A link inside `[forToolbar]`.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forToolbarLink]',
  exportAs: 'forToolbarLink',
  host: {
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-orientation]': 'toolbar.orientation()',
  },
})
export class ForToolbarLink {
  private readonly toolbar = injectToolbarContext('ForToolbarLink');

  /** Disables this link alone. The arrows skip it, and no click follows its `href`. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Whether this control, or the whole toolbar, is disabled. */
  readonly effectiveDisabled = computed(() => this.disabled() || this.toolbar.disabled());

  constructor() {
    injectDisabledClickGuard({ disabled: this.effectiveDisabled, middleClick: true });
    item(this.toolbar.items, { disabled: () => this.disabled() });
  }
}
