---
title: Menubar on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# Menubar on the kit

[Menubar](../menubar/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-menubar`. It is experimental and can change in any version. The menus and their items come from `forty-cdk/kit-menu`, never from `forty-cdk/menu`.

## API

The pieces, selectors, inputs and outputs are the published ones. These differ:

| Where                 | Difference                                                                                                                                                                              |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ForMenubar`          | Has other members to work it from code: see [From the bar to its triggers](#from-the-bar-to-its-triggers)                                                                               |
| `ForMenubarTrigger`   | Is the menu it opens, with `open`, `popup` and the rest of [the menu members](../kit-menu/README.md#from-the-menu-to-popup). A bound `[id]` stays on the element, and `id()` follows it |
| `disabled()`          | On a trigger, also counts the `[disabled]` of the bar. There is no `effectiveDisabled()`                                                                                                |
| `FOR_MENUBAR_CONTEXT` | Holds the list `triggers` and the `active` one instead of the registration methods. There is no `ForMenubarTriggerHandle` type                                                          |
| Codes of the messages | Are `FORCDK-KIT-MENUBAR-…`                                                                                                                                                              |

It also behaves differently here:

- **Each menu belongs to the trigger that is open when it mounts.** Give each trigger its own `@if`, as in the published page. One `[forMenuContent]` that stays mounted while the open trigger changes keeps belonging to the first one, and logs `FORCDK-CORE-014`.
- **A trigger that is disabled while its menu is open disables the items too.** `Escape` and a press outside still close the menu.

### From the bar to its triggers

`file` is a trigger, taken with `#file="forMenubarTrigger"`.

| Published                      | Here                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------- |
| `openTrigger('file', 'first')` | `file.enter('first', false)`, or `value.set('file')`, which also opens a disabled one |
| `openTrigger('file', 'last')`  | `file.enter('last', false)`                                                           |
| `closeOpen()`                  | `value.set(null)`                                                                     |
| `switchToSibling('next')`      | `openBeside('next')`                                                                  |
| `activeTrigger()`              | `active()`                                                                            |
| `triggerId()` of a trigger     | `id()`                                                                                |
| `contentId()` of a trigger     | `popup.surface()?.id`, only while its menu is mounted                                 |

A subclass of `ForMenubar` provides both tokens again, as [with the published one](../menubar/README.md#wrapping-in-a-design-system), and takes `FOR_MENU_CONTEXT` from `forty-cdk/kit-menu`.
