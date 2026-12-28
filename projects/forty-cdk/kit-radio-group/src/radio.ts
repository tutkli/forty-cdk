import {
  booleanAttribute,
  computed,
  Directive,
  InjectionToken,
  input,
  type InputSignal,
  signal,
} from '@angular/core';

import { assertInputBound, type Unset, unsetInput } from 'forty-cdk/core';

import { host, item, role } from 'forty-cdk/kit';
import { injectRadioGroupContext } from './radio-group-context';

/**
 * DI token `[forRadioIndicator]` resolves its radio through. A subclass re-provides it.
 *
 * @experimental It can change in any version.
 */
export const FOR_RADIO = new InjectionToken<ForRadio>('FOR_RADIO');

/**
 * One radio of a `[forRadioGroup]`, on a `<button>` or on any other element.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forRadio]',
  exportAs: 'forRadio',
  providers: [{ provide: FOR_RADIO, useExisting: ForRadio }],
  host: {
    '[attr.data-state]': 'checked() ? "checked" : "unchecked"',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-readonly]': 'group.readonly() ? "" : null',
    '[attr.data-orientation]': 'group.orientation()',
  },
})
export class ForRadio {
  /** The group this radio belongs to. */
  readonly group = injectRadioGroupContext('ForRadio');

  /** This radio's value. Mandatory; an empty string is valid. */
  readonly value: InputSignal<string | Unset> = input(unsetInput<string>());

  /** Disables this radio alone. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The radio's id, for a `<label for>`: the one written in the template, else a generated one. */
  readonly id = signal(host().id).asReadonly();

  /** Whether this radio is the selected one. */
  readonly checked = computed(() => this.value() === this.group.value());

  /** Whether this radio, or its group, is disabled. */
  readonly effectiveDisabled = computed(() => this.disabled() || this.group.effectiveDisabled());

  constructor() {
    assertInputBound(this.value, 'kit-radio-group', '[forRadio]', 'value');
    role('radio', { checked: () => this.checked() });
    item(this.group.radios, { value: () => this.value(), disabled: () => this.disabled() });
  }
}
