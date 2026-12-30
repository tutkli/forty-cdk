import { Directive, untracked } from '@angular/core';

import {
  FOR_FIELD_ANCHOR_CONTEXT,
  FOR_FIELD_CONTEXT,
  focusAfterPress,
  injectControlName,
  injectFieldLabelExemption,
  pressFocusesDescendant,
  preventPointerFocus,
  resolveActiveElement,
} from 'forty-cdk/core';
import { warnIfMountedWhileClosed } from 'forty-cdk/core-overlay';

import {
  activate,
  beside,
  host,
  isolate,
  linear,
  pointerHighlight,
  ReplayedEvents,
  role,
  rovingFocus,
  surface,
  typeahead,
} from 'forty-cdk/kit';
import { type ForTimePickerInitialFocus, injectTimePicker } from './time-picker-context';

/**
 * The list of times. Render it inside `@if (picker.open())`.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTimePickerContent]',
  exportAs: 'forTimePickerContent',
  hostDirectives: [ReplayedEvents],
  host: {
    tabindex: '-1',
    '[attr.data-modal]': 'modal ? "" : null',
    '[attr.data-orientation]': 'picker.orientation()',
  },
  providers: [
    { provide: FOR_FIELD_CONTEXT, useValue: null },
    { provide: FOR_FIELD_ANCHOR_CONTEXT, useValue: null },
  ],
})
export class ForTimePickerContent {
  private readonly self = host();
  private readonly picker = injectTimePicker('ForTimePickerContent');
  /** Fixed when it mounts: a change of mode applies the next time it opens. */
  private readonly modal = untracked(this.picker.modal);

  constructor() {
    const { modal, picker, self } = this;
    const { highlight, options, popup } = picker;
    const controlName = injectControlName(
      () => popup.trigger()?.element ?? null,
      () => popup.trigger()?.id ?? null,
    );
    role('listbox', {
      label: () => picker.ariaLabel() || controlName.label(),
      labelledby: () => (picker.ariaLabel() ? null : controlName.labelledBy()),
      orientation: picker.orientation,
    });
    surface(popup, {
      place: modal
        ? undefined
        : beside({
            side: picker.side,
            align: picker.align,
            sideOffset: picker.sideOffset,
            alignOffset: picker.alignOffset,
            avoidCollisions: picker.avoidCollisions,
            collisionPadding: picker.collisionPadding,
            sticky: picker.sticky,
            hideWhenDetached: picker.hideWhenDetached,
            clipUntilPositioned: picker.clipUntilPositioned,
            onFirstPosition: () => this.#reveal(),
          }),
      isolate: modal ? isolate() : undefined,
      focus: () => {
        const on = picker.opensOn();
        picker.opensOn.set('selected');
        return picker.vetoesOpenFocus() ? null : this.#initial(on);
      },
      restore: (elsewhere) =>
        (modal || !elsewhere) && !picker.vetoesCloseFocus() && picker.returnFocus(),
      tabOut: modal
        ? undefined
        : (event) => {
            const entry = options.entries()[options.keyedAt(event)];
            if (entry && !entry.disabled) {
              picker.select(entry.value);
            }
            return entry !== undefined;
          },
      inside: injectFieldLabelExemption(() => popup.triggers().map(({ element }) => element)),
    });
    typeahead(() => options, {
      from: (event) => options.keyedAt(event),
      onMatch: (index) => highlight.goTo(index),
    });
    rovingFocus(options, linear({ axis: picker.orientation, loop: picker.loop, pageKeys: true }), {
      dir: picker.dir,
      goTo: highlight.goTo,
    });
    pointerHighlight(options, highlight);
    activate(options, (value) => {
      const pressed = options.hostAt(options.indexOf(value))?.element;
      if (pressed) {
        focusAfterPress(pressed);
      }
      picker.activate(value);
    });
    preventPointerFocus(
      (event) =>
        !pressFocusesDescendant(event, self.element) ||
        options.entries()[options.indexAt(event)]?.disabled === true,
    );
    warnIfMountedWhileClosed({
      primitive: 'kit-time-picker',
      piece: '[forTimePickerContent]',
      condition: 'picker.open()',
      open: picker.open,
    });
  }

  /** Index of the selected time, or `-1`. */
  #chosen(): number {
    return this.picker.options.entries().findIndex(({ value }) => this.picker.isSelected(value));
  }

  #initial(on: ForTimePickerInitialFocus): HTMLElement {
    const { highlight, options, popup, value } = this.picker;
    const isEmpty = value() === null;
    if (!isEmpty) {
      highlight.hold();
    }
    const enabled = options.entries().map(({ disabled }) => !disabled);
    const key = (popup.openedBy() as KeyboardEvent | null)?.key;
    const last = on === 'last' || key === 'End' || (key === 'ArrowUp' && isEmpty);
    const index = last
      ? enabled.lastIndexOf(true)
      : on === 'first' || key === 'Home'
        ? enabled.indexOf(true)
        : options.entry();
    return (options.hostAt(index) ?? this.self).element;
  }

  #reveal(): void {
    untracked(() => {
      const { highlight, options } = this.picker;
      const focused = options.keyedAt(resolveActiveElement(this.self.element.ownerDocument));
      const chosen = this.#chosen();
      const at = focused < 0 ? chosen : focused;
      if (at > 0 || chosen === 0) {
        highlight.reveal(at);
      }
    });
  }
}
