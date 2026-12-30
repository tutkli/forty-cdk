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
import { FOR_TOOLTIP_DEFAULTS, TooltipCoordinator } from 'forty-cdk/defaults';

import { cause, gate, late, peek, type Peek, popup, type PopupAnchor } from 'forty-cdk/kit';
import { FOR_TOOLTIP_CONTEXT, type ForTooltipCloseReason } from './tooltip-context';

/**
 * Root of a tooltip, which implements the
 * [WAI-ARIA tooltip pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/). Its content is text
 * only: for something the user can act on, use a Popover.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTooltip]',
  exportAs: 'forTooltip',
  host: {
    '[attr.data-state]': 'open() ? "open" : "closed"',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.data-reduced-motion]': 'reducedMotion() ? "" : null',
  },
  providers: [{ provide: FOR_TOOLTIP_CONTEXT, useExisting: ForTooltip }],
})
export class ForTooltip extends AnchoredOverlayPositioningBase {
  protected readonly positioningDefaults = inject(FOR_TOOLTIP_DEFAULTS);
  readonly #coordinator = inject(TooltipCoordinator);

  /** Whether the tooltip is shown. */
  readonly open = model<boolean>(false);
  /** Pixels that `[forTooltipArrow]` keeps from the corners of the content. */
  readonly arrowPadding = input(this.positioningDefaults.arrowPadding, {
    transform: numberAttribute,
  });
  /**
   * Milliseconds the pointer rests on the trigger before it opens. Keyboard focus
   * opens it at once. Right after
   * another one closes, there is no wait. Default: the one of `provideForTooltipDefaults`.
   */
  readonly openDelay = input<number | undefined>(undefined);
  /**
   * Milliseconds it stays open once the pointer and focus leave. Default: the one of
   * `provideForTooltipDefaults`.
   */
  readonly closeDelay = input<number | undefined>(undefined);
  /** Whether the user cannot open it. It closes when this becomes true. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Whether it opens only when the text of the trigger does not fit in it. Default: the one of
   * `provideForTooltipDefaults`.
   */
  readonly showOnOverflow = input(this.positioningDefaults.showOnOverflow, {
    transform: (value: unknown) =>
      value == null ? this.positioningDefaults.showOnOverflow : booleanAttribute(value),
  });
  /**
   * Whether the pointer can go to the content and stay there. Default: the one of
   * `provideForTooltipDefaults`.
   */
  readonly hoverableContent = input(this.positioningDefaults.hoverableContent, {
    transform: (value: unknown) =>
      value == null ? this.positioningDefaults.hoverableContent : booleanAttribute(value),
  });
  /** Whether the user asked the system for less motion. */
  readonly reducedMotion = injectPrefersReducedMotion();

  /** `Escape` was pressed, wherever focus is. `preventDefault()` keeps it open. */
  readonly escapeKeyDown = output<VetoableNativeEvent<KeyboardEvent>>();

  /** The relation between the triggers and the content. */
  readonly popup = popup<ForTooltipCloseReason>(
    gate(
      late(() => this.open),
      (next) => next || this.#mayClose(),
      (next) => this.#changed(next),
    ),
    { primitive: 'kit-tooltip', owner: '[forTooltip]', claimant: '[forTooltipTrigger]' },
  );
  /** What opens and closes it as the user goes over the trigger and the content. */
  readonly peek: Peek = peek(this.popup, {
    openDelay: () => this.#openDelay(),
    closeDelay: () => this.closeDelay() ?? this.positioningDefaults.closeDelay,
    disabled: () => this.disabled(),
    hoverable: () => this.hoverableContent(),
  });
  /** The element that points at the trigger. It holds one. */
  readonly arrow: PopupAnchor = anchorSlot({
    primitive: 'kit-tooltip',
    owner: '[forTooltip]',
    claimant: '[forTooltipArrow]',
  });

  constructor() {
    super();
    warnIfOpenWithoutContent({
      primitive: 'kit-tooltip',
      piece: '[forTooltipContent]',
      condition: 'tip.open()',
      open: () => this.open(),
      content: () => this.popup.surface()?.element ?? null,
    });
  }

  /**
   * Opens it as the pointer does: after `openDelay`, and not while disabled or during a scroll,
   * nor when `showOnOverflow` finds that the text fits.
   * To open it at once, write `open`.
   */
  show(): void {
    if (this.adds(this.popup.trigger()?.element)) {
      this.peek.show();
    }
  }

  /** Closes it after `closeDelay`. To close it at once, write `open`. */
  hide(): void {
    this.peek.hide();
  }

  /** Whether the tooltip says something that `trigger` does not show, as `showOnOverflow` asks. */
  adds(trigger: HTMLElement | undefined): boolean {
    return !this.showOnOverflow() || !trigger || trigger.scrollWidth > trigger.clientWidth;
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
