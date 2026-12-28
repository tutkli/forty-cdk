import {
  computed,
  Directive,
  type Signal,
  signal,
  untracked,
  type WritableSignal,
} from '@angular/core';

import {
  composedContains,
  isUnset,
  resolveActiveElement,
  type WritingDirection,
} from 'forty-cdk/core';
import {
  AnchoredOverlayPositioningBase,
  type FloatingAlign,
  type FloatingFallbackAxisSideDirection,
  type FloatingSide,
} from 'forty-cdk/core-anchored';

import {
  cause,
  type Host,
  type HoverGroup,
  type Items,
  items,
  mayClose,
  popup,
  type PopupPoint,
  type Vetoes,
  writable,
} from 'forty-cdk/kit';

/**
 * What the user can press in a menu.
 *
 * Internal kit tier — exported from `forty-cdk/kit-menu` for the library's own entry points, with no
 * semver guarantee.
 *
 * @experimental It can change in any version.
 */
export interface MenuPiece {
  /** Presses it. With `stay`, a piece that can be checked leaves the menu open. */
  press(stay: boolean): void;
  /** Whether `Space` checks it without closing the menu. */
  readonly checkable?: boolean;
}

/**
 * What the application can say about a menu that opens or closes.
 *
 * Internal kit tier — exported from `forty-cdk/kit-menu` for the library's own entry points, with no
 * semver guarantee.
 *
 * @experimental It can change in any version.
 */
export interface MenuOwner extends Vetoes {
  /** Asks whether opening leaves focus alone. */
  vetoesOpenFocus(): boolean;
  /** Asks whether closing leaves focus alone. */
  vetoesCloseFocus(): boolean;
}

/**
 * How a menu was opened.
 *
 * Internal kit tier — exported from `forty-cdk/kit-menu` for the library's own entry points, with no
 * semver guarantee.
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
 * Internal kit tier — exported from `forty-cdk/kit-menu` for the library's own entry points, with no
 * semver guarantee.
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
 * Lets a trigger say where the menus it opens go.
 *
 * Internal kit tier — exported from `forty-cdk/kit-menu` for the library's own entry points, with no
 * semver guarantee.
 *
 * @experimental It can change in any version.
 */
export function placesMenu(trigger: Host, placement: () => MenuPlacement | null): void {
  PLACEMENTS.set(trigger, placement);
}

/**
 * What every menu has: its items, how it opens and closes, and the submenu open from it.
 *
 * Internal kit tier — exported from `forty-cdk/kit-menu` for the library's own entry points, with no
 * semver guarantee.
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
  /** What can keep it open or leave focus alone. */
  abstract readonly owner: MenuOwner;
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
  readonly popup = popup(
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
  /** What the submenus opened from this menu share while the pointer moves between them. */
  readonly hovers: HoverGroup = { next: null, crossing: false };
  readonly #lit = signal(true);
  #child: MenuRoot | null = null;
  #opensOn: 'first' | 'last' | null = 'first';
  #dim = false;
  #heldFocus = false;

  /** Whether `part` is the item the user is on. */
  isHighlighted(part: Host): boolean {
    return this.#lit() && this.options.hostAt(this.options.at()) === part;
  }

  /** Whether the item the user is on shows it. The next focus moves with `dim` do not. */
  light(on: boolean): void {
    this.#lit.set(on && !this.#dim);
    this.#dim = false;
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

  /** The item that takes focus on opening, or `null` when focus stays where it is. */
  initialFocus(): HTMLElement | null {
    const stays = !this.#opensOn || this.popup.openedBy()?.type === 'pointerenter';
    if (stays || this.owner.vetoesOpenFocus()) {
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

  /** Whether focus goes back to the trigger. */
  restoresFocus(): boolean {
    const reason = this.popup.closedBy() ?? '';
    const untouched = ['hover', 'sibling'].includes(reason) && !this.#heldFocus;
    return (
      reason !== 'parent' &&
      !untouched &&
      !this.owner.vetoesCloseFocus() &&
      !(reason === 'select' && this.parent) &&
      this.returnFocus()
    );
  }

  /** The elements where a press does not close it, besides its surface. */
  inside(): readonly HTMLElement[] {
    const triggers = this.popup.triggers().map(({ element }) => element);
    const above = this.parent?.popup.surface();
    return [...triggers, ...(above ? [above.element, ...this.parent!.inside()] : [])];
  }

  /** Makes this the only submenu open from its parent. */
  claim(): void {
    const { parent } = this;
    if (parent && parent.#child !== this) {
      parent.#child?.popup.hide('sibling');
      parent.#child = this;
    }
  }

  /** Presses an item. Selecting it closes the whole menu. */
  press(index: number, stay = false): void {
    const entry = this.options.entries()[index];
    if (entry && !entry.disabled && !isUnset(entry.value)) {
      entry.value.press(stay);
    }
  }

  /** Closes the submenu open from it. */
  collapse(): void {
    this.#child?.popup.hide('parent');
    this.#child = null;
  }

  /** What a horizontal arrow no submenu took does here. Returns whether it did something. */
  across(_event: KeyboardEvent, _nested: boolean): boolean {
    return false;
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
    this.claim();
    return true;
  }

  #mayClose(): boolean {
    if (!mayClose(cause(), this.owner)) {
      return false;
    }
    const surface = this.popup.surface()?.element;
    this.#heldFocus =
      !!surface && composedContains(surface, resolveActiveElement(surface.ownerDocument));
    this.collapse();
    return true;
  }
}
