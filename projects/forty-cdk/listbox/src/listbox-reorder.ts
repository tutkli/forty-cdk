import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  computed,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  PLATFORM_ID,
  signal,
} from '@angular/core';

import {
  arbitrateLiftPress,
  cancelDefault,
  consumeUnmappedLiftedKey,
  clampDragIndex,
  type DragAnnouncedPosition,
  DragAnnouncer,
  resolveDropTarget,
  isDragLiftKey,
  resolveLiftedDragControl,
  createKeyboardDragMediator,
  createPointerDragSession,
  findOwningHandle,
  focusWhenMounted,
  type FocusWhenMountedRef,
  type PointerDragSession,
  PreviewController,
  LiveAnnouncer,
  type WritingDirection,
  isHistoryChord,
  stepDragTarget,
} from 'forty-cdk/core';
import {
  injectListboxContext,
  type ForListboxContext,
  type ForListboxOptionHandle,
} from './listbox-context';
import { FOR_DRAG_DROP_DEFAULTS, FOR_LISTBOX_DEFAULTS } from 'forty-cdk/defaults';

const POINTER_ARM_THRESHOLD_PX = 5;

type ReorderMode = 'idle' | 'keyboard' | 'pointer';

type ReorderAction = 'cancel' | 'commit' | 'next' | 'prev' | 'first' | 'last';

/** Payload of `optionReorder`: the lifted option's previous and new index, both 0-based. */
export interface ForListboxReorderEvent {
  /** The lifted option's index before the move, in DOM (rendered) order. */
  readonly from: number;
  /** The option's index after the move — pass to `moveItemInArray(items, from, to)`. */
  readonly to: number;
}

/**
 * Resolves a lifted-drag keydown to a reorder action. `Escape` / `Tab` cancel and
 * `Space` / `Enter` commit (shared with the tree coordinator); arrow keys step the target
 * linearly in DOM order (both axes, so a wrapping chip grid reorders by either pair), and
 * `Home` / `End` jump to the ends. Honors writing direction for the horizontal arrows.
 */
function resolveReorderAction(event: KeyboardEvent, dir: WritingDirection): ReorderAction | null {
  const control = resolveLiftedDragControl(event);
  if (control) {
    return control;
  }
  if (isHistoryChord(event)) {
    return null;
  }
  const isRtl = dir === 'rtl';
  switch (event.key) {
    case 'ArrowDown':
      return 'next';
    case 'ArrowUp':
      return 'prev';
    case 'ArrowRight':
      return isRtl ? 'prev' : 'next';
    case 'ArrowLeft':
      return isRtl ? 'next' : 'prev';
    case 'Home':
      return 'first';
    case 'End':
      return 'last';
    default:
      return null;
  }
}

/**
 * Opt-in **pointer + keyboard reordering** for `ForListbox`, composed onto the same element as
 * `[forListbox]`.
 *
 * `[forDraggable]` cannot stack on a `[forListboxOption]` — both would manage the option's
 * roving tabindex and keyboard, colliding on `tabindex`, on Space / Enter activation, and on the
 * container `orientation` input. This coordinator is the listbox-side analogue of
 * `ForTreeNodeDrag` / `ForTableRowReorder`: it lives on the container, **never touches the
 * option's roving tabindex**, intercepts keys in the capture phase, and owns its own 2D drop
 * geometry — so the listbox keeps full selection + typeahead behavior while becoming sortable.
 *
 * Keyboard: focus an option and press the lift key (`ForDragDropDefaults.liftKey`, `Shift+Enter`
 * by default). While lifted, the arrow keys step the target position (linearly in DOM order, so a
 * wrapping chip grid works with either axis), `Home` / `End` jump to the ends, `Space` / `Enter`
 * drop, `Escape` / `Tab` cancel. Every other key is kept from the options until the lift ends,
 * and Ctrl / Cmd / Alt chords and function keys keep their browser meaning. A press on another
 * option cancels the lift.
 *
 * Pointer: drag an option past a small threshold to reorder; a short press without movement still
 * selects (the post-drag click is suppressed). A floating preview follows the pointer; drop
 * geometry is resolved in 2D, so vertical lists, horizontal lists, and wrapping grids all work
 * without configuring `orientation`.
 *
 * It **never reorders the options itself** (BYO-data): `(optionReorder)` emits the previous / new
 * index on every committed drop; apply `moveItemInArray(items, from, to)` to your own array.
 * Intended for the standard roving-tabindex listbox; a virtualized listbox
 * (`[forListboxVirtualized]` with `[totalCount]` set) is left untouched, since reordering a
 * windowed subset is ill-defined.
 *
 * @example
 * ```html
 * <div forListbox forListboxReorder multiple [(value)]="selected" (optionReorder)="reorder($event)">
 *   @for (tag of tags(); track tag) {
 *     <button type="button" forListboxOption [value]="tag">{{ tag }}</button>
 *   }
 * </div>
 * ```
 */
