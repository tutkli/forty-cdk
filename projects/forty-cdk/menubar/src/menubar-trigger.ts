import {
  booleanAttribute,
  computed,
  Directive,
  ElementRef,
  inject,
  input,
  signal,
  type InputSignal,
} from '@angular/core';

import {
  assertInputBound,
  cancelDefault,
  claimKey,
  hostButtonType,
  adoptHostId,
  registerHandle,
  hostId,
  IdGenerator,
  isHoverCapablePointer,
  type DisabledRovingItemKeyOptions,
  handleDisabledRovingItemKey,
  navigateFromRovingItem,
  preventPointerFocus,
  unsetInput,
  isUnset,
  type Unset,
  isHistoryChord,
} from 'forty-cdk/core';
import {
  AnchoredOverlayPositioningBase,
  type AnchoredPositioningSeedDefaults,
  type FloatingFallbackAxisSideDirection,
  type MenuActivationModality,
  resolveMenubarAxis,
} from 'forty-cdk/core-anchored';
import { injectMenubarContext } from './menubar-context';
import { FOR_MENUBAR_DEFAULTS } from 'forty-cdk/defaults';

/**
 * One trigger inside `[forMenubar]`. Apply on a `<button>` so Space / Enter
 * dispatch native click events that route through `(click)`.
 *
 * Wires `role="menuitem"`, `aria-haspopup="menu"`, `aria-expanded`, and
 * `aria-controls`. Participates in the menubar's roving tabindex (only the
 * active trigger is tabbable; the rest are `tabindex="-1"`).
 *
 * Each trigger registers its per-menu floating-ui inputs (side, align,
 * sideOffset, …) with the menubar so the multiplexed `[forMenuContent]`
 * reads the right values when this trigger's menu is the one currently
 * open. It inherits them from `AnchoredOverlayPositioningBase` like every
 * other anchored root, with the four placement seeds resolved from
 * `provideForMenubarDefaults`.
 *
 * Keyboard (orientation-aware):
 * - **Click** — toggle this trigger's menu (focus first item on open).
 * - **Enter / Space** — open this trigger's menu, focusing the first item.
 * - **Horizontal bar** — ArrowDown opens (first item), ArrowUp opens (last item);
 *   ArrowLeft / ArrowRight move focus across sibling triggers (RTL inverts).
 * - **Vertical bar** — ArrowUp / ArrowDown move focus across sibling triggers;
 *   ArrowRight (ArrowLeft in RTL) opens the menu, focusing the first item.
 * - **Home / End** — jump to first / last enabled trigger.
 * - **Typeahead** — printable keys focus the sibling trigger whose label matches
 *   the buffered string, anchored on the focused trigger and cycling.
 *
 * While some other trigger's menu is open, hovering this trigger opens it
 * immediately (no delay) — "first open is intentional, subsequent
 * are hover". Keyboard focus alone never opens a menu. Touch and pen never
 * hover, so a tap on a sibling trigger switches menus through its click
 * instead; the hover listener is gated to `pointerType === 'mouse'`.
 *
 * While a menu is open, moving along the bar (arrows, Home / End, typeahead)
 * switches the open menu to the trigger that receives focus, leaving focus on
 * that trigger as a hover-switch does.
 *
 * A click open (detected by the `pointerdown` preceding it) moves focus to the
 * menu's first item without highlighting it; keyboard activation (Enter /
 * Space / ArrowDown / ArrowUp) highlights the focused item. A hover-switch
 * moves focus to this trigger instead of into the menu it opens, so the pointer
 * sweeping across the bar leaves focus on the bar.
 */
@Directive({
  selector: '[forMenubarTrigger]',
  exportAs: 'forMenubarTrigger',
  host: {
    role: 'menuitem',
    '[attr.type]': 'buttonType()',
    '[id]': 'triggerId()',
    '[attr.tabindex]': 'tabindex()',
    '[attr.aria-haspopup]': '"menu"',
    '[attr.aria-expanded]': 'isOpen() ? "true" : "false"',
    '[attr.aria-controls]': 'isOpen() ? contentId() : null',
    '[attr.aria-disabled]': 'effectiveDisabled() ? "true" : null',
    '[attr.data-state]': 'isOpen() ? "open" : "closed"',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-orientation]': 'menubar.orientation()',
    '(pointerdown)': 'onPointerDown()',
    '(click)': 'onClick()',
    '(keydown)': 'onKeyDown($event)',
    '(focus)': 'onFocus()',
    '(pointerenter)': 'onPointerEnter($event)',
  },
})
export class ForMenubarTrigger extends AnchoredOverlayPositioningBase {
  private readonly buttonType = hostButtonType();

