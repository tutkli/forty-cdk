import {
  booleanAttribute,
  computed,
  contentChildren,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  type EmbeddedViewRef,
  inject,
  input,
  output,
  PLATFORM_ID,
  signal,
  ViewContainerRef,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

import {
  assertInputBound,
  cancelDefault,
  isImeComposing,
  navigateFromRovingItem,
  registerHandle,
  resolveListNavigation,
  createPointerDragSession,
  type PointerDragSession,
  createTemplatePreview,
  type DragPreview,
  markDragItemHost,
  resolveText,
  unsetInput,
} from 'forty-cdk/core';
import { createPointerHandleGuard, registerWithEnclosingDraggable } from './handle-guard';
import {
  FOR_DRAGGABLE_CONTEXT,
  FOR_DRAGGABLE_LIFT_GUARD,
  injectDropListContext,
  type ForDragEndEvent,
  type ForDragStartEvent,
  type ForDraggableContext,
  type ForDraggableHandle,
} from './drag-drop-context';
import { FOR_DRAG_DROP_DEFAULTS } from 'forty-cdk/defaults';
import { ForDragPreview } from './drag-preview';
import { ForDragPlaceholder } from './drag-placeholder';

const POINTER_ARM_THRESHOLD_PX = 5;

/**
 * Marks an element as a draggable item inside a `[forDropList]`. Handles
 * keyboard and pointer interaction for lift, move, drop, and cancel.
 */
@Directive({
  selector: '[forDraggable]',
  exportAs: 'forDraggable',
  providers: [{ provide: FOR_DRAGGABLE_CONTEXT, useExisting: ForDraggable }],
  host: {
    '[attr.tabindex]': 'tabindex()',
    '[attr.aria-roledescription]': 'roleDescription()',
    '[attr.aria-disabled]': 'ariaDisabled() ? "true" : null',
    '[attr.data-dragging]': "dragging() ? '' : null",
    '[attr.data-disabled]': "effectiveDisabled() ? '' : null",
    '[attr.data-highlighted]': "highlighted() ? '' : null",
    '[style.touch-action]': 'touchAction()',
    '[style.display]': "placeholderActive() ? 'none' : null",
    '(keydown)': 'onKeyDown($event)',
    '(focus)': 'onFocus()',
    '(blur)': 'onBlur()',
  },
})
export class ForDraggable implements ForDraggableContext {
  readonly #list = injectDropListContext('ForDraggable');
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #defaults = inject(FOR_DRAG_DROP_DEFAULTS);
  readonly #destroyRef = inject(DestroyRef);
  readonly #isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly #document = inject(DOCUMENT);
  readonly #vcr = inject(ViewContainerRef);
  readonly #liftGuard = inject(FOR_DRAGGABLE_LIFT_GUARD, { optional: true });
  private readonly previewTpls = contentChildren(ForDragPreview, { descendants: true });
  private readonly placeholderTpls = contentChildren(ForDragPlaceholder, { descendants: true });
  #placeholderView: EmbeddedViewRef<unknown> | null = null;

  /** `true` while a pointer-drag placeholder template occupies this item's slot (host hidden). */
  private readonly placeholderActive = signal(false);

  #pointerDragging = false;
  #pointerSession: PointerDragSession | null = null;

  /**
   * Data payload handed back in the `dragDrop` event when this item is dropped. Mandatory — an
   * item with no binding throws in dev mode.
   */
  readonly dragData = input(unsetInput<unknown>());

  /**
   * When true, this item cannot be lifted. The item remains focusable, and where a roving
   * delegate governs the list's tab order (`FOR_DROP_LIST_ROVING_DELEGATE`, e.g. a
   * `[forTableColumnReorder]` header row inside a grid) it can still be the group's single
   * tab stop. It also acts as a hard fence for the `liveSort` placeholder: a sibling being
   * dragged cannot move its placeholder across a pinned item (the committed drop index is
   * unaffected). Turning it on while this item is keyboard-lifted does not end the lift: the
   * lifted keys still move, drop and cancel it.
   */
  readonly dragDisabled = input(false, { transform: booleanAttribute });

  /**
   * The name drag announcements call this item by. When unset or empty the item is named by its
   * `aria-labelledby` / `aria-label`, else by its text with `aria-hidden` content left out.
   */
  readonly textValue = input<string | null>(null);

  /**
   * Emitted when a drag (keyboard or pointer) starts from this item, including one a coordinator
   * composing the list owns (`[forVirtualReorder]`, `[forTableRowReorder]`).
   */
  readonly dragStart = output<ForDragStartEvent>();

  /**
   * Emitted when a drag originating from this item ends (committed or cancelled), including one a
   * coordinator composing the list owns. Not emitted when the item is destroyed mid-drag.
   */
  readonly dragEnd = output<ForDragEndEvent>();

  readonly effectiveDisabled = computed(() => this.dragDisabled() || this.#list.disabled());

  readonly #handleGuard = createPointerHandleGuard(this.effectiveDisabled);

  /**
   * `true` when this item is the draggable the list itself lifted, and therefore the one its
   * `moveLifted` / `drop` / `cancel` act on. A drag a composing coordinator owns does not set it
   * — read `data-dragging` (or the context's `isItemDragging`) for "a drag of this item is live".
   */
  readonly lifted = computed(() => this.#list.isLifted(this.#host.nativeElement));

  /**
   * `true` while a drag of this item is live — the list's own lift, or one owned by a
   * coordinator composing the list (`[forVirtualReorder]`, the virtualized branch of
   * `[forTableRowReorder]`). Reflected as `data-dragging`.
   */
  private readonly dragging = computed(() => this.#list.isItemDragging(this.#host.nativeElement));

  /** `true` when this item is the roving-tabindex active candidate. Reflected as `data-highlighted`. */
  private readonly highlighted = computed(() =>
    this.#list.isItemHighlighted(this.#host.nativeElement),
  );

  /**
   * `aria-roledescription` from the defaults while this item can be lifted; `null` while it
   * cannot, so an item that cannot move keeps the role name of its own element.
   */
  private readonly roleDescription = computed<string | null>(() =>
    this.effectiveDisabled() ? null : resolveText(this.#defaults.itemRoleDescription) || null,
  );

  /**
   * True while this item cannot be lifted, except where a roving delegate governs the host:
   * there the element is a control of the composing widget (a `role="columnheader"` in a
   * column-reorderable grid, which stays sortable, resizable and navigable) and only its lift
   * is disabled, so announcing the host as unavailable would disable the wrong thing.
   * `data-disabled` reflects the state either way.
   */
  private readonly ariaDisabled = computed(
    () => this.effectiveDisabled() && !this.#list.isRovingDelegated(this.#host.nativeElement),
  );

  private readonly tabindex = computed<-1 | 0>(() => {
    const rovingTabindex = this.#list.itemTabindex(this.#host.nativeElement);
    if (rovingTabindex !== null) {
      return rovingTabindex;
    }
    if (this.effectiveDisabled()) {
      return -1;
    }
    return this.#list.isFirstFocusableItem(this.#host.nativeElement) ? 0 : -1;
  });

  private readonly touchAction = this.#handleGuard.touchAction;

  private readonly previewTpl = computed(() =>
    this.previewTpls().find((tpl) =>
      this.#handleGuard.owns(tpl.templateRef.elementRef.nativeElement),
    ),
  );

  private readonly placeholderTpl = computed(() =>
    this.placeholderTpls().find((tpl) =>
      this.#handleGuard.owns(tpl.templateRef.elementRef.nativeElement),
    ),
  );

  constructor() {
    assertInputBound(this.dragData, 'drag-drop', '[forDraggable]', 'dragData');
    registerWithEnclosingDraggable(this.#host.nativeElement, 'ForDraggable');
    markDragItemHost(this.#host.nativeElement);
    const handle: ForDraggableHandle = {
      host: this.#host.nativeElement,
      data: this.dragData,
      disabled: this.effectiveDisabled,
      textValue: this.textValue,
      acceptsPointerStart: (target) => this.#handleGuard.accepts(target),
      emitDragStart: (index) => {
        if (!this.#destroyRef.destroyed) {
          this.dragStart.emit({ source: this.#list, index });
        }
      },
      emitDragEnd: (dropped) => {
        if (!this.#destroyRef.destroyed) {
          this.dragEnd.emit({ dropped });
        }
      },
    };
    registerHandle(
      handle,
      (h) => this.#list.registerItem(h),
      (h) => this.#list.unregisterItem(h),
    );

    if (this.#isBrowser) {
      this.#pointerSession = createPointerDragSession({
        host: this.#host.nativeElement,
        document: this.#document,
        armThreshold: POINTER_ARM_THRESHOLD_PX,
        cancelOnEscape: true,
        capturePointer: true,
        canStart: (event) => this.#handleGuard.canStart(event),
        onLift: (_event, start) => this.#onPointerLift(start),
        onMove: (event) => this.#onPointerMove(event),
        onCommit: () => this.#onPointerCommit(),
        onCancel: () => this.#onPointerCancel(),
      });
      this.#destroyRef.onDestroy(() => {
        if (this.lifted()) {
          this.#list.cancel();
        }
        this.#pointerSession?.destroy();
        this.#clearPlaceholder();
      });
    }
  }

  registerHandle(el: HTMLElement): void {
    this.#handleGuard.register(el);
  }

  unregisterHandle(el: HTMLElement): void {
    this.#handleGuard.unregister(el);
  }

  private handleTouchAction(): 'none' | null {
    return this.#handleGuard.handleTouchAction();
  }

  private registerNestedDraggable(el: HTMLElement): void {
    this.#handleGuard.registerNested(el);
  }

  private unregisterNestedDraggable(el: HTMLElement): void {
    this.#handleGuard.unregisterNested(el);
  }

  #onPointerLift(start: { readonly x: number; readonly y: number }): boolean {
    const preview = this.#buildPreview();
    const index = this.#list.pointerLift(this.#host.nativeElement, start, preview);
    if (index < 0) {
      preview?.destroy();
      return false;
    }
    this.#renderPlaceholder();
    this.#pointerDragging = true;
    return true;
  }

  #onPointerMove(event: PointerEvent): void {
    this.#list.pointerMove({ x: event.clientX, y: event.clientY });
  }

  #onPointerCommit(): void {
    this.#pointerDragging = false;
    try {
      this.#list.drop();
    } finally {
      this.#clearPlaceholder();
    }
  }

  #onPointerCancel(): void {
    if (!this.#pointerDragging) {
      return;
    }
    this.#pointerDragging = false;
    this.#clearPlaceholder();
    this.#list.cancel();
  }

  #buildPreview(): DragPreview | null {
    const preview = this.previewTpl();
    if (!preview || !this.#isBrowser) {
      return null;
    }
    const viewRef = this.#vcr.createEmbeddedView(preview.templateRef);
    viewRef.detectChanges();
    return createTemplatePreview(viewRef.rootNodes, this.#host.nativeElement, this.#document, () =>
      viewRef.destroy(),
    );
  }

  #renderPlaceholder(): void {
    const placeholder = this.placeholderTpl();
    if (!placeholder || !this.#isBrowser) {
      return;
    }
    this.#placeholderView = this.#vcr.createEmbeddedView(placeholder.templateRef);
    this.#placeholderView.detectChanges();
    this.placeholderActive.set(true);
    this.#list.setLivePlaceholder(this.#placeholderView.rootNodes);
  }

  #clearPlaceholder(): void {
    this.#list.setLivePlaceholder(null);
    this.placeholderActive.set(false);
    this.#placeholderView?.destroy();
    this.#placeholderView = null;
  }

  private onFocus(): void {
    if (!this.effectiveDisabled()) {
      this.#list.setActiveItem(this.#host.nativeElement);
    }
  }

  private onBlur(): void {
    if (this.lifted() && !this.#pointerDragging) {
      this.#list.cancel();
    }
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (this.#pointerDragging) {
      return;
    }
    const host = this.#host.nativeElement;
    if (this.lifted()) {
      if (event.key === ' ' || event.key === 'Enter') {
        cancelDefault(event);
        this.#list.drop();
        return;
      }
      if (event.key === 'Escape' && !isImeComposing(event)) {
        cancelDefault(event);
        event.stopPropagation();
        this.#list.cancel();
        return;
      }
      const action = resolveListNavigation(event, {
        orientation: this.#list.orientation(),
        dir: this.#list.dir(),
      });
      if (action) {
        cancelDefault(event);
        this.#list.moveLifted(action);
      }
      return;
    }
    if (event.target !== host) {
      return;
    }
    if (this.effectiveDisabled()) {
      this.#navigate(event);
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      if (this.#liftGuard && !this.#liftGuard.canLiftOnKey(event, host)) {
        return;
      }
      cancelDefault(event);
      this.#list.lift(host);
      return;
    }
    this.#navigate(event);
  }

  #navigate(event: KeyboardEvent): boolean {
    return navigateFromRovingItem(event, {
      groupDisabled: this.#list.disabled(),
      orientation: this.#list.orientation(),
      dir: this.#list.dir(),
      navigate: (action) => this.#list.navigate(this.#host.nativeElement, action),
    });
  }
}
