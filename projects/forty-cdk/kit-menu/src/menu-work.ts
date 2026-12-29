import type { Hover, HoverGroup, Vetoes } from 'forty-cdk/kit';

import type { MenuRoot } from './menu-root';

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
 * What the library's own pieces ask of a menu. It is kept apart from the menu so that none of these
 * names is taken for a subclass.
 *
 * Internal kit tier — exported from `forty-cdk/kit-menu` for the library's own entry points, with no
 * semver guarantee.
 *
 * @experimental It can change in any version.
 */
export interface MenuWork {
  /** What can keep it open or leave focus alone. */
  owner(): MenuOwner;
  /** What the submenus opened from this menu share while the pointer moves between them. */
  readonly hovers: HoverGroup;
  /** How the mouse opens and closes it, when it does. */
  readonly hover?: Hover;
  /** Whether the item the user is on shows it. The next focus moves with `dim` do not. */
  light(on: boolean): void;
  /** The item that takes focus on opening, or `null` when focus stays where it is. */
  initialFocus(): HTMLElement | null;
  /** Whether focus goes back to the trigger. */
  restoresFocus(): boolean;
  /** The elements where a press does not close it, besides its surface. */
  inside(): readonly HTMLElement[];
  /** Makes this the only submenu open from its parent. */
  claim(): void;
  /** Closes the submenu open from it. */
  collapse(): void;
  /** What a horizontal arrow no submenu took does here. Returns whether it did something. */
  across(event: KeyboardEvent, nested: boolean): boolean;
}

const WORK = new WeakMap<MenuRoot, MenuWork>();

/**
 * What the library's own pieces ask of `menu`.
 *
 * Internal kit tier — exported from `forty-cdk/kit-menu` for the library's own entry points, with no
 * semver guarantee.
 *
 * @experimental It can change in any version.
 */
export function workOf(menu: MenuRoot): MenuWork {
  return WORK.get(menu)!;
}

/** Says how `menu` works. The class that extends it adds the owner with {@link changesWork}. */
export function startsWork(menu: MenuRoot, work: Omit<MenuWork, 'owner'>): void {
  WORK.set(menu, work as MenuWork);
}

/**
 * Changes part of how `menu` works.
 *
 * Internal kit tier — exported from `forty-cdk/kit-menu` for the library's own entry points, with no
 * semver guarantee.
 *
 * @experimental It can change in any version.
 */
export function changesWork(menu: MenuRoot, part: Partial<MenuWork>): void {
  WORK.set(menu, { ...workOf(menu), ...part });
}
