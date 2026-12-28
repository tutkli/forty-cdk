import { Directive } from '@angular/core';

import {
  injectPointerMove,
  isHistoryChord,
  isHoverCapablePointer,
  pressFocusesDescendant,
  preventPointerFocus,
} from 'forty-cdk/core';
import { warnIfMountedWhileClosed } from 'forty-cdk/core-overlay';

import {
  activate,
  beside,
  host,
  keysOf,
  linear,
  ReplayedEvents,
  role,
  rovingFocus,
  surface,
  typeahead,
} from 'forty-cdk/kit';
import { injectMenu } from './menu-context';
import type { MenuPiece, MenuRoot } from './menu-root';
import { ForMenuSub } from './menu-sub';

function topOf(menu: MenuRoot): MenuRoot {
  return menu.parent ? topOf(menu.parent) : menu;
}

/**
 * The surface with the items. Render it inside `@if (menu.open())`.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forMenuContent], [forMenuSubContent]',
  exportAs: 'forMenuContent',
  hostDirectives: [ReplayedEvents],
  host: { tabindex: '-1' },
})
export class ForMenuContent {
  private readonly self = host();
  private readonly menu: MenuRoot = injectMenu('ForMenuContent');

  constructor() {
    const { menu, self } = this;
    const { options, popup } = menu;
    role('menu', {
      label: menu.ariaLabel,
      labelledby: () => {
        const trigger = popup.trigger();
        const names = !menu.ariaLabel() && !!trigger && popup.triggers().includes(trigger);
        return names ? trigger.id : null;
      },
      orientation: () => 'vertical',
    });
    const isForList = keysOf(() => options);
    self.on('keydown', (event) => {
      const horizontal = ['ArrowLeft', 'ArrowRight'].includes(event.key);
      if (!horizontal || isHistoryChord(event) || !isForList(event)) {
        return false;
      }
      if (menu.parent && event.key === (menu.dir() === 'rtl' ? 'ArrowRight' : 'ArrowLeft')) {
        popup.hide('back', event);
        return true;
      }
      return topOf(menu).across(event, !!menu.parent);
    });
    surface(popup, {
      place: beside({
        side: menu.side,
        align: menu.align,
        sideOffset: menu.sideOffset,
        alignOffset: menu.alignOffset,
        avoidCollisions: menu.avoidCollisions,
        fallbackAxisSideDirection: menu.fallbackAxisSideDirection,
        collisionPadding: menu.collisionPadding,
        sticky: menu.sticky,
        hideWhenDetached: menu.hideWhenDetached,
        clipUntilPositioned: menu.clipUntilPositioned,
      }),
      focus: () => menu.initialFocus(),
      restore: (elsewhere) => !elsewhere && menu.restoresFocus(),
      tabOut: () => true,
      inside: () => menu.inside(),
    });
    menu.claim();
    if (menu instanceof ForMenuSub) {
      menu.hover.surface();
    }

    self.on('focus', () => menu.light(true));
    rovingFocus(options, linear({ axis: () => 'vertical', loop: menu.loop }), {
      dir: menu.dir,
    });
    typeahead(() => options, {
      from: (event) => options.keyedAt(event),
      onMatch: options.goTo,
    });
    self.on('keydown', (event) => {
      const at = options.keyedAt(event);
      const entry = options.entries()[at];
      const piece = entry?.value as Partial<MenuPiece> | undefined;
      if (event.key !== ' ' || entry?.disabled || !piece?.checkable) {
        return false;
      }
      menu.press(at, true);
      return true;
    });
    activate(options, (piece) => piece.press(false));

    injectPointerMove((event) => {
      const index = options.indexAt(event);
      const part = options.hostAt(index);
      if (part && isHoverCapablePointer(event) && !options.entries()[index]!.disabled) {
        part.element.focus({ preventScroll: true });
        menu.light(true);
      }
    });
    self.on('pointerleave', (event) => {
      if (isHoverCapablePointer(event)) {
        menu.light(false);
      }
    });
    preventPointerFocus((event) => {
      const entry = options.entries()[options.indexAt(event)];
      return !pressFocusesDescendant(event, self.element) || !!entry?.disabled;
    });
    const piece = menu.parent ? '[forMenuSubContent]' : '[forMenuContent]';
    const condition = menu.parent ? 'sub.open()' : 'menu.open()';
    warnIfMountedWhileClosed({ primitive: 'kit-menu', piece, condition, open: menu.open });
  }
}
