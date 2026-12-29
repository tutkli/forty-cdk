import { isPlatformBrowser } from '@angular/common';
import {
  computed,
  DestroyRef,
  DOCUMENT,
  inject,
  Injector,
  PLATFORM_ID,
  type Signal,
  signal,
} from '@angular/core';

import {
  arbitrateLiftPress,
  cancelDefault,
  consumeUnmappedLiftedKey,
  createDragPreview,
  createKeyboardDragMediator,
  createPointerDragSession,
  dragAnnouncementLabel,
  dragHandleTouchAction,
  type DragPreview,
  focusWhenMounted,
  type FocusWhenMountedRef,
  isDragLiftKey,
  isHistoryChord,
  isUnset,
  LiveAnnouncer,
  PreviewController,
  resolveLiftedDragControl,
} from 'forty-cdk/core';
import { FOR_DRAG_DROP_DEFAULTS } from 'forty-cdk/defaults';

import { encloses } from '../host/around';
import { host } from '../host/host';
import type { Items } from '../items/items';

const ARM_DISTANCE_PX = 5;

/**
 * A point of the window, in CSS pixels.
 *
 * @experimental It can change in any version.
 */
export interface DragPoint {
  readonly x: number;
  readonly y: number;
}

/**
 * A mounted item that the lifted one can be dropped beside.
 *
 * @experimental It can change in any version.
 */
export interface DragRow<T> {
  /** The value of the item. */
  readonly value: T;
  /** Where its element is in the window now. */
  readonly rect: DOMRect;
}

/**
 * What the user does with the lifted item:
 *
 * - `lift`: takes it. `at` is the number of rows before it.
 * - `key`: presses a key other than the ones that drop and cancel.
 * - `point`: has the pointer at `to`, after pressing at `from`.
 * - `stay`: drops it where it is. The rows can be others than in the last gesture.
 *
 * @experimental It can change in any version.
 */
export type DragGesture =
  | { readonly type: 'lift'; readonly at: number }
  | { readonly type: 'key'; readonly event: KeyboardEvent }
  | { readonly type: 'point'; readonly from: DragPoint; readonly to: DragPoint }
  | { readonly type: 'stay' };

/**
 * An item being dragged and where it would be dropped.
 *
 * @experimental It can change in any version.
 */
export interface Dragged<T, P> {
  /** The value of the lifted item. */
  readonly item: T;
  /** Where it would be dropped now. */
  readonly target: P;
  /** Whether it can be dropped there. */
  readonly accepted: boolean;
}

/**
 * What a screen reader says of a drag. `name` is the one of the lifted item.
 *
 * @experimental It can change in any version.
 */
export interface DragAnnouncements<P> {
  /** It was lifted. */
  lift(name: string): string;
  /** The keyboard moved it to `target`. */
  move(name: string, target: P): string;
  /** It was dropped at `target`. */
  drop(name: string, target: P): string;
  /** The drag ended without a drop. */
  cancel(name: string): string;
  /** It cannot be dropped where it is. */
  refuse(name: string): string;
}

/**
 * How the items of a list are dragged. `P` is a place to drop at, of any shape the list needs.
 *
 * @experimental It can change in any version.
 */
