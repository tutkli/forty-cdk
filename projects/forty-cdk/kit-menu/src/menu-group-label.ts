import { Directive } from '@angular/core';

import { registerA11yName } from 'forty-cdk/core';
import { injectMenuGroupContext } from './menu-group-context';

/**
 * Accessible name for `[forMenuGroup]` or `[forMenuRadioGroup]`. Generates an
 * id on the host and registers it with the parent group so `aria-labelledby`
 * resolves to this element.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forMenuGroupLabel]',
  host: {
    '[id]': 'id',
  },
})
export class ForMenuGroupLabel {
  /** Id of the label. */
  readonly id = registerA11yName(
    injectMenuGroupContext('ForMenuGroupLabel'),
    'for-menu-group-label',
  );
}
