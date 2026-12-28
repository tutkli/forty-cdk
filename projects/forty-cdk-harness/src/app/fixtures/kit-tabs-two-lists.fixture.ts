import { ChangeDetectionStrategy, Component, signal, ViewEncapsulation } from '@angular/core';

import { ForTabs, ForTabsContent, ForTabsList, ForTabsTrigger } from 'forty-cdk/kit-tabs';

/** Tabs of the kit with a list for wide windows and another for narrow ones, one always hidden. */
@Component({
  selector: 'app-kit-tabs-two-lists-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [ForTabs, ForTabsContent, ForTabsList, ForTabsTrigger],
  styles: `
    .narrow {
      display: none;
    }
    @media (width < 600px) {
      .wide {
        display: none;
      }
      .narrow {
        display: block;
      }
    }
    [forTabsContent][data-state='inactive'] {
      display: none;
    }
  `,
  template: `
    <button data-testid="before">Before</button>
    <div forTabs [(value)]="value">
      @for (list of ['wide', 'narrow']; track list) {
        <div forTabsList [ariaLabel]="list" [class]="list">
          @for (tab of tabs; track tab) {
            <button forTabsTrigger [value]="tab" [attr.data-testid]="list + '-' + tab">
              {{ tab }}
            </button>
          }
        </div>
      }
      @for (tab of tabs; track tab) {
        <div forTabsContent [value]="tab" [attr.data-testid]="'panel-' + tab">Panel {{ tab }}</div>
      }
    </div>
  `,
})
export class KitTabsTwoListsFixture {
  protected readonly tabs = ['a', 'b', 'c'];
  protected readonly value = signal<string | null>('b');
}
