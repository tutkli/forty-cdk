import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { provideNativeDateAdapter } from 'forty-cdk/date-adapter';
import { ForDatePicker, ForDatePickerContent, ForDatePickerTrigger } from 'forty-cdk/date-picker';
import { ForDialog } from 'forty-cdk/dialog';
import { ForDrawer } from 'forty-cdk/drawer';
import {
  ForTimePicker,
  ForTimePickerAnchor,
  ForTimePickerContent,
  ForTimePickerOption,
  ForTimePickerTrigger,
  ForTimePickerValue,
} from 'forty-cdk/kit-time-picker';
import { ForTimeField, ForTimeFieldLiteral, ForTimeFieldSegment } from 'forty-cdk/time-field';
import {
  ForTimePicker as PublishedTimePicker,
  ForTimePickerAnchor as PublishedTimePickerAnchor,
  ForTimePickerContent as PublishedTimePickerContent,
  ForTimePickerOption as PublishedTimePickerOption,
  ForTimePickerTrigger as PublishedTimePickerTrigger,
  ForTimePickerValue as PublishedTimePickerValue,
} from 'forty-cdk/time-picker';
import { queryFlag } from './_query-flag';

const TEMPLATE = `
  <input data-testid="before" aria-label="Before" />
  <div
    forTimePicker
    #picker="forTimePicker"
    [(value)]="value"
    [(open)]="open"
    [anatomy]="field ? 'field' : 'trigger'"
    [hourCycle]="24"
    [modal]="modal"
    ariaLabel="Start time"
  >
    <span class="box" data-testid="box" forTimePickerAnchor>
      @if (field) {
        <span forTimeField #time="forTimeField" ariaLabel="Start time">
          @for (segment of time.segments(); track segment.id) {
            @if (segment.isLiteral) {
              <span forTimeFieldLiteral>{{ segment.text }}</span>
            } @else {
              <span forTimeFieldSegment [segment]="segment.type!" [attr.data-testid]="segment.type">{{
                segment.text
              }}</span>
            }
          }
        </span>
      }
      <button data-testid="trigger" forTimePickerTrigger aria-label="Times">
        <span data-testid="value" forTimePickerValue placeholder="Pick a time"></span>
      </button>
    </span>
    @if (open()) {
      <div class="times" data-testid="content" [class.centred]="modal" forTimePickerContent>
        @for (slot of picker.slots(); track slot.id) {
          <div
            class="time"
            forTimePickerOption
            [value]="slot.value"
            [disabled]="slot.disabled"
            [attr.data-testid]="slot.id"
          >
            {{ slot.label }}
          </div>
        }
      </div>
    }
  </div>
  <input data-testid="after" aria-label="After" />`;

const STYLES = `
  .box { display: inline-flex; gap: 8px; margin: 24px 60px; padding: 8px; border: 1px solid #888; }
  .times {
    box-sizing: border-box; width: var(--for-floating-anchor-width); max-height: 200px;
    margin: 0; padding: 0; overflow-y: auto; border: 1px solid #888; background: #fff;
  }
  .times.centred { position: fixed; inset: 0; width: 200px; height: 200px; margin: auto; }
  .time { box-sizing: border-box; height: 32px; padding: 6px 8px; }
  .time[data-highlighted] { background: #ddf; }`;

class Versions {
  protected readonly value = signal<Date | null>(
    queryFlag('empty') ? null : new Date(2026, 5, 15, 14, 30),
  );
  protected readonly open = signal(false);
  protected readonly field = queryFlag('field');
  protected readonly modal = queryFlag('modal');
}

@Component({
  selector: 'app-kit-time-picker-new',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    ForTimeField,
    ForTimeFieldLiteral,
    ForTimeFieldSegment,
    ForTimePicker,
    ForTimePickerAnchor,
    ForTimePickerContent,
    ForTimePickerOption,
    ForTimePickerTrigger,
    ForTimePickerValue,
  ],
  styles: STYLES,
  template: TEMPLATE,
})
class KitVersion extends Versions {}

@Component({
  selector: 'app-kit-time-picker-published',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    ForTimeField,
    ForTimeFieldLiteral,
    ForTimeFieldSegment,
    PublishedTimePicker,
    PublishedTimePickerAnchor,
    PublishedTimePickerContent,
    PublishedTimePickerOption,
    PublishedTimePickerTrigger,
    PublishedTimePickerValue,
  ],
  styles: STYLES,
  template: TEMPLATE,
})
class PublishedVersion extends Versions {}

/**
 * The same time picker from the kit and, with `?published=1`, from `forty-cdk/time-picker`, to
 * compare them. With `?within=dialog`, `drawer` or `date-picker`, one of the kit inside that
 * published overlay.
 */
@Component({
  selector: 'app-kit-time-picker-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ForDatePicker,
    ForDatePickerContent,
    ForDatePickerTrigger,
    ForDialog,
    ForDrawer,
    ForTimePicker,
    ForTimePickerContent,
    ForTimePickerOption,
    ForTimePickerTrigger,
    ForTimePickerValue,
    KitVersion,
    NgTemplateOutlet,
    PublishedVersion,
  ],
  providers: [provideNativeDateAdapter()],
  styles: `
    [forDialog],
    [forDrawer],
    [forDatePickerContent] {
      box-sizing: border-box;
      width: 200px;
      height: 90px;
      overflow: hidden;
      border: 1px solid #888;
      background: #eee;
    }
    [forDialog],
    [forDrawer] {
      position: fixed;
      inset: 80px auto auto 80px;
    }
    [data-testid='inner'] {
      width: 260px;
      max-height: 160px;
      overflow-y: auto;
      background: #fff;
    }
  `,
  template: `
    <ng-template #inner>
      <div forTimePicker #picker="forTimePicker" [hourCycle]="24">
        <button data-testid="time" forTimePickerTrigger>
          <span data-testid="value" forTimePickerValue placeholder="Pick a time"></span>
        </button>
        @if (picker.open()) {
          <div data-testid="inner" forTimePickerContent>
            @for (slot of picker.slots(); track slot.id) {
              <div forTimePickerOption [value]="slot.value" [attr.data-testid]="slot.id">
                {{ slot.label }}
              </div>
            }
          </div>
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
      @case ('date-picker') {
        <div
          forDatePicker
          #date="forDatePicker"
          granularity="minute"
          [(value)]="day"
          [open]="shown()"
          (openChange)="shown.set($event)"
        >
          <button forDatePickerTrigger>Date</button>
          @if (shown()) {
            <div data-testid="outer" forDatePickerContent>
              <div forTimePicker #picker="forTimePicker" [value]="date.value()" [hourCycle]="24">
                <button data-testid="time" forTimePickerTrigger>
                  <span data-testid="value" forTimePickerValue></span>
                </button>
                @if (picker.open()) {
                  <div data-testid="inner" forTimePickerContent>
                    @for (slot of picker.slots(); track slot.id) {
                      <div forTimePickerOption [value]="slot.value" [attr.data-testid]="slot.id">
                        {{ slot.label }}
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          }
        </div>
        <output data-testid="day">{{ day()?.getDate() }} {{ day()?.getHours() }}</output>
      }
      @default {
        @if (published) {
          <app-kit-time-picker-published />
        } @else {
          <app-kit-time-picker-new />
        }
      }
    }
  `,
})
export class KitTimePickerFixture {
  protected readonly published = queryFlag('published');
  protected readonly within = inject(ActivatedRoute).snapshot.queryParamMap.get('within');
  protected readonly shown = signal(true);
  protected readonly day = signal<Date | null>(new Date(2026, 5, 15, 14, 30));
}
