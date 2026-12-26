---
title: Menu on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# Menu on the kit

[Menu](../menu/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-menu`. It is experimental and can change in any version. Use it with the dropdown menu and the context menu of the kit, never with the published ones.

## API

The pieces, inputs and outputs are the published ones. These differ:

| Where              | Difference                                                                                                              |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `ForMenuContent`   | Stays where you write it. Written straight in a table row, it moves to a cell of that row when it opens                 |
| `FOR_MENU_CONTEXT` | Comes from this entry point, and not from `forty-cdk/shared`. It holds the menu, or a function that finds it            |
| `[forMenu]`        | Keeps `setVirtualAnchor(x, y)` and has no `setVirtualAnchorFromRect()`. `popup.point` takes any object with a rectangle |

Focus stays where an item puts it. If choosing an item moves focus, to a field or to a dialog, closing the menu does not bring it back to the trigger.
