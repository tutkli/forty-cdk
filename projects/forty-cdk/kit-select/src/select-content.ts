import { computed, Directive, untracked } from '@angular/core';

import {
  FOR_FIELD_ANCHOR_CONTEXT,
  FOR_FIELD_CONTEXT,
  focusAfterPress,
  injectControlName,
  injectFieldLabelExemption,
  isUnset,
  pressFocusesDescendant,
  preventPointerFocus,
  resolveActiveElement,
} from 'forty-cdk/core';
import { warnIfMountedWhileClosed } from 'forty-cdk/core-overlay';

import {
  activate,
  beside,
  gate,
  host,
  isolate,
  linear,
  over,
  pointerFocus,
  pointerHighlight,
  rangeSelection,
  ReplayedEvents,
  role,
  rovingFocus,
  selectionOf,
  surface,
  typeahead,
  virtualFocus,
} from 'forty-cdk/kit';
import { type ForSelectInitialFocus, injectSelect } from './select-context';

/**
 * The options of a Select. Render it inside `@if (select.open())`.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forSelectContent]',
  exportAs: 'forSelectContent',
  hostDirectives: [ReplayedEvents],
  host: {
    '[attr.tabindex]': 'virtual ? 0 : -1',
    '[attr.data-modal]': 'modal ? "" : null',
    '[attr.data-orientation]': 'select.orientation()',
  },
  providers: [
    { provide: FOR_FIELD_CONTEXT, useValue: null },
    { provide: FOR_FIELD_ANCHOR_CONTEXT, useValue: null },
  ],
})
export class ForSelectContent {
  private readonly self = host();
  private readonly select = injectSelect('ForSelectContent');
  /** Fixed when it mounts: a change of mode applies the next time it opens. */
  private readonly modal = untracked(this.select.modal);
  private readonly virtual = untracked(this.select.items) !== undefined;

  constructor() {
    const { modal, select, self, virtual } = this;
    const { highlight, options, popup } = select;
    const controlName = injectControlName(
      () => popup.trigger()?.element ?? null,
      () => popup.trigger()?.id ?? null,
    );
    const moved = (value: unknown): void => {
      if (!select.multiple() && select.selectionFollowsFocus()) {
        select.selectOnly(value);
      }
    };
    role('listbox', {
      label: () => select.ariaLabel() || controlName.label(),
      labelledby: () => (select.ariaLabel() ? null : controlName.labelledBy()),
      multiselectable: select.multiple,
      orientation: select.orientation,
    });
    const onFirstPosition = (): void => this.#reveal();
    const { collisionPadding } = select;
    const place =
      untracked(select.position) === 'item-aligned'
        ? over({
            selectedOption: computed(() => options.hostAt(this.#chosen())?.element ?? null),
            collisionPadding,
            onFirstPosition,
          })
        : beside({
            side: select.side,
            align: select.align,
            sideOffset: select.sideOffset,
            alignOffset: select.alignOffset,
            avoidCollisions: select.avoidCollisions,
            collisionPadding,
            sticky: select.sticky,
            hideWhenDetached: select.hideWhenDetached,
            clipUntilPositioned: select.clipUntilPositioned,
            onFirstPosition,
          });
    surface(popup, {
      place: modal ? undefined : place,
      isolate: modal ? isolate() : undefined,
      focus: () => {
        const on = select.opensOn();
        select.opensOn.set('selected');
        return select.vetoesOpenFocus() ? null : this.#initial(on);
      },
      restore: (elsewhere) =>
        (modal || !elsewhere) && !select.vetoesCloseFocus() && select.returnFocus(),
      tabOut: modal
        ? undefined
        : (event) => {
            const entry = options.entries()[options.keyedAt(event)];
            if (entry && !entry.disabled && !select.multiple()) {
              select.selectOnly(entry.value);
            }
            return entry !== undefined;
          },
      inside: injectFieldLabelExemption(() => popup.triggers().map(({ element }) => element)),
    });
    rangeSelection(options, {
      selection: selectionOf(
        gate(select.value, () => !select.readonly()),
        select.compareWith,
      ),
      when: select.multiple,
      axis: select.orientation,
      dir: select.dir,
      goTo: highlight.goTo,
    });
    typeahead(() => options, {
      from: (event) => options.keyedAt(event),
      onMatch: (index) => {
        highlight.goTo(index);
        moved(options.entries()[index]!.value);
      },
    });
    const move = linear({ axis: select.orientation, loop: select.loop, pageKeys: true });
    const moving = { dir: select.dir, onMove: moved, goTo: highlight.goTo };
    if (virtual) {
      virtualFocus(options, move, moving);
      pointerFocus(options, highlight);
    } else {
      rovingFocus(options, move, moving);
      pointerHighlight(options, highlight);
    }
    activate(options, (value) => {
      const index = options.indexOf(value);
      const pressed = options.hostAt(index)?.element;
      if (virtual) {
        options.focused(index);
      } else if (pressed) {
        focusAfterPress(pressed);
      }
      select.activate(value);
    });
    preventPointerFocus((event) => {
      const entry = options.entries()[options.indexAt(event)];
      return (
        !pressFocusesDescendant(event, self.element) ||
        (entry !== undefined && (virtual || entry.disabled))
      );
    });
    warnIfMountedWhileClosed({
      primitive: 'kit-select',
      piece: '[forSelectContent]',
      condition: 'select.open()',
      open: select.open,
    });
  }

  /** Index of the first selected option, or `-1`. */
  #chosen(): number {
    return this.select.options
      .entries()
      .findIndex(({ value }) => !isUnset(value) && this.select.isSelected(value));
  }

  #initial(on: ForSelectInitialFocus): HTMLElement {
    const { highlight, options, popup, value } = this.select;
    if (value().length > 0) {
      highlight.hold();
    }
    const enabled = options.entries().map(({ disabled }) => !disabled);
    const key = (popup.openedBy() as KeyboardEvent | null)?.key;
    const last = on === 'last' || key === 'End' || (key === 'ArrowUp' && value().length === 0);
    const index = last
      ? enabled.lastIndexOf(true)
      : on === 'first' || key === 'Home'
        ? enabled.indexOf(true)
        : options.entry();
    if (this.virtual) {
      highlight.goTo(index);
    }
    return ((!this.virtual && options.hostAt(index)) || this.self).element;
  }

  #reveal(): void {
    untracked(() => {
      const { highlight, options } = this.select;
      const focused = options.keyedAt(resolveActiveElement(this.self.element.ownerDocument));
      const chosen = this.#chosen();
      const at = focused < 0 ? chosen : focused;
      if (at > 0 || chosen === 0) {
        highlight.reveal(at);
      }
    });
  }
}
