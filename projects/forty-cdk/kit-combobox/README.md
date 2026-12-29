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

| Where                                             | Difference                                                                                                                                                     |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ForComboboxContent`                              | Stays where you write it. It takes its direction from the nearest `dir`, and writes none                                                                       |
| `[items]`                                         | Every value the filter lets through, to mount only some options. It replaces `[forComboboxVirtualized]` with its inputs, and `[posInSet]`                      |
| `[total]`                                         | How many options match, when `[items]` has only the pages loaded so far. `'unknown'` is valid. It replaces `[totalCount]`: see [Load by pages](#load-by-pages) |
| `[isItemDisabled]`                                | Whether a value of `[items]` is disabled. The `[disabled]` of its option does not count then                                                                   |
| `(scrollToIndex)`                                 | On `[forCombobox]`. The option at this index of `[items]` has to be shown, and it is not mounted                                                               |
| `activate()`                                      | Takes the value of an option, not its handle, and does not check whether the option is disabled                                                                |
| `overlay` and the members of the root             | Have other names: see [Members of the root](#members-of-the-root)                                                                                              |
| `ForComboboxOption`                               | Its `id()` is a method that reads the element, not a signal. It needs a `[forComboboxContent]` or a `[forComboboxList]` around it to answer the pointer        |
| `ForComboboxChip`                                 | Answers the arrows, `Backspace` and `Delete` only inside `[forComboboxChips]`                                                                                  |
| `FOR_COMBOBOX_CONTEXT`                            | Holds the root itself, with `popup` and the lists of the pieces instead of the registration methods                                                            |
| `FOR_COMBOBOX_HOST_DIRECTIVE_INPUTS`, `…_OUTPUTS` | Include the names of `[items]`. There are no `FOR_COMBOBOX_VIRTUALIZED_…` lists                                                                                |
| Types                                             | There is no `ForComboboxOptionHandle`, `ForComboboxChipHandle` or `ForComboboxActionHandle`. `ForComboboxCloseReason` comes from here, and has `'press'` too   |
| Codes of the messages                             | Are `FORCDK-KIT-COMBOBOX-…`                                                                                                                                    |

It also behaves differently here:

- **`Tab` goes through the field and the actions in document order.** The published one always starts at the field.
- **`Tab` from a control of yours in the surface closes it** when the combobox has a button and there is no other control to go to.
- **When the application removes the focused chip**, focus goes to another chip.
- **`preventDefault()` on an action or a chip does not stop its keys.** Use the cancelable outputs, or stop the event before it reaches the piece.
- **`Escape` on an action is heard first by the elements around it**, and preventing it there keeps the options open.

### Members of the root

| Published                                              | Here                                                                                       |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `registerAnchor(element)`, `unregisterAnchor(element)` | `popup.anchor.register(element)`, `popup.anchor.unregister(element)`                       |
| `closeOverlay(reason)`                                 | `closeOverlay()`, or `popup.hide(reason)` to say why, with one of `ForComboboxCloseReason` |
| `trigger()`                                            | `button()?.element`                                                                        |
| `content()`, `contentId()`                             | `popup.surface()?.element`, `popup.surface()?.id`, only while the options are mounted      |
| `list()`, `listId()`                                   | `list()?.element`, `list()?.id`                                                            |
| `hasList()`                                            | `list() !== null`                                                                          |
| `listboxId()`                                          | `listbox()?.id`                                                                            |
| `options()`, `chips()`                                 | `options.entries()`, `chips.entries()`                                                     |
| `actions()`, `hasEnabledActions()`                     | `ring.entries()`, which has the field too, and `hasActions()`                              |
| `activeId()`                                           | `highlight.host()?.id`                                                                     |

### Lists with `[items]`

- **Give `[itemToStringLabel]` when the values are ids or objects.** The `[label]` of an option is known once it is mounted, and kept while the value is selected. For a value that was never mounted, the field, the chips and the completion of the text use `[itemToStringLabel]`.
- **An option whose value is not in `[items]`**, such as "Add new…", stays mounted before or after all the others. The arrows reach it, its own `[disabled]` counts, and `[forComboboxStatus]` and `[forComboboxEmpty]` do not count it as a result.
- **Each value appears once in `[items]`.** A repeated one is taken for the first.
- **The highlighted option stays highlighted when it is scrolled away**, and `Enter` selects it. The published one highlights another.
- **With `openHighlight="selected"`, the list opens at the selected value, also when it is far away**, if that value is in `[items]`. Otherwise the value is kept and the list opens at the first enabled option. There is no `[selectedIndex]` to ask for its page, so load it before the list opens. `(scrollToIndex)` can emit as the list opens.
- **The keyboard reaches only the values in memory.** To add them as the user scrolls, see [Load by pages](#load-by-pages).
- **Leave no gaps in `[items]`.** Only the loaded values go in it, one after another. See [what happens with a gap](../kit/README.md#virtualized-lists-take-items). To jump to options that are not loaded, use the [published Combobox](../combobox/README.md#virtualization).

To virtualize the options, follow [the example of Select](../kit-select/README.md#virtualize-the-options) with the pieces of the combobox.

### Load by pages

Add each page to `[items]` as it arrives, and say in `[total]` how many options there are:

```html
<div
  forCombobox
  [items]="cities()"
  [total]="total()"
  [loop]="cities().length === total()"
  (scrollToIndex)="rows.scrollToIndex($event)"
></div>
```

- **`[total]` changes what is announced.** Screen readers hear "3 of 900" and not "3 of 50". `count()` of `[forComboboxStatus]` gives the same total, and `[forComboboxEmpty]` stays hidden while it is above `0`. With `'unknown'`, for when the server does not say how many there are, both count the loaded ones.
- **It does not change where the keyboard goes.** `End` goes to the last loaded option.
- **Turn `[loop]` off until the last page is loaded**, as above. It is on by default, so `ArrowDown` on the last loaded option goes back to the first one while the next page has not arrived.
- **Ask for the next page before the user reaches the end**, when the last options come into view. `(scrollToIndex)` only emits for the loaded ones.
