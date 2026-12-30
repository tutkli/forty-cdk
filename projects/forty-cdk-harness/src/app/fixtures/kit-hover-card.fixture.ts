import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';
import {
  ForHoverCard as PublishedHoverCard,
  ForHoverCardContent as PublishedHoverCardContent,
  ForHoverCardTrigger as PublishedHoverCardTrigger,
} from 'forty-cdk/hover-card';
import { ForHoverCard, ForHoverCardContent, ForHoverCardTrigger } from 'forty-cdk/kit-hover-card';

const TEMPLATE = `
  <input data-testid="before" aria-label="Before" />
  <div style="overflow: hidden; width: 200px; height: 30px">
    <span forHoverCard #card="forHoverCard" [openDelay]="0" [closeDelay]="0" side="bottom">
      <a data-testid="ada" forHoverCardTrigger href="#ada">Ada</a>
      @if (card.open()) {
        <div forHoverCardContent data-testid="card" style="padding: 24px">
          <button data-testid="follow">Follow</button>
          <div forDropdownMenu [(open)]="menu" side="right" ariaLabel="More">
            <button data-testid="more" forDropdownMenuTrigger>More</button>
            @if (menu()) {
              <div forMenuContent data-testid="menu" style="padding: 8px">
                <button data-testid="share" forMenuItem>Share</button>
              </div>
            }
          </div>
        </div>
      }
    </span>
  </div>
  <button data-testid="after" (click)="presses.set(presses() + 1)">After {{ presses() }}</button>
  <div data-testid="elsewhere" style="margin-top: 260px; height: 40px">Elsewhere</div>
`;

@Component({
  selector: 'app-kit-hover-card-new',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ForHoverCard,
    ForHoverCardContent,
    ForHoverCardTrigger,
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
  ],
  template: TEMPLATE,
})
class KitHoverCardNew {
  protected readonly menu = signal(false);
  protected readonly presses = signal(0);
}

@Component({
  selector: 'app-kit-hover-card-published',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PublishedHoverCard,
    PublishedHoverCardContent,
    PublishedHoverCardTrigger,
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
  ],
  template: TEMPLATE,
})
class KitHoverCardPublished {
  protected readonly menu = signal(false);
  protected readonly presses = signal(0);
}

/** HoverCard on the kit, or the published one with `?published=1`, in the same page. */
@Component({
  selector: 'app-kit-hover-card-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KitHoverCardNew, KitHoverCardPublished],
  template: `
    @if (published) {
      <app-kit-hover-card-published />
    } @else {
      <app-kit-hover-card-new />
    }
  `,
})
export class KitHoverCardFixture {
  protected readonly published = inject(ActivatedRoute).snapshot.queryParamMap.has('published');
}
