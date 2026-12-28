---
title: RadioGroup on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# RadioGroup on the kit

[RadioGroup](../radio-group/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-radio-group`. It is experimental and can change in any version.

## API

The pieces, inputs and outputs are the published ones. These differ:

| Where                     | Difference                                                                                                                                                                                      |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ForRadioGroup`           | Has no `navigate()`, `isSelected()`, `isFirstEnabledRadio()`, `hasSelectedRadio` or `yieldsTabStop`. The arrows go through `select()` too, so a subclass that overrides it decides every choice |
| `ForRadio`                | Has no `tabindex` member. A bound `[id]` stays on the element, and `id()` follows it                                                                                                            |
| `FOR_RADIO_GROUP_CONTEXT` | Holds the list `radios` instead of `select()`, `dir` and the registration and navigation methods                                                                                                |

When the focused radio is removed and none is selected, focus goes to the nearest one, and not to the first. A bound `[attr.aria-label]` is kept when it conflicts with `[ariaLabel]`, without a warning.
