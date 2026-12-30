---
title: Time Picker on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# Time Picker on the kit

[Time Picker](../time-picker/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-time-picker`. It is experimental and can change in any version.

## API

The pieces, inputs and outputs are the published ones, and so is `provideForTimePickerDefaults()`. These differ:

| Where                     | Difference                                                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ForTimePickerContent`    | Stays where you write it. Mounted while the picker is closed, it is hidden                                                                       |
| `openOverlay()`           | On `[forTimePicker]`. Takes `'first'`, `'last'` or `'selected'`, the default. It was `overlay.openOverlay()`                                     |
| `select()`                | On `[forTimePicker]`. Selects a time and leaves the list open, whatever `[closeOnSelect]` says                                                   |
| `overlay`                 | Is `popup`, with other names: see [From `overlay` to `popup`](#from-overlay-to-popup)                                                            |
| `ForTimePickerOption`     | Has no `id` member. Read it from the element                                                                                                     |
| `FOR_TIME_PICKER_CONTEXT` | Holds the root itself, with `popup` and the list `options`. Writing its `value` skips `readonly` and `disabled`: call `activate()` or `select()` |
| Types                     | There are no `ForTimePickerOverlayContext` and `ForTimePickerOptionHandle`. `ForTimePickerCloseReason` comes from here, and has `'press'` too    |
| Codes of the messages     | Are `FORCDK-KIT-TIME-PICKER-…`                                                                                                                   |

It also behaves differently here:

- **`Space` selects a time when the key is released**, as in a button. `Enter` still selects it at once.
- **`Tab` from a control of yours in the list closes it** when there is no other control to go to, also with `[dismissible]="false"`.

It works with the published pieces around it: a `[forTimeField]` with `anatomy="field"`, and a `[forDatePicker]` that takes the time from it. It can also go inside a published Dialog or Drawer.

### From `overlay` to `popup`

| Published                           | Here                                                                                                             |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `overlay.openOverlay(on)`           | `openOverlay(on)`                                                                                                |
| `overlay.closeOverlay(reason)`      | `popup.hide(reason)`                                                                                             |
| `overlay.toggle(on)`                | `open() ? popup.hide('press') : openOverlay(on)`                                                                 |
| `overlay.lastCloseReason()`         | `popup.closedBy()`. It is `null` when the application closed it, and otherwise one of `ForTimePickerCloseReason` |
| `overlay.triggerId()`               | `popup.trigger()?.id`                                                                                            |
| `overlay.contentId()`               | `popup.surface()?.id`, only while the list is mounted                                                            |
| `overlay.registerAnchor(element)`   | `popup.anchor.register(element)`                                                                                 |
| `overlay.unregisterAnchor(element)` | `popup.anchor.unregister(element)`                                                                               |