export interface DragOptions<T, P> {
  /**
   * Where `item` goes with this gesture. `rows` are in the order of the list, and `target` is where it
   * was, or `null` when it has just been lifted. Return `null` for a key that does not move it.
   */
  readonly aim: (
    rows: readonly DragRow<T>[],
    gesture: DragGesture,
    item: T,
    target: P | null,
  ) => P | null;
  /** The item was dropped at an accepted place. The list does not change on its own. */
  readonly onDrop: (item: T, target: P) => void;
  /** What is announced. */
  readonly announce: DragAnnouncements<P>;
  /** Whether items can be dragged now. */
  readonly when?: () => boolean;
  /** Whether this item can be dragged. Asked only when the user tries. */
  readonly canLift?: (item: T) => boolean;
  /** Whether `item` can be dropped at `target`. Asked after each gesture. */
  readonly accepts?: (item: T, target: P) => boolean;
  /**
   * Whether `value` is one of the rows while `item` is lifted. Default: every value but `item`. Say no
   * to what moves along with the item and to what is hidden.
   */
  readonly isRow?: (value: T, item: T) => boolean;
  /** Called when an item is lifted, before the first {@link aim}. */
  readonly onLift?: (item: T) => void;
  /** Called when the drag ends, before {@link onDrop}. Not when the list is destroyed. */
  readonly onEnd?: (item: T) => void;
  /** What announcements call the item. Default: the accessible text of its element. */
  readonly name?: (item: T) => string;
  /** The parts inside `element` that the copy under the pointer goes without. */
  readonly omit?: (element: HTMLElement) => readonly HTMLElement[];
  /**
   * Index the user goes to after a drop when they were on the item, or `-1` while it is not mounted.
   * Default: the one of the item.
   */
  readonly landsAt?: (item: T, target: P) => number;
}

/**
 * The drag of a list, for its handles and for what shows it.
 *
 * @experimental It can change in any version.
 */
export interface Drag<T, P> {
  /** What is being dragged, or `null`. */
  readonly current: Signal<Dragged<T, P> | null>;
}

/**
 * How a handle is bound.
 *
 * @experimental It can change in any version.
 */
export interface DragHandle {
  /** What to bind to `[style.touch-action]`, so that a finger on the handle does not scroll. */
  readonly handleTouchAction: Signal<'none' | null>;
}

interface Pressed {
  readonly index: number;
  readonly element: HTMLElement;
}

class ListDrag<T, P> implements Drag<T, P> {
  readonly #document = inject(DOCUMENT);
  readonly #injector = inject(Injector);
  readonly #announcer = inject(LiveAnnouncer);
  readonly #dragDefaults = inject(FOR_DRAG_DROP_DEFAULTS);
  readonly #announce: DragAnnouncements<P>;
  readonly #current = signal<Dragged<T, P> | null>(null);
  readonly current = this.#current.asReadonly();
  readonly handles = new Set<HTMLElement>();
  readonly isOn = computed(() => (this.options.when?.() ?? true) && !this.list.disabled());

  #byKeyboard = false;
  #lifted: HTMLElement | null = null;
  #pressed: HTMLElement | null = null;
  #from: DragPoint = { x: 0, y: 0 };
  #name = '';
  #preview: PreviewController | null = null;
  #pendingFocus: FocusWhenMountedRef | null = null;

  constructor(
    private readonly list: Items<T>,
    private readonly options: DragOptions<T, P>,
  ) {
    this.#announce = options.announce;
    if (!isPlatformBrowser(inject(PLATFORM_ID))) {
      return;
    }
    const { element } = host();
    const destroyRef = inject(DestroyRef);
    createKeyboardDragMediator({
      host: element,
      document: this.#document,
      isBrowser: true,
      destroyRef,
      isLifted: () => this.#byKeyboard,
      onIdleKeydown: (event) => this.#onIdleKeydown(event),
      onLiftedKeydown: (event) => this.#onLiftedKeydown(event),
      onFocusLeave: () => this.#cancel(),
    });
    const session = createPointerDragSession({
      host: element,
      document: this.#document,
      armThreshold: ARM_DISTANCE_PX,
      cancelOnEscape: true,
      capturePointer: true,
      canStart: (event) => this.#canStart(event),
      onLift: (_event, start) => this.#onPointerLift(start),
      onMove: (event) => this.#onPointerMove(event),
      onCommit: (event) => this.#drop(this.#pointAt(event)),
      onCancel: () => this.#cancel(),
    });
    destroyRef.onDestroy(() => {
      session.destroy();
      this.#clear();
    });
  }

