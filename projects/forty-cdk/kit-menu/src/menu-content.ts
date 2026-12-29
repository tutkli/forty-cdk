import { Directive } from '@angular/core';

import {
  injectPointerMove,
  isHistoryChord,
  isHoverCapablePointer,
  isUnset,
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
import type { MenuRoot } from './menu-root';
import { workOf } from './menu-work';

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
  constructor() {
    const self = host();
    const menu = injectMenu('ForMenuContent');
    const work = workOf(menu);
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
      return workOf(topOf(menu)).across(event, !!menu.parent);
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
      focus: () => work.initialFocus(),
      restore: (elsewhere) => !elsewhere && work.restoresFocus(),
      tabOut: () => true,
      inside: () => work.inside(),
    });
    work.claim();
    work.hover?.surface();

    self.on('focus', () => work.light(true));
    rovingFocus(options, linear({ axis: () => 'vertical', loop: menu.loop }), {
      dir: menu.dir,
    });
    typeahead(() => options, {
      from: (event) => options.keyedAt(event),
      onMatch: options.goTo,
    });
    self.on('keydown', (event) => {
      const entry = options.entries()[options.keyedAt(event)];
      const piece = !entry || entry.disabled || isUnset(entry.value) ? null : entry.value;
      if (event.key !== ' ' || !piece?.checkable) {
        return false;
      }
      piece.press(true);
      return true;
    });
    activate(options, (piece) => piece.press(false));

    injectPointerMove((event) => {
      const index = options.indexAt(event);
      const part = options.hostAt(index);
      if (part && isHoverCapablePointer(event) && !options.entries()[index]!.disabled) {
        part.element.focus({ preventScroll: true });
        work.light(true);
      }
    });
    self.on('pointerleave', (event) => {
      if (isHoverCapablePointer(event)) {
        work.light(false);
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
