import { Directive, ElementRef, inject, type Signal, signal } from '@angular/core';

import {
  registerHandle,
  hostAriaLabel,
  hostLabelledBy,
  injectControlName,
  injectFieldLabelExemption,
  pressFocusesDescendant,
  preventPointerFocus,
  FOR_FIELD_ANCHOR_CONTEXT,
  FOR_FIELD_CONTEXT,
  dismissMarksTouched,
} from 'forty-cdk/core';
import { injectModalShell, warnIfMountedWhileClosed } from 'forty-cdk/core-overlay';
import {
  floatingPositioner,
  injectOverlayShell,
  itemAlignedPositioner,
} from 'forty-cdk/core-anchored';
import { injectSelectContext, type SelectContext } from './select-context';

/**
 * The listbox surface. Carries `role="listbox"`, is portaled to
 * `document.body`, and is positioned by `@floating-ui/dom` against the
 * trigger.
 *
 * Mount/unmount of the visible content is the consumer's responsibility —
 * wrap with `@if (open())` so `animate.enter` / `animate.leave` fire on the
 * natural mount cycle. While mounted it dismisses on Escape, pointer-down
 * outside or focus outside; the trigger element is exempt from outside-pointer
 * checks so trigger clicks toggle without dismissal racing.
 *
 * Initial focus is sent to the selected option (`'selected'`), the first
 * enabled option (`'first'`), or the last enabled option (`'last'`)
 * according to the trigger's hint, and that option is scrolled into view
 * once the surface has been positioned. On destroy, focus returns to the
 * trigger when `returnFocus` is true. A Tab that leaves the surface from
 * anything that is not an option continues from the trigger.
 *
 * A mouse press on the surface that lands on no focusable element of its own
 * (padding, a group label, a separator) is cancelled, so focus stays on the
 * option that held it and the arrow keys keep working; a press on an option
 * still focuses it, and a press on another focusable descendant takes focus
 * wherever the browser puts it.
 *
 * The lifecycle is picked once on construction from `[forSelect].modal`:
 *
 * - **non-modal (default)** — the listbox is anchored to the trigger and
 *   branches on `[forSelect].position`:
 *   - `'popper'` (default) — full anchored placement (`side`, `align`,
 *     `sideOffset`, `alignOffset`, `flip`, `shift`, `hideWhenDetached`).
 *   - `'item-aligned'` — the listbox overlays the trigger so the selected
 *     option's center aligns with the trigger's center. The anchored-placement
 *     inputs are no-ops in this mode.
 * - **modal** — focus is trapped, the background is inerted and body scroll is
 *   locked; the surface is centered and positioned by the consumer's CSS rather
 *   than anchored to the trigger, so every anchored-positioning input is a
 *   no-op. Escape / outside-pointer dismiss, `dismissible` / `returnFocus` /
 *   `ariaLabel` and the `autoFocusOnOpen` / `autoFocusOnClose` vetoes are
 *   unchanged. Modality is conveyed by the `inert` siblings and reflected as
 *   `data-modal` for styling; `role="listbox"` does not support `aria-modal`,
 *   so it is not emitted.
 *
 * A field boundary: a control inside it never registers with an ancestor
 * `[forField]`, and a `[forField]` inside it still wires its own control.
 */
@Directive({
  selector: '[forSelectContent]',
  exportAs: 'forSelectContent',
  host: {
    role: 'listbox',
    '[attr.tabindex]': 'ctx.totalCount() !== undefined ? "0" : "-1"',
    '[attr.aria-activedescendant]': 'ctx.activeDescendantId()',
    '[id]': 'ctx.overlay.contentId()',
    '[attr.aria-label]': 'resolvedAriaLabel()',
    '[attr.aria-multiselectable]': 'ctx.multiple() ? "true" : null',
    '[attr.aria-orientation]': 'ctx.orientation()',
    '[attr.data-state]': 'ctx.open() ? "open" : "closed"',
    '[attr.data-modal]': 'modal() ? "" : null',
    '[attr.data-orientation]': 'ctx.orientation()',
    '(keydown)': 'onKeyDown($event)',
    '(pointerleave)': 'onPointerLeave()',
  },
  providers: [
    { provide: FOR_FIELD_CONTEXT, useValue: null },
    { provide: FOR_FIELD_ANCHOR_CONTEXT, useValue: null },
  ],
})
export class ForSelectContent {
  readonly #select = injectSelectContext('ForSelectContent');
  private readonly ctx: SelectContext = this.#select;
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly modal: Signal<boolean>;

