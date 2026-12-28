import { booleanAttribute, computed, Directive, inject, input, model } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';

import {
  FormUiControlBase,
  injectHiddenInput,
  injectNativeFormResetToInitial,
  injectReflectedDirection,
  injectTextDirection,
  leavesControl,
  type WritingDirection,
} from 'forty-cdk/core';
import { FOR_RADIO_GROUP_DEFAULTS } from 'forty-cdk/defaults';

import {
  activate,
  host,
  items,
  late,
  linear,
  ReplayedEvents,
  role,
  rovingFocus,
} from 'forty-cdk/kit';
import { FOR_RADIO_GROUP_CONTEXT, type ForRadioGroupContext } from './radio-group-context';

/**
 * Root of the Radio Group primitive, which implements the
 * [WAI-ARIA Radio Group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) and
 * `FormValueControl<string | null>`, so it works with `[formField]`.
 *
 * The four arrows move focus and select, in either orientation. While `readonly`, they move focus
 * only. `null` means nothing is selected; an empty string is a genuine value.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forRadioGroup]',
  exportAs: 'forRadioGroup',
  hostDirectives: [ReplayedEvents],
  host: {
    '[attr.data-orientation]': 'orientation()',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-readonly]': 'readonly() ? "" : null',
    '[attr.dir]': 'reflectedDir()',
  },
  providers: [{ provide: FOR_RADIO_GROUP_CONTEXT, useExisting: ForRadioGroup }],
})
export class ForRadioGroup
  extends FormUiControlBase
  implements FormValueControl<string | null>, ForRadioGroupContext
{
  private readonly self = host();

  /** The selected radio's value, or `null` when none is selected. */
  readonly value = model<string | null>(null);

  /** Accessible name, for a group with no visible label. A static `aria-label` wins over it. */
  readonly ariaLabel = input<string | null>(null);

  /** Layout axis, reflected to assistive technology. It does not restrict the arrows. */
  readonly orientation = input<'horizontal' | 'vertical'>('vertical');

  /** Reading direction. Default: the one inherited from the nearest `dir`. */
  readonly _dirInput = input<WritingDirection | null>(null, { alias: 'dir' });
  /** The resolved reading direction. */
  readonly dir = injectTextDirection(this._dirInput);
  private readonly reflectedDir = injectReflectedDirection(this._dirInput);

  /** Whether the arrows wrap around at the ends. */
  readonly loop = input(inject(FOR_RADIO_GROUP_DEFAULTS).loop, { transform: booleanAttribute });

  /** The group's radios, in DOM order. */
  readonly radios = items<string>({
    start: () => this.value(),
    whenGone: 'start',
    disabled: () => this.effectiveDisabled(),
  });

  constructor() {
    super();
    const select = (value: string): void => this.select(value);
    role('radiogroup', {
      label: () => this.ariaLabel(),
      orientation: () => this.orientation(),
      disabled: () => this.effectiveDisabled(),
      readonly: () => this.readonly(),
      required: () => this.required(),
      invalid: () => this.invalid(),
      busy: () => this.pending(),
    });
    rovingFocus(this.radios, linear({ loop: () => this.loop() }), {
      dir: () => this.dir(),
      onMove: select,
    });
    activate(this.radios, select);

    this.self.on('focusout', (event) => {
      if (leavesControl(event, [this.self.element])) {
        this.markTouched();
      }
    });
    injectHiddenInput({
      name: computed(() => this.name()),
      values: computed(() => [this.value()].filter((value) => value !== null)),
      disabled: this.effectiveDisabled,
      required: computed(() => this.required()),
      focus: () => this.focus(),
    });
    injectNativeFormResetToInitial(late(() => this.value));
  }

  /**
   * Selects a radio, unless the group is disabled or read-only. Presses and arrows go through it, so a
   * subclass can override it to decide.
   */
  select(value: string): void {
    if (!this.effectiveDisabled() && !this.readonly()) {
      this.value.set(value);
    }
  }

  /** Focuses the selected radio, else the first enabled one. Does nothing while disabled. */
  override focus(options?: FocusOptions): void {
    if (!this.effectiveDisabled()) {
      this.radios.entryHost()?.element.focus(options);
    }
  }
}
