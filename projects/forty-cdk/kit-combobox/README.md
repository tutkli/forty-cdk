---
title: Combobox on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# Combobox on the kit

[Combobox](../combobox/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-combobox`. It is experimental and can change in any version.

## API

The pieces, inputs and outputs are the published ones. These differ:

| Where                  | Difference                                                                                                              |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `ForComboboxContent`   | Stays where you write it. It takes its direction from the nearest `dir`, and writes none                                |
| `[items]`              | Every value the filter lets through, to mount only some options. It replaces `[forComboboxVirtualized]` with its inputs |
| `[isItemDisabled]`     | Whether a value of `[items]` is disabled. The `[disabled]` of an option does not count then                             |
| `(scrollToIndex)`      | On `[forCombobox]`. The option at this index has to be shown, and it is not mounted                                     |
| `overlay`              | Is `popup`. `overlay.registerAnchor(element)` is `popup.anchor.register(element)`                                       |
| `ForComboboxChip`      | Answers the arrows, `Backspace` and `Delete` only inside `[forComboboxChips]`                                           |
| `FOR_COMBOBOX_CONTEXT` | Holds `popup` and the lists of the pieces instead of the registration methods                                           |

- `Tab` goes through the field and the actions in document order. The published one always starts at the field.
- When the application removes the focused chip, focus goes to another chip.

To virtualize the options, follow [the example of Select](../kit-select/README.md#virtualize-the-options) with the pieces of the combobox.