  #onIdleKeydown(event: KeyboardEvent): void {
    if (this.#lifted || !isDragLiftKey(event, this.#dragDefaults.liftKey) || !this.isOn()) {
      return;
    }
    const pressed = this.#liftable(this.list.keyedAt(event));
    if (pressed && this.#lift(pressed)) {
      this.#byKeyboard = true;
      cancelDefault(event);
      event.stopPropagation();
    }
  }

  #onLiftedKeydown(event: KeyboardEvent): void {
    const control = resolveLiftedDragControl(event);
    const moves = !control && !isHistoryChord(event) && this.#aim({ type: 'key', event });
    if (!control && !moves) {
      consumeUnmappedLiftedKey(event);
      return;
    }
    cancelDefault(event);
    event.stopPropagation();
    if (control === 'cancel') {
      this.#cancel();
    } else if (control === 'commit') {
      this.#drop({ type: 'stay' });
    } else {
      const { target, accepted } = this.#current()!;
      const { move, refuse } = this.#announce;
      this.#announcer.announce(accepted ? move(this.#name, target) : refuse(this.#name), 'polite');
    }
  }

  #canStart(event: PointerEvent): boolean {
    const index = this.list.indexAt(event);
    const isFree = arbitrateLiftPress({
      keyboardLifted: this.#byKeyboard,
      liftedHost: this.#lifted,
      pressedHost: this.list.hostAt(index)?.element ?? null,
      cancelKeyboardLift: () => this.#cancel(),
    });
    if (!isFree || !this.isOn() || (event.pointerType === 'mouse' && event.button !== 0)) {
      return false;
    }
    const handles = [...this.handles].filter((handle) => this.list.indexAt(handle) === index);
    if (handles.length > 0 && !handles.some((handle) => encloses(handle, event))) {
      return false;
    }
    this.#pressed = this.#liftable(index)?.element ?? null;
    return this.#pressed !== null;
  }

  #onPointerLift(start: DragPoint): boolean {
    const element = this.#pressed;
    const index = this.list.indexAt(element);
    if (!element || this.list.hostAt(index)?.element !== element) {
      return false;
    }
    this.#from = start;
    return this.#lift({ index, element }, start);
  }

  #onPointerMove(event: PointerEvent): void {
    const gesture = this.#pointAt(event);
    this.#aim(gesture);
    this.#preview?.moveTo(gesture.to);
  }

  #pointAt({ clientX: x, clientY: y }: PointerEvent): DragGesture & { readonly type: 'point' } {
    return { type: 'point', from: this.#from, to: { x, y } };
  }

  /** The item at `index`, when it is mounted and can be dragged. */
  #liftable(index: number): Pressed | null {
    const entry = this.list.entries()[index];
    const element = this.list.hostAt(index)?.element;
    if (!entry || entry.disabled || isUnset(entry.value)) {
      return null;
    }
    const isAllowed = this.options.canLift?.(entry.value as T) ?? true;
    return isAllowed && element ? { index, element } : null;
  }

  #lift({ index, element }: Pressed, point?: DragPoint): boolean {
    const item = this.list.entries()[index]!.value as T;
    const { name, onEnd, onLift } = this.options;
    this.#pendingFocus?.cancel();
    this.#pendingFocus = null;
    this.#name = name?.(item) ?? dragAnnouncementLabel(element);
    onLift?.(item);
    const at = this.#rows(item, index).length;
    if (!this.#aim({ type: 'lift', at }, item)) {
      onEnd?.(item);
      return false;
    }
    this.#lifted = element;
    if (point) {
      this.#preview = new PreviewController({
        source: element,
        point,
        preview: this.#copyOf(element),
        doc: this.#document,
        boundary: null,
        lockAxis: () => null,
      });
    }
    this.#announcer.announce(this.#announce.lift(this.#name), 'assertive');
    return true;
  }

  #copyOf(element: HTMLElement): DragPreview {
    const omit = this.options.omit ?? (() => []);
    const hidden = omit(element).map(({ style }) => ({
      style,
      value: style.getPropertyValue('display'),
      priority: style.getPropertyPriority('display'),
    }));
    hidden.forEach(({ style }) => style.setProperty('display', 'none', 'important'));
    const preview = createDragPreview(element, this.#document);
    hidden.forEach(({ style, value, priority }) => style.setProperty('display', value, priority));
    if (preview.element) {
      omit(preview.element).forEach((part) => part.remove());
    }
    return preview;
  }

  /** The rows of the list, or only the ones before `end`. */
  #rows(item: T, end?: number): DragRow<T>[] {
    const { isRow = (value, lifted) => value !== lifted } = this.options;
    return this.list
      .entries()
      .slice(0, end)
      .flatMap(({ value }, index) => {
        const element = this.list.hostAt(index)?.element;
        return !element || isUnset(value) || !isRow(value as T, item)
          ? []
          : [{ value: value as T, rect: element.getBoundingClientRect() }];
      });
  }

  /** Moves the lifted item, and returns whether the gesture moves it. */
  #aim(gesture: DragGesture, lifted?: T): boolean {
    const dragged = this.#current();
    const item = dragged ? dragged.item : (lifted as T);
    const { accepts, aim } = this.options;
    const target = aim(this.#rows(item), gesture, item, dragged?.target ?? null);
    if (target === null) {
      return false;
    }
    this.#current.set({ item, target, accepted: accepts?.(item, target) ?? true });
    return true;
  }

  #drop(gesture: DragGesture): void {
    this.#aim(gesture);
    const dragged = this.#current();
    const element = this.#lifted;
    if (!dragged || !element) {
      return;
    }
    const { item, target, accepted } = dragged;
    const { onDrop, onEnd } = this.options;
    const name = this.#name;
    onEnd?.(item);
    if (accepted) {
      this.#follow(element, item, target);
    }
    this.#clear();
    if (accepted) {
      onDrop(item, target);
    }
    const { drop, refuse } = this.#announce;
    this.#announcer.announce(accepted ? drop(name, target) : refuse(name), 'assertive');
  }

  #follow(from: HTMLElement, item: T, target: P): void {
    const { landsAt = (dropped) => this.list.indexOf(dropped) } = this.options;
    this.#pendingFocus = focusWhenMounted({
      injector: this.#injector,
      document: this.#document,
      from,
      target: () => this.list.hostAt(landsAt(item, target))?.element ?? null,
      release: () => {
        this.#pendingFocus = null;
      },
    });
  }

  #cancel(): void {
    const dragged = this.#current();
    if (!dragged) {
      return;
    }
    const name = this.#name;
    this.options.onEnd?.(dragged.item);
    this.#clear();
    this.#announcer.announce(this.#announce.cancel(name), 'assertive');
  }

  #clear(): void {
    this.#byKeyboard = false;
    this.#lifted = null;
    this.#pressed = null;
    this.#name = '';
    this.#preview?.destroy();
    this.#preview = null;
    this.#current.set(null);
  }
}

