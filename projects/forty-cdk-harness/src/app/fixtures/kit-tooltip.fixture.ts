import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';
import {
  ForTooltip as PublishedTooltip,
  ForTooltipContent as PublishedTooltipContent,
  ForTooltipTrigger as PublishedTooltipTrigger,
} from 'forty-cdk/tooltip';
import { ForTooltip, ForTooltipContent, ForTooltipTrigger } from 'forty-cdk/kit-tooltip';

const TEMPLATE = `
  <input data-testid="before" aria-label="Before" />
  <div style="overflow: hidden; width: 200px; height: 40px">
    <span forTooltip #tip="forTooltip" [openDelay]="0" [closeDelay]="0" side="bottom">
      <button data-testid="save" forTooltipTrigger (click)="presses.set(presses() + 1)">
        Save
        @if (tip.open()) {
          <span forTooltipContent data-testid="save-tip" style="padding: 8px">Writes the file</span>
        }
      </button>
    </span>
  </div>
  <output data-testid="presses">{{ presses() }}</output>
  <div style="display: flex; gap: 240px; padding: 60px 40px">
    <div forDropdownMenu [(open)]="menu" ariaLabel="More">
      <button data-testid="more" forDropdownMenuTrigger>More</button>
      @if (menu()) {
        <div forMenuContent data-testid="menu">
          <span forTooltip #copy="forTooltip" [openDelay]="0" [closeDelay]="0" side="bottom">
            <button data-testid="copy" forMenuItem forTooltipTrigger>
              Copy
              @if (copy.open()) {
                <span forTooltipContent data-testid="copy-tip">To the clipboard</span>
              }
            </button>
          </span>
        </div>
      }
    </div>
    <span forTooltip #info="forTooltip" [openDelay]="0" [closeDelay]="0">
      <button data-testid="info" forTooltipTrigger>Info</button>
      @if (info.open()) {
        <span forTooltipContent data-testid="info-tip">About it</span>
      }
    </span>
  </div>
`;

@Component({
  selector: 'app-kit-tooltip-new',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ForTooltip,
    ForTooltipContent,
    ForTooltipTrigger,
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
  ],
  template: TEMPLATE,
})
class KitTooltipNew {
  protected readonly menu = signal(false);
  protected readonly presses = signal(0);
}

@Component({
  selector: 'app-kit-tooltip-published',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PublishedTooltip,
    PublishedTooltipContent,
    PublishedTooltipTrigger,
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
  ],
  template: TEMPLATE,
})
class KitTooltipPublished {
  protected readonly menu = signal(false);
  protected readonly presses = signal(0);
}

/** Tooltip on the kit, or the published one with `?published=1`, in the same page. */
@Component({
  selector: 'app-kit-tooltip-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KitTooltipNew, KitTooltipPublished],
  template: `
    @if (published) {
      <app-kit-tooltip-published />
    } @else {
      <app-kit-tooltip-new />
    }
  `,
})
export class KitTooltipFixture {
  protected readonly published = inject(ActivatedRoute).snapshot.queryParamMap.has('published');
}