@Directive({
  selector: '[forListboxReorder]',
  exportAs: 'forListboxReorder',
  host: {
    '[attr.data-dragging]': '_dragging() ? "" : null',
  },
})
export class ForListboxReorder {
  readonly #ctx: ForListboxContext = injectListboxContext('ForListboxReorder');
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #optionsByHost = computed(() => {
    const index = new Map<Node, { option: ForListboxOptionHandle<unknown>; index: number }>();
    this.#ctx.options().forEach((option, i) => index.set(option.host, { option, index: i }));
    return index;
  });
  readonly #document = inject(DOCUMENT);
  readonly #isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly #destroyRef = inject(DestroyRef);
  readonly #defaults = inject(FOR_LISTBOX_DEFAULTS);
  readonly #announce = new DragAnnouncer(inject(LiveAnnouncer), () => ({
    lift: this.#defaults.reorderAnnounceLift,
    move: this.#defaults.reorderAnnounceMove,
    drop: this.#defaults.reorderAnnounceDrop,
    cancel: this.#defaults.reorderAnnounceCancel,
  }));
  readonly #dragDefaults = inject(FOR_DRAG_DROP_DEFAULTS);
  readonly #injector = inject(Injector);
  #pendingFocus: FocusWhenMountedRef | null = null;

  /**
   * Disables reorder interactions while leaving selection / typeahead intact. Named distinctly
   * from the listbox's own `disabled` so the two never share a single `[disabled]` binding on the
   * shared host. The listbox being disabled (its own `disabled` or a surrounding `[forFieldset]`)
   * also disables reorder.
   */
  readonly reorderDisabled = input(false, { transform: booleanAttribute });

  /**
   * Emitted once per committed reorder gesture with the previous / new option index.
   *
   * After a **keyboard** drop made while focus was on the lifted option, focus stays on the
   * option once the next render settles, or lands on the option at `to` when the re-render
   * replaced it. Focus something else inside this handler to keep it; pointer drops never
   * move focus.
   */
  readonly optionReorder = output<ForListboxReorderEvent>();

  private readonly _dragging = signal(false);

  #mode: ReorderMode = 'idle';
  #liftedHost: HTMLElement | null = null;
  #fromIndex = 0;
  #targetIndex = 0;
  #previewController: PreviewController | null = null;
  #pointerSession: PointerDragSession | null = null;

  constructor() {
    createKeyboardDragMediator({
      host: this.#host,
      document: this.#document,
      isBrowser: this.#isBrowser,
      destroyRef: this.#destroyRef,
      isLifted: () => this.#mode === 'keyboard',
      onIdleKeydown: (event) => this.#onIdleKeydown(event),
      onLiftedKeydown: (event) => this.#onLiftedKeydown(event),
      onFocusLeave: () => this.#cancel(),
    });

    if (this.#isBrowser) {
      this.#pointerSession = createPointerDragSession({
        host: this.#host,
        document: this.#document,
        armThreshold: POINTER_ARM_THRESHOLD_PX,
        cancelOnEscape: true,
        capturePointer: true,
        canStart: (event) => this.#canStartPointer(event),
        onLift: (_event, start) => this.#onPointerLift(start),
        onMove: (event) => this.#onPointerMove(event),
        onCommit: (event) => this.#onPointerCommit(event),
        onCancel: () => this.#onPointerCancel(),
      });
      this.#destroyRef.onDestroy(() => {
        this.#pointerSession?.destroy();
        if (this.#mode !== 'idle') {
          this.#clearSession();
        }
      });
    }
  }

  #reorderable(): boolean {
    return (
      !this.reorderDisabled() &&
      !this.#ctx.effectiveDisabled() &&
      this.#ctx.totalCount() === undefined
    );
  }

  #resolveOption(target: EventTarget | null): { host: HTMLElement; index: number } | null {
    const pressed = this.#pressedOption(target);
    return pressed === null || pressed.option.disabled()
      ? null
      : { host: pressed.option.host, index: pressed.index };
  }

  #pressedOption(
    target: EventTarget | null,
  ): { option: ForListboxOptionHandle<unknown>; index: number } | null {
    if (!(target instanceof Node)) {
      return null;
    }
    return (
      findOwningHandle(this.#optionsByHost(), target, this.#host, { includeSelf: true }) ?? null
    );
  }

  #canStartPointer(event: PointerEvent): boolean {
    const free = arbitrateLiftPress({
      keyboardLifted: this.#mode === 'keyboard',
      liftedHost: this.#liftedHost,
      pressedHost: this.#pressedOption(event.target)?.option.host ?? null,
      cancelKeyboardLift: () => this.#cancel(),
    });
    if (!free || !this.#reorderable() || (event.pointerType === 'mouse' && event.button !== 0)) {
      return false;
    }
    const resolved = this.#resolveOption(event.target);
    if (!resolved) {
      return false;
    }
    this.#liftedHost = resolved.host;
    this.#fromIndex = resolved.index;
    return true;
  }

  #onPointerLift(start: { readonly x: number; readonly y: number }): boolean {
    if (this.#liftedHost === null) {
      return false;
    }
    this.#lift(this.#liftedHost, this.#fromIndex, 'pointer', start);
    return true;
  }

  #onPointerMove(event: PointerEvent): void {
    if (this.#mode !== 'pointer') {
      return;
    }
    const point = { x: event.clientX, y: event.clientY };
    this.#previewController?.moveTo(point);
    this.#setTarget(this.#resolvePointerTarget(point), 'polite');
  }

  #onPointerCommit(event: PointerEvent): void {
    if (this.#mode !== 'pointer') {
      return;
    }
    this.#targetIndex = this.#resolvePointerTarget({ x: event.clientX, y: event.clientY });
    this.#commit();
  }

  #onPointerCancel(): void {
    if (this.#mode !== 'pointer') {
      return;
    }
    this.#cancel();
  }

  #resolvePointerTarget(point: { x: number; y: number }): number {
    const lifted = this.#liftedHost;
    const itemRects = this.#ctx
      .options()
      .filter((option) => option.host !== lifted)
      .map((option) => option.host.getBoundingClientRect());
    const target = resolveDropTarget(point, [
      {
        rect: this.#host.getBoundingClientRect(),
        itemRects,
        orientation: 'mixed',
        dir: this.#ctx.dir(),
      },
    ]);
    return target ? target.index : this.#targetIndex;
  }

  #onIdleKeydown(event: KeyboardEvent): void {
    if (
      this.#mode !== 'idle' ||
      !isDragLiftKey(event, this.#dragDefaults.liftKey) ||
      !this.#reorderable()
    ) {
      return;
    }
    const resolved = this.#resolveOption(event.target);
    if (!resolved) {
      return;
    }
    cancelDefault(event);
    event.stopPropagation();
    this.#lift(resolved.host, resolved.index, 'keyboard');
  }

  #onLiftedKeydown(event: KeyboardEvent): void {
    const action = resolveReorderAction(event, this.#ctx.dir());
    if (action === null) {
      consumeUnmappedLiftedKey(event);
      return;
    }
    cancelDefault(event);
    event.stopPropagation();
    switch (action) {
      case 'cancel':
        this.#cancel();
        return;
      case 'commit':
        this.#commit();
        return;
      case 'next':
        this.#setTarget(this.#targetIndex + 1, 'polite');
        return;
      case 'prev':
        this.#setTarget(this.#targetIndex - 1, 'polite');
        return;
      case 'first':
        this.#setTarget(0, 'polite');
        return;
      case 'last':
        this.#setTarget(this.#ctx.options().length - 1, 'polite');
        return;
    }
  }

  #lift(
    host: HTMLElement,
    index: number,
    mode: 'keyboard' | 'pointer',
    point?: { x: number; y: number },
  ): void {
    this.#pendingFocus?.cancel();
    this.#pendingFocus = null;
    this.#mode = mode;
    this.#liftedHost = host;
    this.#fromIndex = index;
    this.#targetIndex = index;
    host.setAttribute('data-dragging', '');
    this._dragging.set(true);

    if (mode === 'pointer' && point) {
      this.#previewController = new PreviewController({
        source: host,
        point,
        preview: null,
        doc: this.#document,
        boundary: null,
        lockAxis: () => null,
      });
    }

    this.#announce.lift({ host }, this.#position(index, this.#ctx.options().length));
  }

  #setTarget(to: number, politeness: 'polite' | 'assertive'): void {
    const total = this.#ctx.options().length;
    const next = stepDragTarget(this.#targetIndex, to, total);
    if (next === null) {
      return;
    }
    this.#targetIndex = next;
    this.#announce.move({ host: this.#liftedHost }, this.#position(next, total), politeness);
  }

  #position(index: number, total: number): DragAnnouncedPosition {
    return { index, total, list: this.#host, source: this.#host };
  }

  #commit(): void {
    if (this.#mode === 'idle' || this.#liftedHost === null) {
      return;
    }
    const total = this.#ctx.options().length;
    const to = clampDragIndex(this.#targetIndex, total);
    const from = this.#fromIndex;
    const host = this.#liftedHost;
    const lifted = this.#mode === 'keyboard' ? host : null;
    this.#clearSession();
    if (lifted !== null) {
      this.#followDroppedOption(lifted, to);
    }
    this.optionReorder.emit({ from, to });
    this.#announce.drop({ host }, this.#position(to, total));
  }

  #followDroppedOption(from: HTMLElement, to: number): void {
    this.#pendingFocus = focusWhenMounted({
      injector: this.#injector,
      document: this.#document,
      from,
      target: (origin) => (origin.isConnected ? origin : (this.#ctx.options()[to]?.host ?? null)),
      release: () => {
        this.#pendingFocus = null;
      },
    });
  }

  #cancel(): void {
    if (this.#mode === 'idle') {
      return;
    }
    const host = this.#liftedHost;
    this.#clearSession();
    this.#announce.cancel({ host });
  }

  #clearSession(): void {
    this.#liftedHost?.removeAttribute('data-dragging');
    this.#mode = 'idle';
    this.#liftedHost = null;
    this.#fromIndex = 0;
    this.#targetIndex = 0;
    this.#previewController?.destroy();
    this.#previewController = null;
    this._dragging.set(false);
  }
}
