---
title: ToggleGroup on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# ToggleGroup on the kit

[ToggleGroup](../toggle/README.md#fortogglegroup) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-toggle-group`. It is experimental and can change in any version. Inside a toolbar, use it with the one of [`forty-cdk/kit-toolbar`](../kit-toolbar/README.md): in one from `forty-cdk/toolbar` it has a tab stop of its own. The button on its own, `[forToggle]`, is still in `forty-cdk/toggle`.

## API

The pieces, selectors, inputs and outputs are the published ones. These differ:

| Where                      | Difference                                                                                                                                                                                                                         |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ForToggleGroup`           | Holds the list `items` instead of `roving`, `navigate()`, `isSelected()`, `isFirstFocusableItem()`, `registerItem()` and `unregisterItem()`. Every press goes through `toggle()`, so a subclass that overrides it decides each one |
| `ForToggleGroupItem`       | Has no `tabindex` member                                                                                                                                                                                                           |
| `FOR_TOGGLE_GROUP_CONTEXT` | Holds `value`, `orientation`, the list `items` and `outer`, the list of the toolbar around it. There is no `ForToggleGroupItemHandle` type                                                                                         |
| Codes of the messages      | Are `FORCDK-KIT-TOGGLE-GROUP-…`                                                                                                                                                                                                    |

Enabling the group again brings the tab stop back to the last item used, and not to the one it is first entered at. A bound `[attr.aria-label]` is kept, without a warning.
