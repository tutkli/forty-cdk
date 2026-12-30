import {
  booleanAttribute,
  Directive,
  inject,
  input,
  model,
  numberAttribute,
  output,
} from '@angular/core';

import {
  emitVetoableNativeEvent,
  injectPrefersReducedMotion,
  type VetoableNativeEvent,
} from 'forty-cdk/core';
import { AnchoredOverlayPositioningBase, anchorSlot } from 'forty-cdk/core-anchored';
import { warnIfOpenWithoutContent } from 'forty-cdk/core-overlay';
import { FOR_HOVER_CARD_DEFAULTS, HoverCardCoordinator } from 'forty-cdk/defaults';

import { cause, gate, late, peek, type Peek, popup, type PopupAnchor } from 'forty-cdk/kit';
import { FOR_HOVER_CARD_CONTEXT, type ForHoverCardCloseReason } from './hover-card-context';

/**
 * Root of a hover card: a preview of what a link or a name leads to, which can have controls in it.
 *
 * There is no WAI-ARIA pattern for it. The card is an extra, so nothing announces it, and the trigger
 * has to make sense without it.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forHoverCard]',
  exportAs: 'forHoverCard',
  host: {
    '[attr.data-state]': 'open() ? "open" : "closed"',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.data-reduced-motion]': 'reducedMotion() ? "" : null',
  },
  providers: [{ provide: FOR_HOVER_CARD_CONTEXT, useExisting: ForHoverCard }],
})
export class ForHoverCard extends AnchoredOverlayPositioningBase {
  protected readonly positioningDefaults = inject(FOR_HOVER_CARD_DEFAULTS);
  readonly #coordinator = inject(HoverCardCoordinator);

  /** Whether the card is shown. */
  readonly open = model<boolean>(false);
  /** Pixels that `[forHoverCardArrow]` keeps from the corners of the content. */
  readonly arrowPadding = input(this.positioningDefaults.arrowPadding, {
    transform: numberAttribute,
  });
  /**
   * Milliseconds the pointer rests on the trigger before it opens, or
   * has keyboard focus. Right after
   * another one closes, there is no wait. Default: the one of `provideForHoverCardDefaults`.
   */
  readonly openDelay = input<number | undefined>(undefined);
  /**
   * Milliseconds it stays open once the pointer and focus leave. Default: the one of
   * `provideForHoverCardDefaults`.
   */
  readonly closeDelay = input<number | undefined>(undefined);
  /** Whether the user cannot open it. It closes when this becomes true. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Whether the user asked the system for less motion. */
  readonly reducedMotion = injectPrefersReducedMotion();

  /** `Escape` was pressed, wherever focus is. `preventDefault()` keeps it open. */
  readonly escapeKeyDown = output<VetoableNativeEvent<KeyboardEvent>>();

  /** The relation between the triggers and the content. */
  readonly popup = popup<ForHoverCardCloseReason>(
    gate(
      late(() => this.open),
      (next) => next || this.#mayClose(),
      (next) => this.#changed(next),
    ),
    { primitive: 'kit-hover-card', owner: '[forHoverCard]', claimant: '[forHoverCardTrigger]' },
  );
  /** What opens and closes it as the user goes over the trigger and the content. */
  readonly peek: Peek = peek(this.popup, {
    openDelay: () => this.#openDelay(),
    focusDelay: () => this.#openDelay(),
    closeDelay: () => this.closeDelay() ?? this.positioningDefaults.closeDelay,
    disabled: () => this.disabled(),
  });
  /** The element that points at the trigger. It holds one. */
  readonly arrow: PopupAnchor = anchorSlot({
    primitive: 'kit-hover-card',
    owner: '[forHoverCard]',
    claimant: '[forHoverCardArrow]',
  });

  constructor() {
    super();
    warnIfOpenWithoutContent({
      primitive: 'kit-hover-card',
      piece: '[forHoverCardContent]',
      condition: 'card.open()',
      open: () => this.open(),
      content: () => this.popup.surface()?.element ?? null,
    });
  }

  /**
   * Opens it as the pointer does: after `openDelay`, and not while disabled or during a scroll.
   * To open it at once, write `open`.
   */
  show(): void {
    this.peek.show();
  }

  /** Closes it after `closeDelay`. To close it at once, write `open`. */
  hide(): void {
    this.peek.hide();
  }

  #openDelay(): number {
    const { openDelay } = this.positioningDefaults;
    return this.#coordinator.skipDelay() ? 0 : (this.openDelay() ?? openDelay);
  }

  #mayClose(): boolean {
    const why = cause();
    return (
      why?.reason !== 'escape' ||
      !emitVetoableNativeEvent(this.escapeKeyDown, why.event as KeyboardEvent)
    );
  }

  #changed(open: boolean): void {
    const reason = cause()?.reason;
    if (!open && reason !== 'scroll' && reason !== 'disabled') {
      this.#coordinator.startSkipDelay();
    }
  }
}
