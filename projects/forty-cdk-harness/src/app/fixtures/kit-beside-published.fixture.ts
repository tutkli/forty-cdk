import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  inject,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { ForDialog, ForDialogBackdrop } from 'forty-cdk/dialog';
import { ForPopover, ForPopoverContent, ForPopoverTrigger } from 'forty-cdk/popover';
import {
  ForSelect as PublishedSelect,
  ForSelectContent as PublishedSelectContent,
  ForSelectOption as PublishedSelectOption,
  ForSelectTrigger as PublishedSelectTrigger,
} from 'forty-cdk/select';
import { ForToastManager, ForToastViewport } from 'forty-cdk/toast';
import { ForTooltip, ForTooltipContent, ForTooltipTrigger } from 'forty-cdk/tooltip';

import {
  ForCombobox,
  ForComboboxContent,
  ForComboboxInput,
  ForComboboxList,
  ForComboboxOption,
  ForComboboxToggle,
  ForComboboxTrigger,
} from 'forty-cdk/kit-combobox';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';

@Directive({
  selector: '[appKeepsEnter]',
  hostDirectives: [ForComboboxInput],
  host: { '(keydown.enter)': '$event.preventDefault()' },
})
class KeepsEnter {}

/**
 * Surfaces of the kit, which the browser paints in its top layer, mixed with published overlays:
 * what is opened last, a tooltip and a toast have to stay in front. Every surface overlaps the ones
 * it is opened from.
 */
