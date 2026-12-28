---
title: ContextMenu on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# ContextMenu on the kit

[ContextMenu](../context-menu/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-context-menu`. It is experimental and can change in any version. The menu and its items come from `forty-cdk/kit-menu`.

## API

The pieces, inputs and outputs are the published ones. These differ:

| Where                      | Difference                                                                                                                                                      |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ForContextMenu`           | Opens at `popup.point`. It has neither `setVirtualAnchor()` nor `setVirtualAnchorFromRect()`. Opened from code with no point, it goes beside its area           |
| `[forContextMenuTrigger]`  | A right click inside the open menu does not open it again, although the menu is written in the area. A bound `[id]` stays on the element, and `id()` follows it |
| `FOR_CONTEXT_MENU_CONTEXT` | Holds the menu itself. There is no `ForContextMenuContext` type                                                                                                 |

The rest of what changes is in [Menu on the kit](../kit-menu/README.md).
