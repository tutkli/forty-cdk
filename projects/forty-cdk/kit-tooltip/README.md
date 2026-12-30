---
title: Tooltip on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# Tooltip on the kit

[Tooltip](../tooltip/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-tooltip`. It is experimental and can change in any version.

## API

The pieces, selectors, inputs and outputs are the published ones. These differ:

| Where                   | Difference                                                                                                                                                                         |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ForTooltipContent`     | Stays where you write it. Mounted while the tooltip is closed, it is hidden                                                                                                        |
| `ForTooltip`            | Has `popup` and `peek` instead of the members about the trigger and the content: see [From the tooltip to `popup`](#from-the-tooltip-to-popup). `open`, `show()` and `hide()` stay |
| `ForTooltipCloseReason` | Is new. `popup.closedBy()` says why the tooltip closed                                                                                                                             |
| `FOR_TOOLTIP_CONTEXT`   | Holds the root itself                                                                                                                                                              |
| Codes of the messages   | Are `FORCDK-KIT-TOOLTIP-…`                                                                                                                                                         |

### Inside a button, a label or a menu item

These elements take their name from the text in them, and here the content is in them too. So that a "Save" button is not read as "Save Writes the file" while its tooltip is open:

- **The content has `aria-hidden="true"` there.** The trigger is still described by it. In a test, `getByRole('tooltip')` does not find it unless you ask for hidden elements.
- **A press on the content does not press the element around it**, nor check the control of a label.

The same goes for a link, a heading, a tab, an option and any other element named by its text. In the rest of the page the content is exposed as usual. To decide it yourself, bind `aria-hidden` on the content.

### From the tooltip to `popup`

| Published                                                       | Here                                                                      |
| --------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `trigger()`, `triggerId()`                                      | `popup.trigger()?.element`, `popup.trigger()?.id`                         |
| `contentId()`                                                   | `popup.surface()?.id`, only while the content is mounted                  |
| `arrow()`, `registerArrow(element)`, `unregisterArrow(element)` | `arrow.element()`, `arrow.register(element)`, `arrow.unregister(element)` |
| `scheduleOpen(…)`, `scheduleClose(…)`                           | `show()`, `hide()`                                                        |
| `cancelPending()`                                               | `peek.cancel()`                                                           |
| The methods about the pointer and focus                         | `peekTrigger()` on the trigger, and `peek.surface()` on the content       |
