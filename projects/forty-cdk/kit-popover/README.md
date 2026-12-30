---
title: Popover on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# Popover on the kit

[Popover](../popover/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-popover`. It is experimental and can change in any version.

## API

The pieces, selectors, inputs and outputs are the published ones. These differ:

| Where                   | Difference                                                                                                                                                                             |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ForPopoverContent`     | Stays where you write it. Mounted while the popover is closed, it is hidden                                                                                                            |
| `[lightDismiss]`        | A surface opened from the popover, such as a menu in it, closes together with it on a press outside, also with `'topmost'`. `'stack'` adds the ones that were not opened from it       |
| `ForPopover`            | Has `popup` instead of the members about the trigger, the content and the anchor: see [From the popover to `popup`](#from-the-popover-to-popup). `open`, `toggle()` and `close()` stay |
| `ForPopoverCloseReason` | Has `'press'` too, for a press on the trigger                                                                                                                                          |
| `FOR_POPOVER_CONTEXT`   | Holds the root itself                                                                                                                                                                  |
| Codes of the messages   | Are `FORCDK-KIT-POPOVER-…`                                                                                                                                                             |

It also behaves differently here:

- **With `[dismissible]="false"`, `Tab` from the last control goes on to what follows the content in the page.** The published one takes focus to the trigger first.
- **`'stack'` only counts surfaces of the kit.** A published overlay open over the popover keeps the press to itself.

### From the popover to `popup`

| Published                                                          | Here                                                                                           |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `lastCloseReason()`                                                | `popup.closedBy()`. It is `null` when the application closed it                                |
| `trigger()`, `triggerId()`                                         | `popup.trigger()?.element`, `popup.trigger()?.id`                                              |
| `contentId()`                                                      | `popup.surface()?.id`, only while the content is mounted                                       |
| `reference()`                                                      | `popup.reference()`                                                                            |
| `anchor()`, `registerAnchor(element)`, `unregisterAnchor(element)` | `popup.anchor.element()`, `popup.anchor.register(element)`, `popup.anchor.unregister(element)` |
| `arrow()`, `registerArrow(element)`, `unregisterArrow(element)`    | `arrow.element()`, `arrow.register(element)`, `arrow.unregister(element)`                      |
