import { Directive } from '@angular/core';

import {
  FOR_FIELD_ANCHOR_CONTEXT,
  FOR_FIELD_CONTEXT,
  findFirstFocusable,
  findTabbableEdges,
  isInitialFocusTarget,
  leavesTabSequence,
  resolveEventTarget,
} from 'forty-cdk/core';
import { warnIfDialogUnnamed, warnIfMountedWhileClosed } from 'forty-cdk/core-overlay';

import { arrow, beside, host, ReplayedEvents, role, surface } from 'forty-cdk/kit';
import { injectPopover } from './popover-context';

/**
 * What the popover shows. Render it inside `@if (popover.open())`.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forPopoverContent]',
  exportAs: 'forPopoverContent',
  hostDirectives: [ReplayedEvents],
  host: {
    tabindex: '-1',
    '[attr.data-reduced-motion]': 'popover.reducedMotion() ? "" : null',
  },
  providers: [
    { provide: FOR_FIELD_CONTEXT, useValue: null },
    { provide: FOR_FIELD_ANCHOR_CONTEXT, useValue: null },
  ],
})
export class ForPopoverContent {
  private readonly self = host();
  private readonly popover = injectPopover('ForPopoverContent');

  constructor() {
    const { popover } = this;
    role('dialog', {
      label: () => popover.ariaLabel(),
      labelledby: () => popover.labelledBy(),
      describedby: () => popover.describedBy(),
    });
    surface(popover.popup, {
      place: beside({
        side: popover.side,
        align: popover.align,
        sideOffset: popover.sideOffset,
        alignOffset: popover.alignOffset,
        avoidCollisions: popover.avoidCollisions,
        collisionPadding: popover.collisionPadding,
        sticky: popover.sticky,
        hideWhenDetached: popover.hideWhenDetached,
        clipUntilPositioned: popover.clipUntilPositioned,
        arrow: arrow(popover.arrow.element, popover.arrowPadding),
      }),
      focus: () => (popover.vetoesOpenFocus() ? null : this.#initial()),
      restore: (elsewhere) => !elsewhere && !popover.vetoesCloseFocus() && popover.returnFocus(),
      tabOut: (event) => (this.#entersOn(event) ? null : false),
      cascade: () => popover.lightDismiss() === 'stack',
    });
    warnIfMountedWhileClosed({
      primitive: 'kit-popover',
      piece: '[forPopoverContent]',
      condition: 'popover.open()',
      open: popover.open,
    });
    warnIfDialogUnnamed({
      primitive: 'kit-popover',
      piece: '[forPopoverContent]',
      title: '[forPopoverTitle]',
      ariaLabelOn: '[forPopover]',
    });
  }

  /** Whether the key goes from the content itself to the first control in it. */
  #entersOn(event: KeyboardEvent): boolean {
    const { element } = this.self;
    return (
      resolveEventTarget(event) === element &&
      !leavesTabSequence(findTabbableEdges(element), element, event.shiftKey)
    );
  }

  #initial(): HTMLElement {
    const { element } = this.self;
    const marked = this.popover.focusTarget.element();
    if (marked && isInitialFocusTarget(marked, element)) {
      return marked;
    }
    return (this.popover.initialFocus() === 'first' && findFirstFocusable(element)) || element;
  }
}