@Component({
  selector: 'app-kit-beside-published-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    ForCombobox,
    ForComboboxContent,
    ForComboboxInput,
    ForComboboxList,
    ForComboboxOption,
    ForComboboxToggle,
    ForComboboxTrigger,
    ForDialog,
    ForDialogBackdrop,
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
    ForPopover,
    ForPopoverContent,
    ForPopoverTrigger,
    ForToastViewport,
    ForTooltip,
    ForTooltipContent,
    ForTooltipTrigger,
    KeepsEnter,
    PublishedSelect,
    PublishedSelectContent,
    PublishedSelectOption,
    PublishedSelectTrigger,
  ],
  styles: `
    .long {
      overflow: auto;
    }
    .leaving {
      animation: leave 300ms;
    }
    @keyframes leave {
      to {
        opacity: 0;
      }
    }
    .surface {
      box-sizing: border-box;
      z-index: 10;
      width: 300px;
      height: 260px;
      padding: 8px;
      background: #eee;
      border: 1px solid #888;
    }
    .front {
      z-index: 50;
      width: 160px;
      height: 80px;
      background: #cfe;
    }
    .front button {
      display: block;
    }
    .tip {
      z-index: 100;
      padding: 4px;
      color: #fff;
      background: #222;
    }
    .dialog {
      position: fixed;
      z-index: 50;
      top: 60px;
      left: 40px;
      width: 420px;
      height: 360px;
      background: #ffd;
    }
    .backdrop {
      position: fixed;
      z-index: 40;
      inset: 0;
      background: rgb(0 0 0 / 30%);
    }
    .toasts {
      position: fixed;
      z-index: 100;
      top: 120px;
      left: 30px;
      width: 200px;
    }
    .toasts [forToast] {
      padding: 8px;
      color: #fff;
      background: #060;
    }
  `,
  template: `
    <button data-testid="show-toast" (click)="toast()">toast</button>
    <button data-testid="show-dialog" (click)="dialog.set(true)">dialog</button>

    <div forCombobox #panel="forCombobox">
      <button forComboboxTrigger data-testid="panel-trigger">Panel</button>
      @if (panel.open()) {
        <div forComboboxContent class="surface" data-testid="panel">
          <input forComboboxInput appKeepsEnter data-testid="panel-input" />
          <div forComboboxList ariaLabel="Places">
            <div forComboboxOption value="a" data-testid="panel-option">
              <span forTooltip #tip="forTooltip" [openDelay]="0" [closeDelay]="0" side="bottom">
                <span forTooltipTrigger data-testid="tip-trigger">Madrid</span>
                @if (tip.open()) {
                  <div forTooltipContent class="tip" data-testid="tip">The capital</div>
                }
              </span>
            </div>
          </div>
          <button data-testid="panel-toast" (click)="toast()">toast</button>
          <button data-testid="panel-dialog" (click)="dialog.set(true)">dialog</button>
          <span forPopover #more="forPopover" ariaLabel="More">
            <button forPopoverTrigger data-testid="more-trigger">more</button>
            @if (more.open()) {
              <div forPopoverContent class="front" side="top" data-testid="more">
                <button data-testid="in-more">in</button>
              </div>
            }
          </span>
          <span forSelect #old="forSelect" ariaLabel="Old">
            <button forSelectTrigger data-testid="old-trigger">old</button>
            @if (old.open()) {
              <div forSelectContent class="front" data-testid="old">
                <div forSelectOption value="x" data-testid="old-option">x</div>
              </div>
            }
          </span>
          <output data-testid="old-value">{{ old.value().join() }}</output>
        </div>
      }
    </div>

    <div forDropdownMenu #sections="forDropdownMenu">
      <button forDropdownMenuTrigger data-testid="sections-trigger">Sections</button>
      @if (sections.open()) {
        <div forMenuContent class="surface" data-testid="sections">
          <button forMenuItem data-testid="go" (activate)="section.focus()">Go</button>
          <button forMenuItem data-testid="stay">Stay</button>
        </div>
      }
    </div>
    <section #section tabindex="-1" data-testid="section">Section</section>

    <div forCombobox #cities="forCombobox" [(value)]="city">
      <input appKeepsEnter data-testid="cities-input" />
      <button
        forComboboxToggle
        data-testid="cities-toggle"
        (click)="toggled.set(cities.open() ? 'open' : 'closed')"
      >
        show
      </button>
      @if (cities.open()) {
        <div forComboboxContent class="surface">
          <div forComboboxOption value="Madrid" data-testid="madrid">Madrid</div>
        </div>
      }
    </div>
    <output data-testid="city">{{ city().join() }}</output>
    <output data-testid="toggled">{{ toggled() }}</output>

    <span forPopover #filter="forPopover" ariaLabel="Filter">
      <button forPopoverTrigger data-testid="filter-trigger">Filter</button>
      @if (filter.open()) {
        <div forPopoverContent class="surface">
          <div forCombobox [open]="true" multiple [commitOnSelect]="false" [(value)]="filtered">
            <input forComboboxInput data-testid="filter-input" />
            <div forComboboxList ariaLabel="States">
              <div forComboboxOption value="new" data-testid="filter-new">New</div>
              <div forComboboxOption value="done" data-testid="filter-done">Done</div>
            </div>
          </div>
        </div>
      }
    </span>
    <output data-testid="filtered">{{ filtered().join() }}</output>

    <span forPopover #conditions="forPopover" ariaLabel="Conditions">
      <button forPopoverTrigger data-testid="conditions-trigger">Conditions</button>
      @if (conditions.open()) {
        <div forPopoverContent class="surface" data-testid="conditions">
          <div forCombobox #question="forCombobox">
            <button forComboboxTrigger data-testid="question-trigger">Question</button>
            @if (question.open()) {
              <div forComboboxContent class="surface">
                <input forComboboxInput data-testid="question-input" />
                <div forComboboxList ariaLabel="Questions">
                  <div forComboboxOption value="a">Age</div>
                </div>
              </div>
            }
          </div>
          <button data-testid="after-question">Apply</button>
        </div>
      }
    </span>

    <div forCombobox #streets="forCombobox">
      <input forComboboxInput aria-label="Street" data-testid="streets-input" />
      @if (streets.open()) {
        <div forComboboxContent class="surface long" animate.leave="leaving" data-testid="streets">
          <div forComboboxList>
            @for (street of longList; track street) {
              <div forComboboxOption [value]="street">{{ street }}</div>
            }
          </div>
        </div>
      }
    </div>
    <button data-testid="after-streets">Next</button>

    @if (dialog()) {
      <div
        forDialog
        class="dialog"
        ariaLabel="Details"
        data-testid="dialog"
        (dismiss)="dialog.set(false)"
      >
        <div forDialogBackdrop class="backdrop" data-testid="backdrop"></div>
        <div forCombobox #inner="forCombobox">
          <button forComboboxTrigger data-testid="inner-trigger">Inner</button>
          @if (inner.open()) {
            <div forComboboxContent class="surface" data-testid="inner">
              <input forComboboxInput data-testid="inner-input" />
              <div forComboboxList ariaLabel="Inner places">
                <div forComboboxOption value="a">
                  <span
                    forTooltip
                    #innerTip="forTooltip"
                    [openDelay]="0"
                    [closeDelay]="0"
                    side="bottom"
                  >
                    <span forTooltipTrigger data-testid="inner-tip-trigger">Madrid</span>
                    @if (innerTip.open()) {
                      <div forTooltipContent class="tip" data-testid="inner-tip">Inside</div>
                    }
                  </span>
                </div>
              </div>
            </div>
          }
        </div>
      </div>
    }

    <div forToastViewport class="toasts" data-testid="toasts"></div>
  `,
})
export class KitBesidePublishedFixture {
  readonly #toasts = inject(ForToastManager);
  protected readonly dialog = signal(false);
  protected readonly city = signal<readonly string[]>([]);
  protected readonly longList = Array.from({ length: 30 }, (_, at) => `Street ${at}`);
  protected readonly toggled = signal('');
  protected readonly filtered = signal<readonly string[]>([]);

  protected toast(): void {
    this.#toasts.show({ title: 'Saved', duration: 0 });
  }
}
