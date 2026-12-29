import {
  computed,
  Directive,
  type Signal,
  signal,
  untracked,
  type WritableSignal,
} from '@angular/core';

import { composedContains, resolveActiveElement, type WritingDirection } from 'forty-cdk/core';
import {
  AnchoredOverlayPositioningBase,
  type FloatingAlign,
  type FloatingFallbackAxisSideDirection,
  type FloatingSide,
} from 'forty-cdk/core-anchored';

import {
  cause,
  type Host,
  type Items,
  items,
  mayClose,
  popup,
  type PopupPoint,
  type PopupReason,
  writable,
} from 'forty-cdk/kit';
import { startsWork, workOf } from './menu-work';

/**
 * Why a menu closed, as `popup.closedBy()` says it. Besides the reasons of every popup:
 *
 * - `'select'`: an item was chosen.
 * - `'back'`: an arrow went back from it, to the menu above or to the menubar.
 * - `'sibling'`: another submenu of the same menu opened.
 * - `'parent'`: the menu above it closed.
 * - `'empty'`: a context menu opened with no content.
 * - `'programmatic'`: your code closed it with this reason. The library never gives it.
 *
 * @experimental It can change in any version.
 */
export type ForMenuCloseReason =
  PopupReason | 'select' | 'back' | 'sibling' | 'parent' | 'empty' | 'programmatic';

/**
 * What the user can press in a menu. An item of your own gives one as its value to `item()`, in the
 * `options` of the menu that `findMenu()` returns.
 *
 * @experimental It can change in any version.
 */
export interface MenuPiece {
  /**
   * Presses it. The piece closes the menu itself, with `popup.hide('select')`. With `stay`, a piece
   * that can be checked leaves it open.
   */
  press(stay: boolean): void;
  /** Whether `Space` checks it without closing the menu. */
  readonly checkable?: boolean;
}

/**
 * How a menu was opened.
 *
 * @experimental It can change in any version.
 */
export interface MenuOpening {
  /** What the user did, when it was the user. */
  readonly event?: Event;
  /** The element it opens from. */
  readonly trigger?: Host;
  /** The place to put it at, when it is not beside its trigger. */
  readonly point?: PopupPoint;
  /** What had focus inside the trigger, when focus has to go back there. */
  readonly from?: HTMLElement | null;
}

/**
 * Where a trigger wants the menu, over what the menu says.
 *
 * @experimental It can change in any version.
 */
export interface MenuPlacement {
  /** Side of the trigger it goes to. */
  readonly side?: FloatingSide;
  /** Alignment along that side. */
  readonly align?: FloatingAlign;
  /** Gap to the trigger, in pixels. */
  readonly sideOffset?: number;
  /** Displacement along the side, in pixels. */
  readonly alignOffset?: number;
}

const PLACEMENTS = new WeakMap<Host, () => MenuPlacement | null>();

/**
 * Lets a trigger say where the menus it opens go. Call it while the trigger is constructed.
 *
 * @experimental It can change in any version.
 */
export function placesMenu(trigger: Host, placement: () => MenuPlacement | null): void {
  PLACEMENTS.set(trigger, placement);
}

/**
 * What every menu has, and what an item or a trigger of your own works with. For a root of your own,
 * extend one of the library, such as `ForMenu`, and not this class.
 *
 * @experimental It can change in any version.
 */
@Directive()
export abstract class MenuRoot extends AnchoredOverlayPositioningBase {
  /** Whether the menu is shown. */
  abstract readonly open: WritableSignal<boolean>;
  /** Whether focus goes back to the trigger on close. */
  abstract readonly returnFocus: Signal<boolean>;
  /** Accessible name. Default: the trigger. */
  abstract readonly ariaLabel: Signal<string | null>;
  /** Reading direction. */
  abstract readonly dir: Signal<WritingDirection>;
  /** Whether the menu can be opened and used. */
  abstract readonly disabled: Signal<boolean>;
  /** Whether the arrows go on from the other end. */
  abstract readonly loop: Signal<boolean>;
  /** Side of the other axis to try when it fits on neither side of its own. */
  abstract readonly fallbackAxisSideDirection: Signal<FloatingFallbackAxisSideDirection>;
  /** The menu this one opens from. */
  readonly parent: MenuRoot | null = null;

