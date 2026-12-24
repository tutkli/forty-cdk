import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  output,
  PLATFORM_ID,
  type Signal,
  signal,
  untracked,
} from '@angular/core';
import { CssVarNamespacer } from '@angular/platform-browser';

import {
  cancelDefault,
  LiveAnnouncer,
  hostDescribedBy,
  hostLabelledBy,
  injectHostScrollAxes,
  injectPauseController,
  isImeComposing,
  type PauseController,
  attachSwipeDismiss,
  injectSwipeMotion,
  swipeTouchAction,
  type SwipeDirection,
  type SwipeEventDetail,
} from 'forty-cdk/core';
import {
  FOR_TOAST_CONTEXT,
  type ForToastActionHandle,
  type ForToastCloseReason,
  type ForToastContext,
  type ForToastSwipeDirection,
  type ForToastTextHandle,
  type ForToastVariant,
} from './toast-context';
import { FOR_TOAST_DEFAULTS } from 'forty-cdk/defaults';

type SwipeState = 'start' | 'move' | 'cancel' | 'end';

/**
 * One toast notification. Apply on a `<div>` (or `<output>`, `<section>`)
 * — the directive sets `role="status"` (`'info'` / `'success'` / `'warning'`)
 * or `role="alert"` (`'error'`), `aria-live`, and the timer / pause
 * machinery.
 *
 * The `role` / `aria-live` pair is a **switch**, not a doubled channel, and
 * this is the one host in the library binding both. Every variant except a
 * bare `error` announces through `LiveAnnouncer` and silences its own host
 * with `aria-live="off"`, leaving a non-live `role="status"` region behind; a
 * toast inserted as a bare `error` keeps `role="alert"` +
 * `aria-live="assertive"`, because a live role is what is read reliably when a
 * node is inserted with its text already present. A toast that becomes an
 * `error` after it mounts keeps announcing through `LiveAnnouncer`. Both
 * channels are therefore *bound* rather than static, which is also what
 * exempts this host from `forty-cdk/no-doubled-live-region-channel` by
 * construction — everywhere else a static live role stands alone
 * (`[forFieldError]`, `[forComboboxStatus]`, `[forComboboxEmpty]`), since it
 * already implies its own `aria-live` / `aria-atomic`.
 *
 * The directive does **not** control its own visibility. The consumer
 * mounts it (typically through `<for-toast-viewport>` for programmatic
 * toasts, or directly with `@if` for declarative ones) and unmounts it
 * when `(dismiss)` fires. Pair the unmount with `animate.leave="…"` for
 * exit animations.
 *
 * Behavior:
 * - Auto-dismisses after `duration` ms (the scope's
 *   `provideForToastDefaults({ duration })`, 5000 unless configured). `0` is
 *   sticky.
 * - Hovering or focusing the toast pauses the timer; leaving / blurring
 *   resumes with the remaining time.
 * - Escape (while focus is inside) closes the toast.
 * - When `[swipeDirection]` is set, the user can drag past
 *   `[swipeThreshold]` (default 50 px) to dismiss. While the gesture is
 *   live the host reflects `data-swipe="start" | "move" | "cancel" | "end"`
 *   (`"start"` until the move after the arming one),
 *   `data-swipe-direction`, and the CSS variables
 *   `--for-toast-swipe-movement-x` / `--for-toast-swipe-movement-y`. The
 *   host also carries the `touch-action` that keeps a finger's swipe from
 *   being claimed as a page pan.
 * - The host carries `data-state="open"` while alive (no `closed` state —
 *   the consumer unmounts on close).
 */
