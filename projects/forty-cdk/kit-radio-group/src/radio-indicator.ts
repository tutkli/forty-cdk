import { Directive, inject } from '@angular/core';

import { orphanContextError } from 'forty-cdk/core';

import { FOR_RADIO, type ForRadio } from './radio';

/**
 * Optional indicator slot inside a `ForRadio`. Apply on the element the
 * consumer wants to show only while this radio is selected (typically a
 * filled dot inside the radio circle). The directive mirrors `data-state`
 * from the parent radio; hide the unchecked state via
 * `[data-state="unchecked"] { display: none }` or `@if`.
 *
 * Purely a styling convenience.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forRadioIndicator]',
  exportAs: 'forRadioIndicator',
  host: {
    '[attr.data-state]': 'parent.checked() ? "checked" : "unchecked"',
    '[attr.data-orientation]': 'parent.group.orientation()',
  },
})
export class ForRadioIndicator {
  private readonly parent: ForRadio;

  constructor() {
    const parent = inject(FOR_RADIO, { optional: true });
    if (!parent) {
      throw orphanContextError({
        code: 'FORCDK-KIT-RADIO-GROUP-002',
        piece: 'ForRadioIndicator',
        root: '[forRadio]',
        token: 'FOR_RADIO',
      });
    }
    this.parent = parent;
  }
}