  /** The relation between the trigger and the surface. */
  readonly popup = popup<ForMenuCloseReason>(
    writable(
      () => this.open(),
      (next) => this.#change(next),
    ),
    { primitive: 'kit-menu', owner: '[forMenu]', claimant: 'an anchor' },
  );
  /** The element that opened the menu last, or the one that would open it. */
  readonly trigger = computed<HTMLElement | null>(() => this.popup.trigger()?.element ?? null);
  /** The items, each with what pressing it does. */
  readonly options: Items<MenuPiece> = items<MenuPiece>({
    disabled: () => this.disabled(),
    tabStop: () => false,
  });
  readonly #lit = signal(true);
  #child: MenuRoot | null = null;
  #opensOn: 'first' | 'last' | null = 'first';
  #dim = false;
  #heldFocus = false;

  constructor() {
    super();
    startsWork(this, {
      hovers: { next: null, crossing: false },
      light: (on) => {
        this.#lit.set(on && !this.#dim);
        this.#dim = false;
      },
      initialFocus: () => this.#initialFocus(),
      restoresFocus: () => this.#restoresFocus(),
      inside: () => this.#inside(),
      claim: () => this.#claim(),
      collapse: () => {
        this.#child?.popup.hide('parent');
        this.#child = null;
      },
      across: () => false,
    });
  }

  /** Whether `part` is the item the user is on. */
  isHighlighted(part: Host): boolean {
    return this.#lit() && this.options.hostAt(this.options.at()) === part;
  }

  /**
   * Opens it on an item, or goes to that item when it is already open. With `null`, focus stays
   * where it is.
   */
  enter(target: 'first' | 'last' | null, byPointer: boolean, opening: MenuOpening = {}): void {
    const { event, trigger, point = null, from } = opening;
    const opened = this.open();
    this.#opensOn = target;
    this.#dim = byPointer;
    this.popup.point.set(point);
    this.popup.show(event, trigger, from);
    if (opened) {
      const item = this.#landing();
      if (item !== this.popup.surface()?.element) {
        item?.focus();
      }
    }
  }

  #initialFocus(): HTMLElement | null {
    const stays = !this.#opensOn || this.popup.openedBy()?.type === 'pointerenter';
    if (stays || workOf(this).owner().vetoesOpenFocus()) {
      this.#opensOn = 'first';
      return null;
    }
    return this.#landing();
  }

  #landing(): HTMLElement | null {
    const enabled = this.options.entries().flatMap(({ disabled }, at) => (disabled ? [] : at));
    const at = this.#opensOn === 'last' ? enabled.at(-1) : enabled[0];
    this.#opensOn = 'first';
    return this.options.hostAt(at ?? -1)?.element ?? this.popup.surface()?.element ?? null;
  }

  #restoresFocus(): boolean {
    const reason = this.popup.closedBy() ?? '';
    const untouched = ['hover', 'sibling'].includes(reason) && !this.#heldFocus;
    return (
      reason !== 'parent' &&
      !untouched &&
      !workOf(this).owner().vetoesCloseFocus() &&
      !(reason === 'select' && this.parent) &&
      this.returnFocus()
    );
  }

  #inside(): readonly HTMLElement[] {
    const triggers = this.popup.triggers().map(({ element }) => element);
    const above = this.parent?.popup.surface();
    return [...triggers, ...(above ? [above.element, ...workOf(this.parent!).inside()] : [])];
  }

  #claim(): void {
    const { parent } = this;
    if (parent && parent.#child !== this) {
      parent.#child?.popup.hide('sibling');
      parent.#child = this;
    }
  }

  protected override positioningOverride(): MenuPlacement | null {
    const trigger = this.popup.trigger();
    return (trigger && PLACEMENTS.get(trigger)?.()) ?? null;
  }

  #change(next: boolean): void {
    const why = cause();
    if (untracked(() => (next ? this.#mayOpen() : this.#mayClose()))) {
      this.open.set(next);
      if (!next && why?.reason === 'select') {
        this.parent?.popup.hide('select', why.event);
      }
    }
  }

  #mayOpen(): boolean {
    if (this.disabled()) {
      return false;
    }
    workOf(this).claim();
    return true;
  }

  #mayClose(): boolean {
    if (!mayClose(cause(), workOf(this).owner())) {
      return false;
    }
    const surface = this.popup.surface()?.element;
    this.#heldFocus =
      !!surface && composedContains(surface, resolveActiveElement(surface.ownerDocument));
    workOf(this).collapse();
    return true;
  }
}
