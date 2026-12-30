import {
  booleanAttribute,
  Directive,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
} from '@angular/core';

import {
  injectPrefersReducedMotion,
  injectVetoableEmitter,
  type VetoableEvent,
  type VetoableNativeEvent,
} from 'forty-cdk/core';
import { AnchoredOverlayPositioningBase, anchorSlot } from 'forty-cdk/core-anchored';
import { warnIfOpenWithoutContent } from 'forty-cdk/core-overlay';
import { FOR_POPOVER_DEFAULTS } from 'forty-cdk/defaults';

import { type Cause, cause, gate, late, mayClose, popup, type PopupAnchor } from 'forty-cdk/kit';
import { FOR_POPOVER_CONTEXT, type ForPopoverCloseReason } from './popover-context';

/**
 * Root of a popover, which implements the
 * [WAI-ARIA dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) without its
 * modality: the page behind stays usable.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forPopover]',
  exportAs: 'forPopover',
  host: {
    '[attr.data-state]': 'open() ? "open" : "closed"',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.data-reduced-motion]': 'reducedMotion() ? "" : null',
  },
  providers: [{ provide: FOR_POPOVER_CONTEXT, useExisting: ForPopover }],
})
export class ForPopover extends AnchoredOverlayPositioningBase {
  protected readonly positioningDefaults = inject(FOR_POPOVER_DEFAULTS);

  /** Whether the popover is shown. */
  readonly open = model<boolean>(false);
  /** Pixels that `[forPopoverArrow]` keeps from the corners of the content. */
  readonly arrowPadding = input(this.positioningDefaults.arrowPadding, {
    transform: numberAttribute,
  });
  /** Whether the triggers neither open nor close it. What else closes it still does. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Whether `Escape`, `Tab` out of it and what happens outside close it. */
  readonly dismissible = input(true, { transform: booleanAttribute });
  /**
   * What a press outside closes when another surface is open over the popover. A surface opened from
   * the popover always takes it along. With `'stack'` it also closes with one that was not, unless
   * that one is modal or was kept open.
   */
  readonly lightDismiss = input<'topmost' | 'stack'>('topmost');
  /** Whether focus goes back to the trigger on close, unless the user closed it by leaving. */
  readonly returnFocus = input(true, { transform: booleanAttribute });
  /** What takes focus on open: the first focusable element, or the content itself. */
  readonly initialFocus = input<'first' | 'container'>('first');
  /** Accessible name of the content, when it has no visible title. */
  readonly ariaLabel = input<string | null>(null);
  /** Whether the user asked the system for less motion. */
  readonly reducedMotion = injectPrefersReducedMotion();

  /** `Escape` was pressed. `preventDefault()` keeps it open. */
  readonly escapeKeyDown = output<VetoableNativeEvent<KeyboardEvent>>();
  /** A press started outside. `preventDefault()` keeps it open. */
  readonly pointerDownOutside = output<VetoableNativeEvent<PointerEvent>>();
  /** Focus moved outside. `preventDefault()` keeps it open. */
  readonly focusOutside = output<VetoableNativeEvent<FocusEvent>>();
  /** Either of the two above. */
  readonly interactOutside = output<VetoableNativeEvent<PointerEvent | FocusEvent>>();
  /** It is about to take focus. `preventDefault()` leaves focus alone. */
  readonly autoFocusOnOpen = output<VetoableEvent>();
  /** It is about to return focus. `preventDefault()` leaves focus alone. */
  readonly autoFocusOnClose = output<VetoableEvent>();

  /** Emits {@link autoFocusOnOpen}, and returns whether it was prevented. */
  readonly vetoesOpenFocus = injectVetoableEmitter(this.autoFocusOnOpen);
  /** Emits {@link autoFocusOnClose}, and returns whether it was prevented. */
  readonly vetoesCloseFocus = injectVetoableEmitter(this.autoFocusOnClose);

  /** The relation between the triggers and the content. */
  readonly popup = popup<ForPopoverCloseReason>(
    gate(
      late(() => this.open),
      (next) => next || this.#mayClose(cause()),
    ),
    { primitive: 'kit-popover', owner: '[forPopover]', claimant: '[forPopoverAnchor]' },
  );
  /** The element that points at the trigger. It holds one. */
  readonly arrow: PopupAnchor = anchorSlot({
    primitive: 'kit-popover',
    owner: '[forPopover]',
    claimant: '[forPopoverArrow]',
  });
  /** The element that takes focus on open, before what `initialFocus` says. It holds one. */
  readonly focusTarget: PopupAnchor = anchorSlot({
    primitive: 'kit-popover',
    owner: '[forPopover]',
    claimant: '[forPopoverInitialFocus]',
  });
  readonly #labels = signal<readonly string[]>([]);
  readonly #descriptions = signal<readonly string[]>([]);

  constructor() {
    super();
    warnIfOpenWithoutContent({
      primitive: 'kit-popover',
      piece: '[forPopoverContent]',
      condition: 'popover.open()',
      open: () => this.open(),
      content: () => this.popup.surface()?.element ?? null,
    });
  }

  /** Ids of the titles, for `aria-labelledby`. */
  labelledBy(): string | null {
    return this.#labels().join(' ') || null;
  }

  /** Ids of the descriptions, for `aria-describedby`. */
  describedBy(): string | null {
    return this.#descriptions().join(' ') || null;
  }

  /** Names the popover with the title of this id. */
  registerLabel(id: string): void {
    this.#labels.update((ids) => [...ids, id]);
  }

  /** Forgets the title of this id. */
  unregisterLabel(id: string): void {
    this.#labels.update((ids) => ids.filter((other) => other !== id));
  }

  /** Describes the popover with the text of this id. */
  registerDescription(id: string): void {
    this.#descriptions.update((ids) => [...ids, id]);
  }

  /** Forgets the text of this id. */
  unregisterDescription(id: string): void {
    this.#descriptions.update((ids) => ids.filter((other) => other !== id));
  }

  /** Opens it, or closes it when it is open. Does nothing while disabled. */
  toggle(): void {
    if (this.disabled()) {
      return;
    }
    if (this.open()) {
      this.close();
    } else {
      this.popup.show();
    }
  }

  /** Closes it, also when it is not `dismissible`. */
  close(): void {
    this.popup.hide('programmatic');
  }

  #mayClose(why: Cause | null): boolean {
    return why?.reason === 'tab' ? this.dismissible() : mayClose(why, this);
  }
}
