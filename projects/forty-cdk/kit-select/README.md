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

| Where                | Difference                                                                                                      |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| `ForSelectContent`   | Stays where you write it. Mounted while the select is closed, it is hidden                                      |
| `[items]`            | Every value, to mount only some options. It replaces `[forSelectVirtualized]` with its inputs, and `[posInSet]` |
| `[isItemDisabled]`   | Whether a value of `[items]` is disabled. The `[disabled]` of an option does not count then                     |
| `[itemToTextValue]`  | What typing looks for in a value of `[items]`. The `[textValue]` of an option does not count then               |
| `(scrollToIndex)`    | On `[forSelect]`. The option at this index has to be shown, and it is not mounted                               |
| `overlay`            | Is `popup`. `overlay.registerAnchor(element)` is `popup.anchor.register(element)`                               |
| `ForSelectOption`    | Has no `id` member                                                                                              |
| `FOR_SELECT_CONTEXT` | Holds `popup` and the list `options` instead of the registration methods                                        |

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

The list opens at the selected value, also when it is far away. Range selection and `[selectionFollowsFocus]` work with `[items]`, which `[forSelectVirtualized]` does not allow.
