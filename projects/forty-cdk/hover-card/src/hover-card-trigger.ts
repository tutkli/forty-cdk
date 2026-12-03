import { Directive, ElementRef, inject, input } from '@angular/core';
import {
  createPressFocus,
  isInitialFocusMove,
  isNonTouchPointer,
  registerHandle,
} from 'forty-cdk/core';

import {
  type ForHoverCardContext,
  type HoverCardContext,
  HOVER_CARD_TRIGGERS,
  injectHoverCardTriggerContext,
} from './hover-card-context';

/**
 * Element that activates the hover-card on hover or focus. Apply on a link,
 * a button, or any focusable element that already conveys the underlying
 * action (the card adds preview, not meaning).
 *
 * Reflects `data-state` so consumers can style the trigger when its card is
 * open (e.g. an underline that turns solid).
 *
 * A touch tap does not open the card: a `pointerenter` rejected by the shared
 * `isNonTouchPointer` predicate is ignored (a pen still hovers), and the focus
 * that a tap induces is ignored too — only keyboard focus (focus that does not
 * follow a pointer press on the trigger) opens the card, and a press that does
 * not focus the trigger leaves a later keyboard focus opening it as usual.
 * The initial focus a dialog, drawer, popover or other overlay moves onto the
 * trigger as it opens does not open the card either. Because the trigger must already convey full
 * meaning on its own, touch / keyboard-only users miss nothing when the
 * preview stays closed, and keyboard focus is the touch-accessible way to
 * reveal it. This mirrors `ForTooltipTrigger`.
 *
 * **Intentional ARIA exception.** The trigger exposes no `aria-controls`,
 * `aria-expanded`, or `aria-describedby`, and `[forHoverCardContent]` carries
 * no role. This is deliberate: the trigger must already be
 * self-meaningful (a link or button that conveys the underlying action on its
 * own — the card adds preview, not meaning), and the card is non-essential
 * supplementary content that is hover/focus-revealed and not part of the
 * accessibility relationship. Popover / Tooltip, whose content is meant to be
 * discovered via the trigger, do wire trigger ARIA — HoverCard intentionally
 * does not.
 *
 * Escape dismissal is owned by the content's document-level dismissible
 * layer (see `ForHoverCardContent`), so it works from the trigger and from
 * unrelated focus alike — the trigger carries no Escape listener of its own.
 *
 * The root is normally resolved via DI from the enclosing `[forHoverCard]`.
 * When the trigger is declared inside an `ng-template` stamped into the root
 * (e.g. via `ngTemplateOutlet`), DI resolves at the template's declaration
 * site and misses the root — pass it explicitly through the selector input,
 * `routerLink`-style: `[forHoverCardTrigger]="root"` with `#root="forHoverCard"`.
 */
@Directive({
  selector: '[forHoverCardTrigger]',
  exportAs: 'forHoverCardTrigger',
  host: {
    '[attr.data-state]': 'ctx().open() ? "open" : "closed"',
    '(pointerenter)': 'onPointerEnter($event)',
    '(pointerdown)': 'onPointerDown()',
    '(pointerup)': 'onPointerUp()',
    '(pointerleave)': 'onPointerLeave($event)',
    '(focus)': 'onFocus()',
    '(blur)': 'onBlur()',
  },
})
export class ForHoverCardTrigger {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  /**
   * Optional explicit reference to the `[forHoverCard]` root, named after the
   * selector `routerLink`-style. The bare valueless attribute keeps resolving
   * the enclosing root via DI; pass the root explicitly
   * (`[forHoverCardTrigger]="root"`, with `#root="forHoverCard"`) when the
   * trigger is declared in an `ng-template` stamped inside the root — DI
   * resolves at the template's declaration site, so the enclosing root is
   * invisible there. The empty string (what the valueless attribute yields)
   * is treated as unset.
   */
  readonly forHoverCardTrigger = input<ForHoverCardContext | ''>('');

  readonly #resolved = injectHoverCardTriggerContext(this.forHoverCardTrigger);
  private readonly ctx = this.#resolved.ctx;

  readonly #pressFocus = createPressFocus();

  /** The root this trigger last entered, which releases it when the trigger unmounts. */
  #enteredRoot: HoverCardContext | null = null;

  constructor() {
    const triggers = inject(HOVER_CARD_TRIGGERS);
    registerHandle(
      { host: this.#host.nativeElement, root: this.#resolved.root },
      (handle) => triggers.add(handle),
      (handle) => {
        triggers.remove(handle);
        this.#enteredRoot?.releaseTrigger(handle.host);
        this.#enteredRoot = null;
      },
    );
  }

  /**
   * Whether a hover or a keyboard focus on this trigger may open the card.
   * Override it in a subclass to veto those opens, for example while a wrapper
   * has nothing to preview. It is read on each open request, so it may depend
   * on signals. It does not close a card that is already open, and opens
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
  }

  private onPointerUp(): void {
    this.#pressFocus.release();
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

  #enter(): HoverCardContext {
    const ctx = this.ctx();
    if (this.#enteredRoot !== ctx) {
      this.#enteredRoot?.releaseTrigger(this.#host.nativeElement);
      this.#enteredRoot = ctx;
    }
    ctx.activateTrigger(this.#host.nativeElement);
    return ctx;
  }
}
