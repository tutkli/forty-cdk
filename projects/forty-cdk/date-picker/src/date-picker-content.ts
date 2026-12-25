import { Directive, ElementRef, inject, type Signal, signal } from '@angular/core';

import {
  registerHandle,
  hostAriaLabel,
  hostLabelledBy,
  injectControlName,
  injectFieldLabelExemption,
  FOR_FIELD_ANCHOR_CONTEXT,
  FOR_FIELD_CONTEXT,
} from 'forty-cdk/core';
import { injectModalShell, warnIfMountedWhileClosed } from 'forty-cdk/core-overlay';
import { floatingPositioner, injectOverlayShell } from 'forty-cdk/core-anchored';
import { injectDatePickerContext } from './date-picker-context';

/**
 * The date-picker surface. Carries `role="dialog"`, is portaled to
 * `document.body`, and wraps the projected `ForCalendar`. Its lifecycle follows
 * `[forDatePicker].modal`:
 *
 * - **non-modal (default)** — the surface is anchored to the trigger via
 *   `@floating-ui/dom`, dismisses on Escape, pointer-down outside or focus
 *   outside, moves focus to the calendar's roving cell on open, and returns
 *   focus to the trigger on close, except after an outside close, where focus
 *   stays where the interaction moved it. Tab past the last control moves on to the
 *   element after the trigger and Shift+Tab before the first lands on the
 *   trigger, closing the surface.
 * - **modal** — focus is trapped, the background is inerted and body scroll is
 *   locked; the dialog is centered and positioned by the consumer's CSS rather
 *   than anchored to the trigger. Same Escape / outside-pointer dismiss and
 *   return-focus.
 *
 * The mode is read once, when the surface is constructed: changing `modal`
 * while the surface is mounted has no effect until it remounts.
 *
 * Mount/unmount of the surface is the consumer's responsibility — wrap with
 * `@if (open())` so `animate.enter` / `animate.leave` fire on the natural
 * mount cycle.
 *
 * A field boundary: a control inside it never registers with an ancestor
 * `[forField]`, and a `[forField]` inside it still wires its own control.
 */
@Directive({
  selector: '[forDatePickerContent]',
  exportAs: 'forDatePickerContent',
  host: {
    role: 'dialog',
    tabindex: '-1',
    '[id]': 'ctx.contentId()',
    '[attr.aria-label]': 'resolvedAriaLabel()',
    '[attr.aria-modal]': 'modal() ? "true" : null',
    '[attr.data-state]': 'ctx.open() ? "open" : "closed"',
  },
  providers: [
    { provide: FOR_FIELD_CONTEXT, useValue: null },
    { provide: FOR_FIELD_ANCHOR_CONTEXT, useValue: null },
  ],
})
export class ForDatePickerContent {
  private readonly ctx = injectDatePickerContext('ForDatePickerContent');
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly modal: Signal<boolean>;

  readonly #controlName = injectControlName(
    () => this.ctx.trigger(),
    () => this.ctx.triggerId(),
  );

  private readonly resolvedAriaLabel = hostAriaLabel(
    () => this.ctx.ariaLabel() || this.#controlName.label(),
  );

  private readonly labelledBy = hostLabelledBy(() =>
    this.resolvedAriaLabel() ? null : this.#controlName.labelledBy(),
  );

  constructor() {
    const ctx = this.ctx;
    registerHandle(
      this.#host.nativeElement,
      (el) => ctx.registerContent(el),
      (el) => ctx.unregisterContent(el),
    );

    warnIfMountedWhileClosed({
      primitive: 'date-picker',
      piece: '[forDatePickerContent]',
      condition: 'picker.open()',
      open: ctx.open,
    });

    if (ctx.modal()) {
      this.modal = injectModalShell({
        modal: ctx.modal,
        returnFocus: ctx.returnFocus,
        // Land on the calendar's active cell, falling back to the dialog
        // container — both modes focus the same cell.
        initialFocus: {
          move: () => ctx.focusCalendarCell(),
          veto: () => ctx.emitAutoFocusOnOpen(),
        },
        autoFocusOnOpen: () => (event) => {
          if (ctx.emitAutoFocusOnOpen()) {
            event.preventDefault();
          }
        },
        autoFocusOnClose: () => (event) => {
          if (ctx.emitAutoFocusOnClose()) {
            event.preventDefault();
          }
        },
        dismiss: {
          dismissible: ctx.dismissible,
          requestClose: (reason) => ctx.requestClose(reason),
          emitEscapeKeyDown: (veto) => ctx.forwardEscapeKeyDown(veto),
          emitPointerDownOutside: (veto) => ctx.emitPointerDownOutside(veto),
          emitFocusOutside: (veto) => ctx.emitFocusOutside(veto),
          emitInteractOutside: (veto) => ctx.emitInteractOutside(veto),
        },
      }).modal;
      return;
    }

    this.modal = signal(false).asReadonly();
    injectOverlayShell({
      positioner: floatingPositioner({
        reference: ctx.reference,
        open: ctx.open,
        side: ctx.side,
        align: ctx.align,
        sideOffset: ctx.sideOffset,
        alignOffset: ctx.alignOffset,
        avoidCollisions: ctx.avoidCollisions,
        collisionPadding: ctx.collisionPadding,
        sticky: ctx.sticky,
        hideWhenDetached: ctx.hideWhenDetached,
        clipUntilPositioned: ctx.clipUntilPositioned,
      }),
      dismiss: {
        dismissible: ctx.dismissible,
        requestClose: (reason) => ctx.requestClose(reason),
        emitEscapeKeyDown: (event) => ctx.emitEscapeKeyDown(event),
        emitPointerDownOutside: (veto) => ctx.emitPointerDownOutside(veto),
        emitFocusOutside: (veto) => ctx.emitFocusOutside(veto),
        emitInteractOutside: (veto) => ctx.emitInteractOutside(veto),
        // Every trigger is exempt: each toggles the surface from its own click.
        exemptElements: injectFieldLabelExemption(() => ctx.triggerHosts()),
      },
      // Move focus to the calendar's roving cell on open; the shell falls back
      // to the content host when no cell is found.
      initialFocus: {
        move: () => ctx.focusCalendarCell(),
        veto: () => ctx.emitAutoFocusOnOpen(),
      },
      returnFocus: {
        enabled: ctx.returnFocus,
        target: () => ctx.trigger(),
        veto: () => ctx.emitAutoFocusOnClose(),
      },
      tabOut: {
        target: () => ctx.trigger(),
        close: () => ctx.requestClose('focusOutside'),
      },
    });
  }
}