  readonly #controlName = injectControlName(
    () => this.ctx.overlay.trigger(),
    () => this.ctx.overlay.triggerId(),
  );

  private readonly resolvedAriaLabel = hostAriaLabel(
    () => this.ctx.ariaLabel() || this.#controlName.label(),
  );

  private readonly labelledBy = hostLabelledBy(() =>
    this.resolvedAriaLabel() ? null : this.#controlName.labelledBy(),
  );

  constructor() {
    const ctx = this.#select;
    const host = this.#host.nativeElement;
    registerHandle(
      host,
      (el) => ctx.overlay.registerContent(el),
      (el) => ctx.overlay.unregisterContent(el),
    );
    preventPointerFocus((event) => !pressFocusesDescendant(event, host));

    warnIfMountedWhileClosed({
      primitive: 'select',
      piece: '[forSelectContent]',
      condition: 'select.open()',
      open: ctx.open,
    });

    // Primitive-owned initial-focus algorithm shared by both shells.
    // `'selected'` falls back to the first enabled option when nothing is
    // selected; returns `false` so the shell focuses the container on a miss.
    const focusInitial = (): boolean => {
      if (ctx.totalCount() !== undefined) {
        this.#host.nativeElement.focus();
        ctx.seedVirtualizedInitialFocus();
        return true;
      }
      const target = ctx.overlay.initialFocus();
      if (target === 'selected') {
        return ctx.focusSelectedOption() || ctx.overlay.focusFirstEnabledOption();
      }
      if (target === 'last') {
        return ctx.overlay.focusLastEnabledOption();
      }
      return ctx.overlay.focusFirstEnabledOption();
    };

    // Static branch — `modal` (and `position`) is read once on construction.
    // Switching modes at runtime would require re-creating the directive
    // (mount / unmount cycle), which is the expected pattern for primitives
    // whose surface is structurally different. The surface mounts lazily via
    // `@if (open())`, well after `modal` settles.
    if (ctx.modal()) {
      this.modal = injectModalShell({
        modal: ctx.modal,
        returnFocus: ctx.returnFocus,
        // The trap owns Tab; the shell runs `focusInitial()` (selected →
        // first → last) instead of its own first-focusable move.
        initialFocus: {
          move: focusInitial,
          veto: () => ctx.overlay.emitAutoFocusOnOpen(),
        },
        autoFocusOnClose: () => (event) => {
          if (ctx.overlay.emitAutoFocusOnClose()) {
            event.preventDefault();
          }
        },
        dismiss: {
          dismissible: ctx.dismissible,
          // The shell builds the veto and calls this when not vetoed; mirror
          // the anchored path's touched-on-dismiss behaviour.
          requestClose: (reason) => {
            if (dismissMarksTouched(reason)) {
              ctx.markTouched();
            }
            ctx.overlay.closeOverlay(reason);
          },
          emitEscapeKeyDown: (veto) => ctx.overlay.forwardEscapeKeyDown(veto),
          emitPointerDownOutside: (veto) => ctx.overlay.emitPointerDownOutside(veto),
          emitFocusOutside: (veto) => ctx.overlay.emitFocusOutside(veto),
          emitInteractOutside: (veto) => ctx.overlay.emitInteractOutside(veto),
        },
      }).modal;
      this.#publishModal();
      return;
    }

    const positioner =
      ctx.position() === 'item-aligned'
        ? itemAlignedPositioner({
            reference: ctx.overlay.anchor,
            open: ctx.open,
            selectedOption: ctx.selectedOptionEl,
            collisionPadding: ctx.collisionPadding,
            onFirstPosition: () => ctx.revealInitialFocus(),
          })
        : floatingPositioner({
            reference: ctx.overlay.anchor,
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
            onFirstPosition: () => ctx.revealInitialFocus(),
          });

    this.modal = signal(false).asReadonly();
    this.#publishModal();
    injectOverlayShell({
      positioner,
      dismiss: {
        dismissible: ctx.dismissible,
        // Mirror the modal path's touched-on-dismiss behaviour.
        requestClose: (reason) => {
          if (dismissMarksTouched(reason)) {
            ctx.markTouched();
          }
          ctx.overlay.closeOverlay(reason);
        },
        emitEscapeKeyDown: (event) => ctx.overlay.emitEscapeKeyDown(event),
        emitPointerDownOutside: (veto) => ctx.overlay.emitPointerDownOutside(veto),
        emitFocusOutside: (veto) => ctx.overlay.emitFocusOutside(veto),
        emitInteractOutside: (veto) => ctx.overlay.emitInteractOutside(veto),
        // Every trigger is exempt: each toggles the listbox from its own click.
        exemptElements: injectFieldLabelExemption(() => ctx.overlay.triggerHosts()),
      },
      initialFocus: {
        move: focusInitial,
        veto: () => ctx.overlay.emitAutoFocusOnOpen(),
      },
      returnFocus: {
        enabled: ctx.returnFocus,
        target: () => ctx.overlay.trigger(),
        // `(autoFocusOnClose)` lets the consumer veto the return-focus.
        veto: () => ctx.overlay.emitAutoFocusOnClose(),
        // Skip on `'tab'`: focus already landed where the user tabbed, so
        // re-focusing the trigger would steal it back. 'select' / 'escape' /
        // 'programmatic' still return focus to the trigger.
        skip: () => ctx.overlay.lastCloseReason() === 'tab',
      },
      tabOut: ctx.tabOut,
    });
  }

  #publishModal(): void {
    const ctx = this.#select;
    registerHandle(
      this.modal,
      (modal) => ctx.registerContentModal(modal),
      (modal) => ctx.unregisterContentModal(modal),
    );
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (this.ctx.totalCount() !== undefined) {
      this.ctx.handleVirtualizedKeydown(event);
    }
  }

  private onPointerLeave(): void {
    this.ctx.releasePointerHighlight();
  }
}