/**
 * Lets the user move the items of `list` from the element, with the pointer or with the keyboard.
 *
 * The lift key, `Shift+Enter` unless `provideForDragDropDefaults()` says otherwise, takes the item the
 * user is on. Then `Space` and `Enter` drop it, `Escape` and `Tab` cancel, and the other keys go to
 * `aim` and not to the items. With the pointer, an item is dragged from any point of it, or only from
 * its handles when it has some, and a copy of it follows the pointer.
 *
 * Apply it to the element that contains the items. It works on mounted items only.
 *
 * @experimental It can change in any version.
 */
export function drag<T, P>(list: Items<T>, options: DragOptions<T, P>): Drag<T, P> {
  return new ListDrag(list, options);
}

/**
 * Makes the element a handle: the item around it is then dragged with the pointer only from its
 * handles. The keyboard does not need one. `disabled` says whether its item cannot be dragged.
 *
 * @experimental It can change in any version.
 */
export function dragHandle<T, P>(
  dragged: Drag<T, P>,
  disabled: () => boolean = () => false,
): DragHandle {
  const { handles, isOn } = dragged as ListDrag<T, P>;
  const { element } = host();
  handles.add(element);
  inject(DestroyRef).onDestroy(() => handles.delete(element));
  const handleTouchAction = computed(() => dragHandleTouchAction(isOn() && !disabled()));
  return { handleTouchAction };
}
