import { NgTemplateOutlet } from '@angular/common';
import { Component, signal } from '@angular/core';

import { ForDialog } from 'forty-cdk/dialog';
import { ForDrawer } from 'forty-cdk/drawer';
import { ForHoverCard, ForHoverCardContent, ForHoverCardTrigger } from 'forty-cdk/hover-card';
import { ForPopover, ForPopoverContent, ForPopoverTrigger } from 'forty-cdk/popover';
import { ForTooltip, ForTooltipContent, ForTooltipTrigger } from 'forty-cdk/tooltip';

import { afterEachOverlayCleanup, flush, renderHost } from '../test-utils';

type Overlay = 'dialog' | 'non-modal-dialog' | 'drawer' | 'popover';
type Trigger = 'tooltip' | 'hover-card';

@Component({
  imports: [
    NgTemplateOutlet,
    ForDialog,
    ForDrawer,
    ForPopover,
    ForPopoverTrigger,
    ForPopoverContent,
    ForTooltip,
    ForTooltipTrigger,
    ForTooltipContent,
    ForHoverCard,
    ForHoverCardTrigger,
    ForHoverCardContent,
  ],
  template: `
    <ng-template #body>
      @let kind = trigger();
      @switch (kind) {
        @case ('tooltip') {
          <div forTooltip [(open)]="hintOpen" [openDelay]="0" [closeDelay]="0">
            <button id="first" type="button" forTooltipTrigger aria-label="Close">×</button>
            @if (hintOpen()) {
              <div forTooltipContent>Close</div>
            }
          </div>
        }
        @case ('hover-card') {
          <span forHoverCard [(open)]="hintOpen" [openDelay]="0" [closeDelay]="0">
            <a id="first" forHoverCardTrigger href="/profile">Profile</a>
            @if (hintOpen()) {
              <div forHoverCardContent>Card</div>
            }
          </span>
        }
        @default never;
      }
      <button id="second" type="button">Save</button>
    </ng-template>

    @let surface = overlay();
    @switch (surface) {
      @case ('dialog') {
        @if (open()) {
          <div forDialog ariaLabel="Settings" (dismiss)="open.set(false)">
            <ng-container [ngTemplateOutlet]="body" />
          </div>
        }
      }
      @case ('non-modal-dialog') {
        @if (open()) {
          <div forDialog [modal]="false" ariaLabel="Settings" (dismiss)="open.set(false)">
            <ng-container [ngTemplateOutlet]="body" />
          </div>
        }
      }
      @case ('drawer') {
        @if (open()) {
          <div forDrawer ariaLabel="Settings" (dismiss)="open.set(false)">
            <ng-container [ngTemplateOutlet]="body" />
          </div>
        }
      }
      @case ('popover') {
        <div forPopover [(open)]="open">
          <button id="opener" type="button" forPopoverTrigger>Open</button>
          @if (open()) {
            <div forPopoverContent>
              <ng-container [ngTemplateOutlet]="body" />
            </div>
          }
        </div>
      }
      @default never;
    }
    <button id="outside" type="button">Outside</button>
  `,
})
class OverlayHost {
  readonly overlay = signal<Overlay>('dialog');
  readonly trigger = signal<Trigger>('tooltip');
  readonly open = signal(false);
  readonly hintOpen = signal(false);
}

const OVERLAYS: readonly Overlay[] = ['dialog', 'non-modal-dialog', 'drawer', 'popover'];
const TRIGGERS: readonly Trigger[] = ['tooltip', 'hover-card'];

async function openOverlay(
  overlay: Overlay,
  trigger: Trigger,
): Promise<ReturnType<typeof renderHost<OverlayHost>>> {
  const r = renderHost(OverlayHost);
  r.instance.overlay.set(overlay);
  r.instance.trigger.set(trigger);
  await flush(r.fixture);
  document.querySelector<HTMLElement>('#outside')!.focus();
  r.instance.open.set(true);
  await flush(r.fixture);
  return r;
}

describe('initial focus an overlay moves onto a hover trigger (#2862)', () => {
  afterEachOverlayCleanup();

  for (const overlay of OVERLAYS) {
    for (const trigger of TRIGGERS) {
      describe(`${trigger} trigger first in a ${overlay}`, () => {
        it('receives the initial focus without opening', async () => {
          const r = await openOverlay(overlay, trigger);

          expect(document.activeElement?.id).toBe('first');
          expect(r.instance.hintOpen()).toBe(false);
        });

        it('opens on a later focus move inside the overlay', async () => {
          const r = await openOverlay(overlay, trigger);

          document.querySelector<HTMLElement>('#second')!.focus();
          await flush(r.fixture);
          document.querySelector<HTMLElement>('#first')!.focus();
          await flush(r.fixture);

          expect(r.instance.hintOpen()).toBe(true);
        });
      });
    }
  }
});
