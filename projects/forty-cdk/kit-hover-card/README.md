---
title: HoverCard on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# HoverCard on the kit

[HoverCard](../hover-card/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-hover-card`. It is experimental and can change in any version.

## API

The pieces, selectors, inputs and outputs are the published ones. These differ:

| Where                     | Difference                                                                                                                                                                   |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ForHoverCardContent`     | Stays where you write it. Mounted while the card is closed, it is hidden                                                                                                     |
| `ForHoverCard`            | Has `popup` and `peek` instead of the members about the trigger and the content: see [From the card to `popup`](#from-the-card-to-popup). `open`, `show()` and `hide()` stay |
| `ForHoverCardCloseReason` | Is new. `popup.closedBy()` says why the card closed                                                                                                                          |
| `FOR_HOVER_CARD_CONTEXT`  | Holds the root itself                                                                                                                                                        |
| Codes of the messages     | Are `FORCDK-KIT-HOVER-CARD-…`                                                                                                                                                |

**Write the content beside the trigger, not in it.** The card stays at its place in the document, so inside a link, a button, a label or a heading its text becomes part of their name, and its controls are not valid HTML there.

**With `[closeDelay]="0"`, focus can go from the trigger into the card.** The published one closes before focus arrives.

### From the card to `popup`

| Published                                                       | Here                                                                      |
| --------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `trigger()`                                                     | `popup.trigger()?.element`                                                |
| `content()`                                                     | `popup.surface()?.element`                                                |
| `arrow()`, `registerArrow(element)`, `unregisterArrow(element)` | `arrow.element()`, `arrow.register(element)`, `arrow.unregister(element)` |
| `scheduleOpen(…)`, `scheduleClose(…)`                           | `show()`, `hide()`                                                        |
| `cancelPending()`                                               | `peek.cancel()`                                                           |
| The methods about the pointer and focus                         | `peekTrigger()` on the trigger, and `peek.surface()` on the content       |
