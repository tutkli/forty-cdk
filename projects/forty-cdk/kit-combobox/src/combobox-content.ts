import { computed, DestroyRef, Directive, inject, untracked } from '@angular/core';

import {
  FOR_FIELD_ANCHOR_CONTEXT,
  FOR_FIELD_CONTEXT,
  injectControlName,
  injectFieldLabelExemption,
} from 'forty-cdk/core';
import { warnIfMountedWhileClosed } from 'forty-cdk/core-overlay';

import { around, beside, host, ReplayedEvents, surface } from 'forty-cdk/kit';
import { injectCombobox } from './combobox-context';
import { pressesOptions } from './combobox-presses';

/**
 * The surface with the options. Render it inside `@if (combobox.open())`.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forComboboxContent]',
  exportAs: 'forComboboxContent',
  hostDirectives: [ReplayedEvents],
  host: { '[attr.tabindex]': 'combobox.list() ? null : "-1"' },
  providers: [
    { provide: FOR_FIELD_CONTEXT, useValue: null },
    { provide: FOR_FIELD_ANCHOR_CONTEXT, useValue: null },
  ],
})
export class ForComboboxContent {
  private readonly self = host();
  private readonly combobox = injectCombobox('ForComboboxContent');

  constructor() {
    const { combobox, self } = this;
    const { button, highlight, input, list, options, popup } = combobox;
    const isDialog = computed(() => list() !== null && button() !== null);
    self.attr('role', () => (isDialog() ? 'dialog' : list() ? null : 'listbox'));
    const buttonName = injectControlName(
      () => button()?.element ?? null,
      () => button()?.id ?? null,
    );
    const inputName = injectControlName(input, () => popup.holder()?.id ?? null);
    self.attr('aria-label', () => {
      if (isDialog()) {
        return buttonName.label();
      }
      return list() ? null : combobox.ariaLabel() || inputName.label();
    });
    self.attr('aria-labelledby', () => {
      if (isDialog()) {
        return buttonName.labelledBy();
      }
      return list() || combobox.ariaLabel() ? null : inputName.labelledBy();
    });
    self.state('aria-multiselectable', () => (!list() && combobox.multiple()) || null);

    let focusWithin = false;
    self.on('focusin', () => {
      focusWithin = true;
    });
    self.on('focusout', ({ relatedTarget }) => {
      focusWithin = relatedTarget === null || [...around(relatedTarget)].includes(self.element);
    });
    surface(popup, {
      place: beside({
        side: combobox.side,
        align: combobox.align,
        sideOffset: combobox.sideOffset,
        alignOffset: combobox.alignOffset,
        avoidCollisions: combobox.avoidCollisions,
        collisionPadding: combobox.collisionPadding,
        sticky: combobox.sticky,
        hideWhenDetached: combobox.hideWhenDetached,
        clipUntilPositioned: combobox.clipUntilPositioned,
        onFirstPosition: () => highlight.reveal(untracked(options.at)),
      }),
      focus: () => (button() && !combobox.vetoesOpenFocus() ? (input() ?? self.element) : null),
      restore: (elsewhere) =>
        button()
          ? !elsewhere && !combobox.vetoesCloseFocus() && combobox.returnFocus()
          : focusWithin && (combobox.returnFocus() || popup.closedBy() === 'escape'),
      tabOut: ({ defaultPrevented }) => (button() && !defaultPrevented ? false : null),
      inside: injectFieldLabelExemption(() => combobox.inside()),
    });
    pressesOptions(combobox);
    inject(DestroyRef).onDestroy(() => combobox.unmounted());
    warnIfMountedWhileClosed({
      primitive: 'kit-combobox',
      piece: '[forComboboxContent]',
      condition: 'combobox.open()',
      open: combobox.open,
    });
  }
}