@Directive({
  selector: '[forToast]',
  exportAs: 'forToast',
  host: {
    '[attr.role]': 'computedRole()',
    '[attr.aria-live]': 'ariaLive()',
    'aria-atomic': 'true',
    tabindex: '0',
    '[attr.data-state]': '"open"',
    '[attr.data-variant]': 'variant()',
    '[attr.data-paused]': 'paused() ? "" : null',
    '[attr.data-swipe]': 'swipeState()',
    '[attr.data-swipe-direction]': 'swipeActiveDirection()',
    '[style.--for-toast-swipe-movement-x.px]': 'swipeMovementX()',
    '[style.--for-toast-swipe-movement-y.px]': 'swipeMovementY()',
    '[style.touch-action]': 'touchAction()',
    '(pointerdown)': 'onPointerDown()',
    '(pointerenter)': 'onPause("hover")',
    '(pointerleave)': 'onResume("hover")',
    '(focusin)': 'onPause("focus")',
    '(focusout)': 'onMaybeResumeFocus($event)',
    '(keydown)': 'onKeyDown($event)',
  },
  providers: [{ provide: FOR_TOAST_CONTEXT, useExisting: ForToast }],
})
export class ForToast implements ForToastContext {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #destroyRef = inject(DestroyRef);
  readonly #announcer = inject(LiveAnnouncer);
  readonly #isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly #defaults = inject(FOR_TOAST_DEFAULTS);

  /**
   * Severity of the toast. `'error'` announces assertively and takes `role="alert"`; every other
   * variant announces politely.
   */
  readonly variant = input<ForToastVariant>('info');

