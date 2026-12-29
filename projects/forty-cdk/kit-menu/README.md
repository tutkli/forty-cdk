---
title: Menu on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# Menu on the kit

[Menu](../menu/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-menu`. It is experimental and can change in any version. Use it with the dropdown menu, the context menu and the menubar of the kit, never with the published ones.

## API

The pieces, inputs and outputs are the published ones, and what follows also applies to the dropdown menu, the context menu and the submenus. These differ:

| Where                 | Difference                                                                                                                                                                                      |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ForMenuContent`      | Stays where you write it. Written straight in a table row, it moves to a cell of that row when it opens                                                                                         |
| `FOR_MENU_CONTEXT`    | Comes from this entry point, and not from `forty-cdk/shared`. It holds the menu, or a function that finds it                                                                                    |
| `[forMenu]`           | Keeps `setVirtualAnchor(x, y)` and has no `setVirtualAnchorFromRect()`. `popup.point` takes any object with a rectangle                                                                         |
| Members of the roots  | Have other names: see [From the menu to `popup`](#from-the-menu-to-popup)                                                                                                                       |
| Subclasses of a root  | Override `vetoesOpenFocus` and `vetoesCloseFocus` instead of `emitAutoFocusOnOpen()` and `emitAutoFocusOnClose()`                                                                               |
| Types                 | There is no `ForMenuContext` or `ForMenuItemHandle` for these menus: see [Your own items and triggers](#your-own-items-and-triggers). `ForMenuCloseReason` comes from here and has more reasons |
| Codes of the messages | Are `FORCDK-KIT-MENU-…`, `FORCDK-KIT-DROPDOWN-MENU-…`, `FORCDK-KIT-CONTEXT-MENU-…` and `FORCDK-KIT-MENUBAR-…`                                                                                   |

The published menubar does not work with these pieces. Use the [one of the kit](../kit-menubar/README.md).

It also behaves differently here:

- **An item can be any element.** One that is not a `<button>` answers `Enter` and `Space` too.
- **An item answers inside its `[forMenuContent]` only.** The surface handles its clicks and keys.
- **With several triggers and none used yet**, a menu opened from code goes beside the last trigger. The published one is not placed.
- **A press outside an open submenu asks each level.** Every menu emits its own `(pointerDownOutside)` and `(interactOutside)`, and its `[dismissible]` counts. The published one closes the root without asking it.

### From the menu to `popup`

| Published           | Here                                                                                                 |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| `openMenu()`        | `open.set(true)`, or `enter('last', false)` to start at the last item                                |
| `closeMenu(reason)` | `popup.hide(reason)`, or `open.set(false)` when there is no reason to give                           |
| `toggle()`          | `open.set(!open())`                                                                                  |
| `lastCloseReason()` | `popup.closedBy()`. It is `null` when the application closed it: see [Why it closed](#why-it-closed) |
| `triggerId()`       | `popup.trigger()?.id`                                                                                |
| `content()`         | `popup.surface()?.element`                                                                           |
| `contentId()`       | `popup.surface()?.id`, only while the menu is mounted                                                |
| `anchor()`          | `popup.reference()`                                                                                  |
| `parentMenu`        | `parent`                                                                                             |

### Why it closed

`popup.closedBy()` and `popup.hide(reason)` use the type `ForMenuCloseReason`:

| Reason                                   | When                                                            |
| ---------------------------------------- | --------------------------------------------------------------- |
| `'press'`                                | The trigger was pressed with the menu open                      |
| `'escape'`, `'tab'`                      | That key was pressed                                            |
| `'pointerDownOutside'`, `'focusOutside'` | A press started outside, or focus went there                    |
| `'hover'`                                | The pointer left a submenu                                      |
| `'select'`                               | An item was chosen                                              |
| `'back'`                                 | An arrow went back from it, to the menu above or to the menubar |
| `'sibling'`                              | Another submenu of the same menu opened                         |
| `'parent'`                               | The menu above it closed                                        |
| `'empty'`                                | A context menu opened with no content                           |
| `'programmatic'`                         | Your code gave this reason. The library never does              |

### Your own items and triggers

When no item or trigger has the shape you need, write yours with the blocks of the kit. `findMenu()` returns the menu around the element, or `null`. An item joins its `options` with a `MenuPiece`, which says what pressing it does, and the menu takes care of the arrows, the typing and the focus:

```ts
import { computed, Directive, input, output } from '@angular/core';
import { host, item, ReplayedEvents, role, trigger } from 'forty-cdk/kit';
import { findMenu, type MenuPiece, type MenuRoot, placesMenu } from 'forty-cdk/kit-menu';

@Directive({
  selector: '[appMenuColor]',
  host: { '[attr.data-highlighted]': 'highlighted() ? "" : null' },
})
export class MenuColor {
  readonly #self = host();
  readonly #menu = findMenu()!;
  readonly color = input.required<string>({ alias: 'appMenuColor' });
  readonly chosen = output<string>();
  readonly highlighted = computed(() => this.#menu.isHighlighted(this.#self));

  constructor() {
    const piece: MenuPiece = {
      press: () => {
        this.chosen.emit(this.color());
        this.#menu.popup.hide('select');
      },
    };
    role('menuitem', {});
    item(this.#menu.options, { value: () => piece, text: () => this.color() });
  }
}

@Directive({ selector: 'button[appMenuButton]', hostDirectives: [ReplayedEvents] })
export class MenuButton {
  readonly menu = input.required<MenuRoot>({ alias: 'appMenuButton' });

  constructor() {
    const self = host();
    trigger(() => this.menu().popup, { has: 'menu' });
    placesMenu(self, () => ({ side: 'right' }));
    self.on('click', (event) => {
      const menu = this.menu();
      if (menu.open()) {
        menu.popup.hide('press', event);
      } else {
        menu.enter('first', event.detail > 0, { event, trigger: self });
      }
    });
  }
}
```

- **`press(stay)`** closes the menu itself. With `checkable: true`, `Space` calls it with `stay`, and the menu has to stay open.
- **`enter(target, byPointer, opening)`** opens the menu on its first or last item. With `byPointer`, that item is not highlighted until the user moves.
- **`placesMenu()`** is optional. What it leaves out is as the menu says.
- **For a root of your own**, extend one of the library, such as `ForMenu`, and provide `FOR_MENU_CONTEXT` again with `useExisting`. `MenuRoot` is a type to work with, not a class to extend.

### Focus after choosing

Focus stays where an item puts it. If choosing an item moves focus, to a field or to a dialog, closing the menu does not bring it back to the trigger.
