import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  signal,
  viewChild,
} from '@angular/core';
import {
  ForCombobox,
  ForComboboxContent,
  ForComboboxInput,
  ForComboboxOption,
} from 'forty-cdk/kit-combobox';
import { injectVirtualizer } from 'forty-cdk/virtualization';

@Component({
  selector: 'app-kit-combobox-virtualized-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ForCombobox, ForComboboxContent, ForComboboxInput, ForComboboxOption],
  template: `
    <div
      forCombobox
      #combobox="forCombobox"
      [items]="items"
      (scrollToIndex)="rows.scrollToIndex($event, { align: 'auto' })"
    >
      <input forComboboxInput data-testid="input" aria-label="Items" />
      @if (combobox.open()) {
        <div
          #scroller
          forComboboxContent
          data-testid="content"
          style="overflow: auto; height: 300px; width: 240px"
        >
          <div role="none" style="position: relative" [style.height.px]="rows.totalSize()">
            @for (row of rows.virtualItems(); track row.key) {
              <div
                forComboboxOption
                [value]="items[row.index]!"
                [attr.data-index]="row.index"
                style="position: absolute; inset: 0 0 auto; height: 36px"
                [style.transform]="'translateY(' + row.start + 'px)'"
              >
                {{ items[row.index] }}
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class KitComboboxVirtualizedFixture {
  protected readonly items = Array.from({ length: 1000 }, (_, index) => `Item ${index}`);
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  protected readonly rows = injectVirtualizer({
    count: signal(this.items.length),
    estimateSize: () => 36,
    scrollElement: computed(() => this.scroller()?.nativeElement ?? null),
  });
}