  /**
   * Auto-dismiss timer in ms. `0` keeps the toast sticky. Defaults to the
   * scope's `provideForToastDefaults({ duration })`, itself `5000` unless
   * configured.
   */
  readonly duration = input(this.#defaults.duration, { transform: numberAttribute });

  /**
   * @internal Restart nonce bound by `ForToastViewport` from the instance's
   * dedupe generation. Each increment re-runs the timer effect and restarts the
   * auto-dismiss countdown from the full `duration`.
   */
  readonly restartToken = input(0);

  /**
   * Whether the user can dismiss the toast through an ambient gesture —
   * Escape, the close button, the auto-dismiss timer, and swipe. Defaults to
   * `true`.
   *
   * Set `false` for a sticky / forced-action toast: every ambient gesture is
   * suppressed, no auto-dismiss timer is scheduled, and a `[forToastClose]`
   * button (if present) becomes inert. The **action button stays live and is
   * the sanctioned dismissal path** — `[forToastAction]` still emits `(dismiss)`
   * with reason `'action'` so a forced-action toast (e.g. "Update available —
   * Reload") can be dismissed by the only control the user is meant to use.
   * Programmatic close via `ForToastRef.dismiss()` is also always honored.
   */
  readonly dismissible = input(true, { transform: booleanAttribute });

  /**
   * Direction(s) the user can swipe to dismiss the toast. Pass a
   * single direction (`'right'`) or an array of directions
   * (`['right', 'down']`). `null` (default) disables swipe.
   *
   * The swipe gesture uses pointer events, so it works for both touch
   * and mouse drags. While swipe is enabled the host carries the
   * `touch-action` that leaves the browser only the other axis to pan
   * (`pan-y` for left / right, `pan-x` for up / down, `none` for both), so a
   * finger's swipe is not claimed as a page scroll. While the user is
   * swiping, the host reflects `data-swipe="start" | "move" | "cancel" | "end"`
   * and `data-swipe-direction` plus the CSS custom properties
   * `--for-toast-swipe-movement-x` / `--for-toast-swipe-movement-y` so the
   * consumer can drive a transform-based animation entirely from CSS. Under
   * `prefers-reduced-motion: reduce` the swipe still dismisses past the
   * threshold, but both movement properties stay at `0px`.
   */
  readonly swipeDirection = input<ForToastSwipeDirection>(null);

  /**
   * Pixels of pointer travel along the active swipe direction needed
   * to commit a dismissal. Defaults to `50`.
   */
  readonly swipeThreshold = input(50, { transform: numberAttribute });

  /** Emitted when the toast wants to be unmounted. The consumer reacts by removing it from the rendered list. */
  readonly dismiss = output<ForToastCloseReason>();

  /** Fired once on the move that arms the swipe. */
  readonly swipeStart = output<SwipeEventDetail>();
  /** Fired on every pointer move while the swipe is active. */
  readonly swipeMove = output<SwipeEventDetail>();
  /** Fired on pointer-up after the threshold is crossed (immediately followed by `(dismiss)`). */
  readonly swipeEnd = output<SwipeEventDetail>();
  /** Fired on pointer-up before the threshold, or on `pointercancel`. */
  readonly swipeCancel = output<SwipeEventDetail>();

  readonly #pause: PauseController<'hover' | 'focus' | 'visibility'>;
  readonly paused: Signal<boolean>;

  readonly #swipeState = signal<SwipeState | null>(null);
  readonly #swipeActiveDirection = signal<SwipeDirection | null>(null);
  readonly #swipeMovementX = signal(0);
  readonly #swipeMovementY = signal(0);
  readonly #motion = injectSwipeMotion();
  #swipeArming = false;
  readonly #namespacer = inject(CssVarNamespacer);
  readonly #swipeMovementXVar = this.#namespacer.namespace('--for-toast-swipe-movement-x');
  readonly #swipeMovementYVar = this.#namespacer.namespace('--for-toast-swipe-movement-y');

  private readonly swipeState = this.#swipeState.asReadonly();
  private readonly swipeActiveDirection = this.#swipeActiveDirection.asReadonly();
  private readonly swipeMovementX = computed(() => this.#motion.follow(this.#swipeMovementX()));
  private readonly swipeMovementY = computed(() => this.#motion.follow(this.#swipeMovementY()));

  readonly #normalizedSwipeDirections = computed<readonly SwipeDirection[]>(() => {
    // A non-dismissible toast forbids user-initiated dismissal of any kind —
    // swipe is exactly that, so disable it regardless of the input.
    if (!this.dismissible()) {
      return [];
    }
    const raw = this.swipeDirection();
    if (raw === null || raw === undefined) {
      return [];
    }
    if (typeof raw === 'string') {
      return [raw];
    }
    return raw;
  });

  readonly #hostScrolls = injectHostScrollAxes(this.#host.nativeElement);

  /** `touch-action` for the host: free the axis no swipe direction uses, and any axis it scrolls on. */
  private readonly touchAction = computed(() =>
    swipeTouchAction(this.#normalizedSwipeDirections(), this.#hostScrolls()),
  );

  readonly #labels = signal<readonly ForToastTextHandle[]>([]);
  readonly #descriptions = signal<readonly ForToastTextHandle[]>([]);
  readonly #actions = signal<readonly ForToastActionHandle[]>([]);
  readonly labelledBy = hostLabelledBy(
    () =>
      this.#labels()
        .map((h) => h.id)
        .join(' ') || null,
  );
  readonly describedBy = hostDescribedBy(
    () =>
      this.#descriptions()
        .map((h) => h.id)
        .join(' ') || null,
  );

  /**
   * `true` when at least one registered `[forToastAction]` carries a
   * non-empty `altText` — the WCAG 2.2.1 recovery hint the visible DOM does
   * not contain, so the toast must voice it through `LiveAnnouncer`.
   */
  readonly #hasActionAltText = computed(() =>
    this.#actions().some((a) => a.altText().trim() !== ''),
  );

  readonly #hostIsLiveRegion = linkedSignal<boolean, boolean>({
    source: () => this.variant() === 'error' && !this.#hasActionAltText(),
    computation: (bareError, previous) => bareError && (previous?.value ?? true),
  });

  /**
   * The synthesized announcement, composed reactively from the registered
   * title / description text and action `altText` signals (never re-read from
   * the DOM). Recomputes when any of those change — late-bound `altText` or a
   * `ref.update()` text change flows through here, so the announcement effect
   * re-fires on the edge instead of only once on first render.
   */
  readonly #announcement = computed(() => {
    const titles = this.#labels()
      .map((h) => h.text().trim())
      .filter(Boolean);
    const descriptions = this.#descriptions()
      .map((h) => h.text().trim())
      .filter(Boolean);
    const altTexts = this.#actions()
      .map((a) => a.altText().trim())
      .filter(Boolean);
    return [...titles, ...descriptions, ...altTexts].join('. ');
  });

  private readonly computedRole = computed(() => (this.variant() === 'error' ? 'alert' : 'status'));
  private readonly ariaLive = computed(() => (this.#hostIsLiveRegion() ? 'assertive' : 'off'));

  // Timer state — kept off the reactive graph because pause/resume are
  // imperative and we don't want to trip change detection on every tick.
  #timerHandle: ReturnType<typeof setTimeout> | null = null;
  #timerEndsAt = 0;
  #remainingMs = 0;

  constructor() {
    // Multi-reason pause: pointer hover, focus, and page visibility each
    // pause/resume independently. The remaining-ms capture/reschedule is
    // layered on the `paused` transition via `onChange`, keeping the timer off
    // the reactive graph (pause/resume are imperative, so a tick must not trip
    // change detection). The shared controller wires the page-visibility source
    // and tears its subscription down with this injector.
    this.#pause = injectPauseController<'hover' | 'focus' | 'visibility'>({
      onChange: (paused) => this.#onPausedChange(paused),
    });
    this.paused = this.#pause.paused;

    // Start (or reset) the auto-dismiss timer whenever `duration` /
    // `dismissible` / `restartToken` changes. Pause / resume are handled
    // imperatively in `#onPausedChange`, so we read `paused()` via
    // `untracked()` here — otherwise the effect would re-run on hover and
    // clobber the in-flight remaining-ms capture.
    effect(() => {
      const ms = this.duration();
      const dismissible = this.dismissible();
      this.restartToken();
      const paused = untracked(this.paused);
      this.#cancelTimer();
      this.#remainingMs = ms;
      const started = ms > 0 && dismissible;
      if (started && !paused) {
        this.#scheduleTimer();
      }
    });
    this.#destroyRef.onDestroy(() => this.#cancelTimer());

    // Route the synthesized announcement through LiveAnnouncer's pre-existing
    // region reactively, so a late-bound `altText` and `ref.update()` text
    // changes are announced — not only the value present on first render. A
    // live region must already exist before its content changes to announce
    // reliably, and a toast is inserted with content already present, so every
    // variant routes here except a bare error, whose `role="alert"` host is the
    // one live role read reliably on insertion (see `#hostIsLiveRegion`). A
    // guard against re-announcing identical text keeps an unrelated re-render
    // from re-reading the same message. Pure side effect (an imperative
    // `LiveAnnouncer` write), so `effect()` is the correct primitive here.
    let lastAnnounced: string | null = null;
    effect(() => {
      if (this.#hostIsLiveRegion()) {
        lastAnnounced = null;
        return;
      }
      const message = this.#announcement();
      const politeness = this.variant() === 'error' ? 'assertive' : 'polite';
      const key = `${politeness}:${message}`;
      if (!message || key === lastAnnounced) {
        return;
      }
      lastAnnounced = key;
      this.#announcer.announce(message, politeness);
    });

    const detachSwipe = attachSwipeDismiss({
      element: this.#host.nativeElement,
      getDirections: () => this.#normalizedSwipeDirections(),
      getThreshold: () => this.swipeThreshold(),
      onSwipeStart: (detail) => {
        this.#swipeActiveDirection.set(detail.direction);
        this.#swipeState.set('start');
        this.#swipeArming = true;
        this.#swipeMovementX.set(detail.delta.x);
        this.#swipeMovementY.set(detail.delta.y);
        this.swipeStart.emit(detail);
      },
      onSwipeMove: (detail) => {
        if (this.#swipeArming) {
          this.#swipeArming = false;
        } else {
          this.#swipeState.set('move');
        }
        this.#swipeMovementX.set(detail.delta.x);
        this.#swipeMovementY.set(detail.delta.y);
        this.swipeMove.emit(detail);
      },
      onSwipeCancel: (detail) => {
        this.#swipeArming = false;
        this.#swipeState.set('cancel');
        // Movement vars stay at the released delta so the consumer's CSS
        // transition can spring them back to zero on its own timeline. The
        // parked `data-swipe="cancel"` is cleared on the next `pointerdown`
        // (see `onPointerDown`) so it never lingers into an unrelated gesture.
        this.swipeCancel.emit(detail);
      },
      onSwipeEnd: (detail) => {
        this.#swipeArming = false;
        this.#swipeState.set('end');
        this.#swipeMovementX.set(detail.delta.x);
        this.#swipeMovementY.set(detail.delta.y);
        this.#paintSwipeEnd(detail);
        this.swipeEnd.emit(detail);
        this.requestClose('swipe');
      },
    });
    this.#destroyRef.onDestroy(detachSwipe);
  }

  private registerLabel(handle: ForToastTextHandle): void {
    this.#labels.update((arr) => (arr.includes(handle) ? arr : [...arr, handle]));
  }

  private unregisterLabel(handle: ForToastTextHandle): void {
    this.#labels.update((arr) => arr.filter((h) => h !== handle));
  }

  private registerDescription(handle: ForToastTextHandle): void {
    this.#descriptions.update((arr) => (arr.includes(handle) ? arr : [...arr, handle]));
  }

  private unregisterDescription(handle: ForToastTextHandle): void {
    this.#descriptions.update((arr) => arr.filter((h) => h !== handle));
  }

  private registerAction(handle: ForToastActionHandle): void {
    this.#actions.update((arr) => (arr.includes(handle) ? arr : [...arr, handle]));
  }

  private unregisterAction(handle: ForToastActionHandle): void {
    this.#actions.update((arr) => arr.filter((h) => h !== handle));
  }

  requestClose(reason: ForToastCloseReason): void {
    if (!this.dismissible() && reason !== 'action' && reason !== 'programmatic') {
      return;
    }
    this.#cancelTimer();
    this.dismiss.emit(reason);
  }

  /**
   * Clear a parked swipe-cancel state at the start of the next pointer
   * interaction. After a cancel the host keeps `data-swipe="cancel"` and the
   * released movement vars so the consumer's CSS can spring the toast back; a
   * fresh `pointerdown` is the terminal reset that returns the host to a clean
   * slate (no stale `data-swipe`, zeroed movement vars) before a new gesture
   * arms. A re-armed swipe overwrites the state anyway, so this only matters
   * for the parked-after-cancel window.
   */
  private onPointerDown(): void {
    if (this.#swipeState() === 'cancel') {
      this.#resetSwipeState();
    }
  }

  #paintSwipeEnd({ delta }: SwipeEventDetail): void {
    const host = this.#host.nativeElement;
    host.setAttribute('data-swipe', 'end');
    host.style.setProperty(this.#swipeMovementXVar, `${this.#motion.follow(delta.x)}px`);
    host.style.setProperty(this.#swipeMovementYVar, `${this.#motion.follow(delta.y)}px`);
  }

  #resetSwipeState(): void {
    this.#swipeState.set(null);
    this.#swipeActiveDirection.set(null);
    this.#swipeMovementX.set(0);
    this.#swipeMovementY.set(0);
  }

  private onPause(reason: 'hover' | 'focus'): void {
    this.#pause.apply(reason);
  }

  private onResume(reason: 'hover' | 'focus'): void {
    this.#pause.release(reason);
  }

  private onMaybeResumeFocus(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && this.#host.nativeElement.contains(next)) {
      return;
    }
    this.onResume('focus');
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || isImeComposing(event) || !this.dismissible()) {
      return;
    }
    cancelDefault(event);
    event.stopPropagation();
    this.requestClose('escape');
  }

  #onPausedChange(paused: boolean): void {
    if (paused) {
      // Pause: capture remaining time and cancel the running timer.
      if (this.#timerHandle !== null) {
        this.#remainingMs = Math.max(1, this.#timerEndsAt - Date.now());
        this.#cancelTimer();
      }
    } else if (this.duration() > 0 && this.dismissible() && this.#remainingMs > 0) {
      this.#scheduleTimer();
    }
  }

  #scheduleTimer(): void {
    this.#cancelTimer();
    if (!this.#isBrowser) {
      return;
    }
    this.#timerEndsAt = Date.now() + this.#remainingMs;
    this.#timerHandle = setTimeout(() => {
      this.#timerHandle = null;
      this.requestClose('auto');
    }, this.#remainingMs);
  }

  #cancelTimer(): void {
    if (this.#timerHandle !== null) {
      clearTimeout(this.#timerHandle);
      this.#timerHandle = null;
    }
  }
}
