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

| Where                 | Difference                                                                                                              |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `ForMenuContent`      | Stays where you write it. Written straight in a table row, it moves to a cell of that row when it opens                 |
| `FOR_MENU_CONTEXT`    | Comes from this entry point, and not from `forty-cdk/shared`. It holds the menu, or a function that finds it            |
| `[forMenu]`           | Keeps `setVirtualAnchor(x, y)` and has no `setVirtualAnchorFromRect()`. `popup.point` takes any object with a rectangle |
| Members of the roots  | Have other names: see [From the menu to `popup`](#from-the-menu-to-popup)                                               |
| Subclasses of a root  | Override `vetoesOpenFocus` and `vetoesCloseFocus` instead of `emitAutoFocusOnOpen()` and `emitAutoFocusOnClose()`       |
| Types                 | There is no `ForMenuContext`, `ForMenuItemHandle` or `ForMenuCloseReason` for these menus                               |
| Codes of the messages | Are `FORCDK-KIT-MENU-…`, `FORCDK-KIT-DROPDOWN-MENU-…`, `FORCDK-KIT-CONTEXT-MENU-…` and `FORCDK-KIT-MENUBAR-…`           |

The published menubar does not work with these pieces. Use the [one of the kit](../kit-menubar/README.md).

It also behaves differently here:

- **An item can be any element.** One that is not a `<button>` answers `Enter` and `Space` too.
- **An item answers inside its `[forMenuContent]` only.** The surface handles its clicks and keys.
- **With several triggers and none used yet**, a menu opened from code goes beside the last trigger. The published one is not placed.
- **A press outside an open submenu asks each level.** Every menu emits its own `(pointerDownOutside)` and `(interactOutside)`, and its `[dismissible]` counts. The published one closes the root without asking it.

### From the menu to `popup`

| Published           | Here                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `openMenu()`        | `open.set(true)`, or `enter('last', false)` to start at the last item                                                                       |
| `closeMenu(reason)` | `popup.hide(reason)`, or `open.set(false)` when there is no reason to give                                                                  |
| `toggle()`          | `open.set(!open())`                                                                                                                         |
| `lastCloseReason()` | `popup.closedBy()`. It is `null` when the application closed it, `'press'` when the trigger did and `'back'` when an arrow closed a submenu |
| `triggerId()`       | `popup.trigger()?.id`                                                                                                                       |
| `content()`         | `popup.surface()?.element`                                                                                                                  |
| `contentId()`       | `popup.surface()?.id`, only while the menu is mounted                                                                                       |
| `anchor()`          | `popup.reference()`                                                                                                                         |
| `parentMenu`        | `parent`                                                                                                                                    |

### Focus after choosing

Focus stays where an item puts it. If choosing an item moves focus, to a field or to a dialog, closing the menu does not bring it back to the trigger.