  private readonly menubar = injectMenubarContext('ForMenubarTrigger');
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #idGen = inject(IdGenerator);
  readonly #defaults = inject(FOR_MENUBAR_DEFAULTS);
  #pointerActivation = false;

  /**
   * Identifies this trigger in the menubar's `value` model. Mandatory — a trigger with no binding
   * throws in dev mode.
   */
  readonly value: InputSignal<string | Unset> = input(unsetInput<string>());

  /**
   * Per-trigger disabled, in addition to the menubar's `disabled`. A disabled
   * trigger never takes focus from a mouse press.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Override the string used for trigger-row typeahead matching. Defaults to
   * `''`, which falls back to the trigger's accessible text — an `aria-hidden`
   * subtree is already excluded. Set this when announced text still shouldn't
   * bleed into the match — e.g. `<button forMenubarTrigger textValue="File">`
   * for a trigger rendered as `3 File`.
   */
  readonly textValue = input<string>('');

  // -- Floating-ui inputs (forwarded to the multiplexed [forMenuContent]) --

  /**
   * Direction `flip` falls back to on the perpendicular axis when both sides of
   * the preferred axis overflow. `'none'` (default) keeps only the opposite
   * same-axis placement; `'start'` / `'end'` let the menu drop to a
   * perpendicular side on a narrow viewport. Only consulted when
   * `avoidCollisions` is on. The default is read from
   * `provideForMenubarDefaults` for the surrounding scope, since dropping to a
   * perpendicular side is a design-system-wide viewport-degradation policy rather
   * than a per-trigger one.
   */
  readonly fallbackAxisSideDirection = input<FloatingFallbackAxisSideDirection>(
    this.#defaults.fallbackAxisSideDirection,
  );

  /** Manual `aria-label` on `[forMenuContent]` when the trigger isn't a meaningful name. */
  readonly ariaLabel = input<string | null>(null);

