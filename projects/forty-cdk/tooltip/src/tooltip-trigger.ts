import { Directive, ElementRef, inject, input } from '@angular/core';
import {
  createPressFocus,
  hostDescribedBy,
  hostId,
  isInitialFocusMove,
  isNonTouchPointer,
  registerHandle,
} from 'forty-cdk/core';

import {
  type ForTooltipContext,
  type TooltipContext,
  injectTooltipTriggerContext,
  TOOLTIP_TRIGGERS,
} from './tooltip-context';

/**
 * Element that activates the tooltip on pointer hover or keyboard focus. Apply
 * on a focusable element — preferably a `<button>` so keyboard users can reach
 * it. Receives `aria-describedby` only while the tooltip is open on it, per APG —
 * composed after a consumer-set **static** `aria-describedby`, which is
 * preserved rather than replaced, and beside the description and error ids of
 * a surrounding `[forField]` when the trigger is also its control. The hover
 * path is gated by the shared `isNonTouchPointer` predicate, so a pen hovers
 * the tooltip while a touch tap does not.
 *
 * Activating the trigger dismisses the tooltip immediately, on `pointerdown`
 * and on `click` — the event a keyboard Enter / Space activation of a
 * `<button>` fires. The user is acting on the control rather than asking for
 * its description, so the bubble must not cover the result. The focus a
 * pointer press induces does NOT reopen it — only keyboard focus opens the
 * tooltip, and it opens it immediately, without waiting out `openDelay`, so
 * the description exists when the focused trigger is announced. The
 * open-on-focus path fires solely when focus does not follow
 * a pointer press on the trigger (mouse, pen, or touch): hover already covers
 * pointer users, so pointer-induced focus is ignored. A press that does not
 * focus the trigger (a `<button>` in macOS Safari, a toolbar preventing
 * `mousedown`) leaves a later keyboard focus opening it as usual. The initial
 * focus a dialog, drawer, popover or other overlay moves onto the trigger as it
 * opens does not open the tooltip either; a later focus move inside the overlay
 * does.
 *
 * This makes a touch tap a no-op on both the hover-open and the focus-open
 * paths, because a tap is not a hover and the APG flags hover-tooltips as
 * problematic on touch (no hover, no separate focus affordance, no obvious
 * dismiss). Keyboard focus stays the touch-accessible fallback for descriptive
 * content.
 *
 * Escape dismissal is owned by the content's document-level dismissible layer
 * (see `ForTooltipContent`), so it works from the trigger and from unrelated
 * focus alike (WCAG 2.1 SC 1.4.13) — the trigger carries no Escape listener of
 * its own.
 *
 * The root is normally resolved via DI from the enclosing `[forTooltip]`.
 * When the trigger is declared inside an `ng-template` stamped into the root
 * (e.g. via `ngTemplateOutlet`), DI resolves at the template's declaration
 * site and misses the root — pass it explicitly through the selector input,
 * `routerLink`-style: `[forTooltipTrigger]="root"` with `#root="forTooltip"`.
 */
@Directive({
  selector: '[forTooltipTrigger]',
  exportAs: 'forTooltipTrigger',
  host: {
    '[id]': 'id()',
    '[attr.data-state]': 'ctx().open() ? "open" : "closed"',
    '(pointerenter)': 'onPointerEnter($event)',
    '(pointerdown)': 'onPointerDown()',
    '(pointerup)': 'onPointerUp()',
    '(click)': 'onClick()',
    '(pointerleave)': 'onPointerLeave($event)',
    '(focus)': 'onFocus()',
    '(blur)': 'onBlur()',
  },
})
export class ForTooltipTrigger {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  /**
   * Optional explicit reference to the `[forTooltip]` root, named after the
   * selector `routerLink`-style. The bare valueless attribute keeps resolving
   * the enclosing root via DI; pass the root explicitly
   * (`[forTooltipTrigger]="root"`, with `#root="forTooltip"`) when the trigger
   * is declared in an `ng-template` stamped inside the root — DI resolves at
   * the template's declaration site, so the enclosing root is invisible there.
   * The empty string (what the valueless attribute yields) is treated as unset.
   */
  readonly forTooltipTrigger = input<ForTooltipContext | ''>('');

  readonly #resolved = injectTooltipTriggerContext(this.forTooltipTrigger);
  private readonly ctx = this.#resolved.ctx;

  private readonly id = hostId('for-tooltip-trigger');

  private readonly describedBy = hostDescribedBy(() =>
    this.ctx().open() && this.ctx().trigger() === this.#host.nativeElement
      ? this.ctx().contentId()
      : null,
  );

  readonly #pressFocus = createPressFocus();

  /** The root this trigger last entered, which releases it when the trigger unmounts. */
  #enteredRoot: TooltipContext | null = null;

  constructor() {
    const host = this.#host.nativeElement;
    const triggers = inject(TOOLTIP_TRIGGERS);
    registerHandle(
      { host, id: this.id, root: this.#resolved.root },
      (handle) => triggers.add(handle),
      (handle) => {
        triggers.remove(handle);
        this.#enteredRoot?.releaseTrigger(handle.host);
        this.#enteredRoot = null;
      },
    );
  }

  /**
   * Whether a hover or a keyboard focus on this trigger may open the tooltip.
   * Override it in a subclass to veto those opens, for example while a wrapper
   * has no message to show. It is read on each open request, so it may depend
   * on signals. It does not close a tooltip that is already open, and opens
   * through the root's `open` model or `show()` do not consult it.
   */
  protected canOpen(): boolean {
    return true;
  }

  private onPointerEnter(event: PointerEvent): void {
    if (!isNonTouchPointer(event) || !this.canOpen()) {
      return;
    }
    this.#enter().pointerEnterTrigger();
  }

  private onPointerDown(): void {
    this.#pressFocus.press();
    this.ctx().scheduleClose('press');
  }

  private onPointerUp(): void {
    this.#pressFocus.release();
  }

  private onClick(): void {
    this.ctx().scheduleClose('press');
  }

  private onPointerLeave(event: PointerEvent): void {
    const outOfRange = event.relatedTarget === null && isNonTouchPointer(event);
    this.ctx().pointerLeaveTrigger(outOfRange ? null : { x: event.clientX, y: event.clientY });
  }

  private onFocus(): void {
    if (this.#pressFocus.consume() || isInitialFocusMove() || !this.canOpen()) {
      return;
    }
    this.#enter().focusTrigger();
  }

  private onBlur(): void {
    this.#pressFocus.reset();
    this.ctx().blurTrigger();
  }

  #enter(): TooltipContext {
    const ctx = this.ctx();
    if (this.#enteredRoot !== ctx) {
      this.#enteredRoot?.releaseTrigger(this.#host.nativeElement);
      this.#enteredRoot = ctx;
    }
    ctx.activateTrigger(this.#host.nativeElement);
    return ctx;
  }
}
