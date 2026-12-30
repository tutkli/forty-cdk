import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ForDialog } from 'forty-cdk/dialog';
import { ForDrawer } from 'forty-cdk/drawer';
import {
  ForPopover,
  ForPopoverAnchor,
  ForPopoverArrow,
  ForPopoverClose,
  ForPopoverContent,
  ForPopoverInitialFocus,
  ForPopoverTrigger,
} from 'forty-cdk/kit-popover';
import {
  ForPopover as PublishedPopover,
  ForPopoverAnchor as PublishedPopoverAnchor,
  ForPopoverArrow as PublishedPopoverArrow,
  ForPopoverClose as PublishedPopoverClose,
  ForPopoverContent as PublishedPopoverContent,
  ForPopoverInitialFocus as PublishedPopoverInitialFocus,
  ForPopoverTrigger as PublishedPopoverTrigger,
} from 'forty-cdk/popover';
import { queryFlag } from './_query-flag';

const TEMPLATE = `
  <input data-testid="before" aria-label="Before" />
  <div class="row" [class.at-edge]="atEdge" [attr.dir]="rtl ? 'rtl' : null">
    <div forPopover [(open)]="open" [side]="side" [align]="rtl ? 'start' : 'center'" [arrowPadding]="12" ariaLabel="Filters">
      <span class="phrase" data-testid="anchor">
        @if (anchored) {
          <span forPopoverAnchor data-testid="phrase">Anchored phrase</span>
        }
        <button data-testid="trigger" forPopoverTrigger>Filters</button>
      </span>
      @if (open()) {
        <div class="card" data-testid="content" forPopoverContent>
          <button data-testid="close" forPopoverClose>Close</button>
          <button data-testid="apply" forPopoverInitialFocus>Apply</button>
          <span class="arrow" data-testid="arrow" forPopoverArrow></span>
        </div>
      }
    </div>
  </div>
  <input data-testid="after" aria-label="After" />`;

const STYLES = `
  .row { display: flex; justify-content: center; padding: 160px 0; }
  .row.at-edge { justify-content: flex-start; }
  .card {
    box-sizing: border-box; width: 240px; padding: 12px;
    border: 1px solid #888; background: #fff;
    --for-floating-arrow-offset: -6px;
  }
  .arrow { width: 12px; height: 12px; background: #555; }`;

class Versions {
  protected readonly open = signal(false);
  protected readonly atEdge = queryFlag('atEdge');
  protected readonly anchored = queryFlag('anchored');
  protected readonly rtl = queryFlag('rtl');
  protected readonly side = (inject(ActivatedRoute).snapshot.queryParamMap.get('side') ??
    'bottom') as 'top' | 'right' | 'bottom' | 'left';
}

@Component({
  selector: 'app-kit-popover-new',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    ForPopover,
    ForPopoverAnchor,
    ForPopoverArrow,
    ForPopoverClose,
    ForPopoverContent,
    ForPopoverInitialFocus,
    ForPopoverTrigger,
  ],
  styles: STYLES,
  template: TEMPLATE,
})
class KitVersion extends Versions {}

@Component({
  selector: 'app-kit-popover-published',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    PublishedPopover,
    PublishedPopoverAnchor,
    PublishedPopoverArrow,
    PublishedPopoverClose,
    PublishedPopoverContent,
    PublishedPopoverInitialFocus,
    PublishedPopoverTrigger,
  ],
  styles: STYLES,
  template: TEMPLATE,
})
class PublishedVersion extends Versions {}

/**
 * The same popover from the kit and, with `?published=1`, from `forty-cdk/popover`, to compare them.
 * With `?within=dialog` or `?within=drawer`, one of the kit inside that published overlay.
 */
@Component({
  selector: 'app-kit-popover-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ForDialog,
    ForDrawer,
    ForPopover,
    ForPopoverContent,
    ForPopoverTrigger,
    KitVersion,
    NgTemplateOutlet,
    PublishedVersion,
  ],
  styles: `
    [forDialog],
    [forDrawer] {
      position: fixed;
      inset: 80px auto auto 80px;
      width: 200px;
      height: 90px;
      overflow: hidden;
      border: 1px solid #888;
      background: #eee;
    }
    [data-testid='inner'] {
      width: 260px;
      height: 120px;
      background: #fff;
    }
  `,
  template: `
    <ng-template #inner>
      <div forPopover #popover="forPopover" ariaLabel="Help">
        <button data-testid="help" forPopoverTrigger>Help</button>
        @if (popover.open()) {
          <div data-testid="inner" forPopoverContent><button data-testid="ok">OK</button></div>
        }
      </div>
    </ng-template>
    @switch (within) {
      @case ('dialog') {
        @if (shown()) {
          <div forDialog data-testid="outer" ariaLabel="Outer" (dismiss)="shown.set(false)">
            <ng-container [ngTemplateOutlet]="inner" />
          </div>
        }
      }
      @case ('drawer') {
        @if (shown()) {
          <div forDrawer data-testid="outer" ariaLabel="Outer" (dismiss)="shown.set(false)">
            <ng-container [ngTemplateOutlet]="inner" />
          </div>
        }
      }
      @default {
        @if (published) {
          <app-kit-popover-published />
        } @else {
          <app-kit-popover-new />
        }
      }
    }
  `,
})
export class KitPopoverFixture {
  protected readonly published = queryFlag('published');
  protected readonly within = inject(ActivatedRoute).snapshot.queryParamMap.get('within');
  protected readonly shown = signal(true);
}