  /**
   * The scope's `side` when it sets one, else the side the bar's layout opens
   * a menu on.
   */
  readonly #positioningDefaults = computed<AnchoredPositioningSeedDefaults>(() => ({
    side:
      this.#defaults.side ??
      resolveMenubarAxis(this.menubar.orientation(), this.menubar.dir()).side,
    align: this.#defaults.align,
    sideOffset: this.#defaults.sideOffset,
    collisionPadding: this.#defaults.collisionPadding,
  }));

  protected get positioningDefaults(): AnchoredPositioningSeedDefaults {
    return this.#positioningDefaults();
  }

  readonly triggerId = hostId('for-menubar-trigger');
  readonly #ownContentId = signal(this.#idGen.next('for-menubar-content'));

  /**
   * Id of this trigger's `[forMenuContent]` surface — the `aria-controls`
   * target while open, and the surface's own `id`. Seeded with a generated id;
   * a consumer-set static `id` on the mounted content host is adopted instead
   * (see {@link adoptContentId}).
   */
  readonly contentId = this.#ownContentId.asReadonly();

  readonly effectiveDisabled = computed(() => this.disabled() || this.menubar.disabled());

  private readonly isOpen = computed(() => this.menubar.value() === this.value());

  private readonly tabindex = computed<0 | -1>(() => {
    if (this.effectiveDisabled()) {
      return -1;
    }
    return this.menubar.tabindexFor(this.#host.nativeElement);
  });

  constructor() {
    super();
    assertInputBound(this.value, 'menubar', '[forMenubarTrigger]', 'value');
    const handle = {
      host: this.#host.nativeElement,
      value: this.value,
      disabled: this.effectiveDisabled,
      textValue: this.textValue,
      triggerId: this.triggerId,
      contentId: this.contentId,
      side: this.side,
      align: this.align,
      sideOffset: this.sideOffset,
      alignOffset: this.alignOffset,
      avoidCollisions: this.avoidCollisions,
      fallbackAxisSideDirection: this.fallbackAxisSideDirection,
      collisionPadding: this.collisionPadding,
      sticky: this.sticky,
      hideWhenDetached: this.hideWhenDetached,
      clipUntilPositioned: this.clipUntilPositioned,
      ariaLabel: this.ariaLabel,
      adoptContentId: (el: HTMLElement) => this.adoptContentId(el),
    };
    registerHandle(
      handle,
      (h) => this.menubar.registerTrigger(h),
      (h) => this.menubar.unregisterTrigger(h),
    );
    preventPointerFocus(() => this.effectiveDisabled());
  }

  /**
   * Adopts a consumer-set static `id` on the mounted `[forMenuContent]` host
   * into {@link contentId}, so `aria-controls` and any external
   * `aria-labelledby` / `aria-describedby` references keep resolving instead of
   * being clobbered by the generated fallback. Called by the menubar's
   * multiplexed menu context when the content registers; a no-op when the
   * content host carries no static `id`.
   */
  adoptContentId(el: HTMLElement): void {
    adoptHostId(el, this.#ownContentId);
  }

  private onPointerDown(): void {
    this.#pointerActivation = true;
  }

  private onClick(): void {
    const modality: MenuActivationModality = this.#pointerActivation ? 'pointer' : 'keyboard';
    this.#pointerActivation = false;
    if (this.effectiveDisabled()) {
      return;
    }
    if (this.isOpen()) {
      this.menubar.closeOpen();
    } else {
      this.#open('first', modality);
    }
  }

  private onKeyDown(event: KeyboardEvent): void {
    this.#pointerActivation = false;
    if (this.effectiveDisabled()) {
      handleDisabledRovingItemKey(event, this.#keyOptions());
      return;
    }
    const axis = resolveMenubarAxis(this.menubar.orientation(), this.menubar.dir());

    if (event.key === ' ' && this.menubar.handleTriggerTypeahead(event)) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      if (claimKey(event)) {
        this.#open('first');
      }
      return;
    }
    const historyChord =
      isHistoryChord(event) && (event.key === 'ArrowLeft' || event.key === 'ArrowRight');
    if (event.key === axis.openFirstKey && !historyChord) {
      cancelDefault(event);
      this.#open('first');
      return;
    }
    if (event.key === axis.openLastKey) {
      cancelDefault(event);
      this.#open('last');
      return;
    }

    // Trigger-row navigation (cross-axis to the open key, per APG).
    if (navigateFromRovingItem(event, this.#keyOptions())) {
      return;
    }

    // Typeahead among sibling triggers.
    this.menubar.handleTriggerTypeahead(event);
  }

  #open(initialFocus: 'first' | 'last', modality?: MenuActivationModality): void {
    const value = this.value();
    if (!isUnset(value)) {
      this.menubar.openTrigger(value, initialFocus, modality);
    }
  }

  #keyOptions(): DisabledRovingItemKeyOptions {
    return {
      groupDisabled: this.menubar.disabled(),
      orientation: this.menubar.orientation(),
      dir: this.menubar.dir(),
      navigate: (action) => this.menubar.navigateTriggers(this.#host.nativeElement, action),
      typeahead: (e) => this.menubar.handleTriggerTypeahead(e),
    };
  }

  private onFocus(): void {
    if (this.effectiveDisabled()) {
      return;
    }
    // Roving tab stop follows focus — but focus alone never opens a menu.
    // Opening is reserved for hover (pointerenter), click, and the open keys;
    // the bar's own trigger-row navigation switches a menu that is already open.
    this.menubar.setFocusedTrigger(this.#host.nativeElement);
  }

  private onPointerEnter(event: PointerEvent): void {
    if (!isHoverCapablePointer(event) || this.effectiveDisabled()) {
      return;
    }
    const value = this.value();
    if (!isUnset(value)) {
      this.menubar.pointerEnterTrigger(value);
    }
  }
}
