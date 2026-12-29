---
title: Select on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# Select on the kit

[Select](../select/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-select`. It is experimental and can change in any version.

## API

The pieces, inputs and outputs are the published ones. These differ:

| Where                                           | Difference                                                                                                                                                         |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ForSelectContent`                              | Stays where you write it. Mounted while the select is closed, it is hidden                                                                                         |
| `[items]`                                       | Every value, to mount only some options. It replaces `[forSelectVirtualized]` with its inputs, and `[posInSet]`                                                    |
| `[total]`                                       | How many options there are, when `[items]` has only the pages loaded so far. `'unknown'` is valid. It replaces `[totalCount]`: see [Load by pages](#load-by-pages) |
| `[isItemDisabled]`                              | Whether a value of `[items]` is disabled. The `[disabled]` of its option does not count then                                                                       |
| `[itemToTextValue]`                             | What typing looks for in a value of `[items]`. The `[textValue]` of an option does not count then                                                                  |
| `(scrollToIndex)`                               | On `[forSelect]`. The option at this index has to be shown, and it is not mounted                                                                                  |
| `openOverlay()`                                 | On `[forSelect]`. Takes `'first'`, `'last'` or `'selected'`, the default. It was `overlay.openOverlay()`                                                           |
| `overlay`                                       | Is `popup`, with other names: see [From `overlay` to `popup`](#from-overlay-to-popup)                                                                              |
| `ForSelectOption`                               | Has no `id` member. Read it from the element                                                                                                                       |
| `FOR_SELECT_CONTEXT`                            | Holds the root itself, with `popup` and the list `options`. Writing its `value` skips `readonly` and `disabled`: call `activate()` or `selectAll()`                |
| `FOR_SELECT_HOST_DIRECTIVE_INPUTS`, `…_OUTPUTS` | Include the names of `[items]`. There are no `FOR_SELECT_VIRTUALIZED_…` lists                                                                                      |
| Types                                           | There is no `ForSelectOverlayFacade`. `ForSelectCloseReason` comes from here, and has `'press'` too                                                                |
| Codes of the messages                           | Are `FORCDK-KIT-SELECT-…`                                                                                                                                          |

It also behaves differently here:

- **With `multiple`, the list opens at the first selected option of the list.** The published one opens at the one selected first.
- **`Tab` from a control of yours in the list closes it** when there is no other control to go to, also with `[dismissible]="false"`.
- **An option can be any element.** One that is not a `<button>` answers `Enter` and `Space` too.

### From `overlay` to `popup`

| Published                           | Here                                                                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `overlay.openOverlay(on)`           | `openOverlay(on)`                                                                                            |
| `overlay.closeOverlay(reason)`      | `popup.hide(reason)`                                                                                         |
| `overlay.toggle(on)`                | `open() ? popup.hide('press') : openOverlay(on)`                                                             |
| `overlay.lastCloseReason()`         | `popup.closedBy()`. It is `null` when the application closed it, and otherwise one of `ForSelectCloseReason` |
| `overlay.triggerId()`               | `popup.trigger()?.id`                                                                                        |
| `overlay.contentId()`               | `popup.surface()?.id`, only while the list is mounted                                                        |
| `overlay.registerAnchor(element)`   | `popup.anchor.register(element)`                                                                             |
| `overlay.unregisterAnchor(element)` | `popup.anchor.unregister(element)`                                                                           |

### Lists with `[items]`

- **Pass `[]` while the data loads, not `undefined`.** Whether there is `[items]` is read when the list opens. If it arrives later, the keyboard does not reach the options that are not mounted until the list opens again.
- **Give `[itemToLabel]` when the values are ids or objects.** The text of an option is not read, so without it `[forSelectValue]` shows the value and typing looks for it.
- **The list opens at the selected value, also when it is far away**, if that value is in `[items]`. Otherwise the value is kept and the list opens at the first enabled option. There is no `[selectedIndex]` to ask for its page, so load it before the list opens.
- **`[selectionFollowsFocus]` works here too**, and so does the one in `provideForSelectDefaults()`: an app that turns it on for every select changes the value of these lists with the arrows. The published one leaves virtualized lists out of the default and throws in development when you bind it.
- **Range selection, `Ctrl+A` and `selectAll()` reach every enabled value**, mounted or not. `[forSelectVirtualized]` does not allow ranges.
- **An option whose value is not in `[items]`**, such as "Add new…", stays mounted before or after all the others. The arrows reach it, and its own `[disabled]` counts.
- **The keyboard reaches only the values in memory.** To add them as the user scrolls, see [Load by pages](#load-by-pages).
- **Leave no gaps in `[items]`.** Only the loaded values go in it, one after another. See [what happens with a gap](../kit/README.md#virtualized-lists-take-items). To jump to options that are not loaded, use the [published Select](../select/README.md#virtualization).

### Load by pages

Add each page to `[items]` as it arrives, and say in `[total]` how many options there are:

```html
<div
  forSelect
  [items]="cities()"
  [total]="total()"
  [loop]="cities().length === total()"
  (scrollToIndex)="rows.scrollToIndex($event)"
></div>
```

- **`[total]` changes what is announced.** Screen readers hear "3 of 900" and not "3 of 50". Pass `'unknown'` when the server does not say how many there are.
- **It does not change where the keyboard goes.** `End` goes to the last loaded option.
- **Turn `[loop]` off until the last page is loaded**, as above. It is on by default, so `ArrowDown` on the last loaded option goes back to the first one while the next page has not arrived.
- **Ask for the next page before the user reaches the end**, when the last options come into view. `(scrollToIndex)` only emits for the loaded ones.

### Virtualize the options

```ts
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  signal,
  viewChild,
} from '@angular/core';
import {
  ForSelect,
  ForSelectContent,
  ForSelectOption,
  ForSelectTrigger,
  ForSelectValue,
} from 'forty-cdk/kit-select';
import { injectVirtualizer } from 'forty-cdk/virtualization';

@Component({
  selector: 'app-city-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ForSelect, ForSelectContent, ForSelectOption, ForSelectTrigger, ForSelectValue],
  template: `
    <div
      forSelect
      #select="forSelect"
      [(value)]="city"
      [items]="cities"
      (scrollToIndex)="rows.scrollToIndex($event, { align: 'auto' })"
    >
      <button type="button" forSelectTrigger aria-label="City">
        <span forSelectValue></span>
      </button>
      @if (select.open()) {
        <div #scroller forSelectContent style="height: 240px; overflow: auto">
          <div role="none" style="position: relative" [style.height.px]="rows.totalSize()">
            @for (row of rows.virtualItems(); track row.key) {
              <button
                type="button"
                forSelectOption
                [value]="cities[row.index]!"
                style="position: absolute; inset: 0 0 auto; height: 36px"
                [style.transform]="'translateY(' + row.start + 'px)'"
              >
                {{ cities[row.index] }}
              </button>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class CitySelect {
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  protected readonly cities = Array.from({ length: 5000 }, (_, index) => `City ${index + 1}`);
  protected readonly city = signal<readonly string[]>([]);
  protected readonly rows = injectVirtualizer({
    count: signal(this.cities.length),
    estimateSize: () => 36,
    scrollElement: computed(() => this.scroller()?.nativeElement ?? null),
  });
}
```
