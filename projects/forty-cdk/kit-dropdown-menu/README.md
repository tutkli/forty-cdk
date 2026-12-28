---
title: DropdownMenu on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# DropdownMenu on the kit

[DropdownMenu](../dropdown-menu/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-dropdown-menu`. It is experimental and can change in any version. The menu and its items come from `forty-cdk/kit-menu`.

## API

The pieces, inputs and outputs are the published ones. These differ:

| Where                      | Difference                                                                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ForDropdownMenu`          | Has `popup` instead of `openMenu()`, `closeMenu()`, `lastCloseReason()` and the like: see [From the menu to `popup`](../kit-menu/README.md#from-the-menu-to-popup) |
| `[forDropdownMenuTrigger]` | A bound `[id]` stays on the element, and `id()` follows it                                                                                                         |

The rest of what changes is in [Menu on the kit](../kit-menu/README.md).
