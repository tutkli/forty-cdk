import { ChangeDetectionStrategy, Component, signal, ViewEncapsulation } from '@angular/core';

import {
  ForSelect,
  ForSelectContent,
  ForSelectOption,
  ForSelectTrigger,
  ForSelectValue,
} from 'forty-cdk/kit-select';

/**
 * A modal Select of the kit between two buttons, to see where focus goes when it closes. `closes`
 * counts the times it was about to return focus.
 */
@Component({
  selector: 'app-kit-select-modal-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [ForSelect, ForSelectContent, ForSelectOption, ForSelectTrigger, ForSelectValue],
  styles: `
    .sheet {
      position: fixed;
      inset: auto 0 0;
      width: auto;
      background: #eee;
    }
    .sheet button {
      display: block;
    }
  `,
  template: `
    <button data-testid="before">Before</button>
    <div
      forSelect
      modal
      #select="forSelect"
      [(value)]="value"
      (autoFocusOnClose)="closes.set(closes() + 1)"
    >
      <button forSelectTrigger aria-label="Fruit" data-testid="trigger">
        <span forSelectValue placeholder="none"></span>
      </button>
      @if (select.open()) {
        <div forSelectContent class="sheet" data-testid="content">
          <button forSelectOption value="apple" data-testid="apple">Apple</button>
          <button forSelectOption value="banana" data-testid="banana">Banana</button>
        </div>
      }
    </div>
    <button data-testid="after">After</button>
    <output data-testid="closes">{{ closes() }}</output>
  `,
})
export class KitSelectModalFixture {
  protected readonly value = signal<readonly string[]>([]);
  protected readonly closes = signal(0);
}
