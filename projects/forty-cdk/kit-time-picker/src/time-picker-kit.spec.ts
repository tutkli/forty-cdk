import { Component, signal, viewChild } from '@angular/core';

import { ForDatePicker, ForDatePickerContent, ForDatePickerTrigger } from 'forty-cdk/date-picker';
import { provideNativeDateAdapter } from 'forty-cdk/date-adapter';
import { ForDialog } from 'forty-cdk/dialog';
import { pressKey } from 'forty-cdk/testing';

import {
  afterEachOverlayCleanup,
  flush,
  pointerDownOn,
  renderHost,
  stubPopover,
} from '../../src/test-utils';
import { slotSearch } from './slot-search';
import { ForTimePicker } from './time-picker';
import { ForTimePickerContent } from './time-picker-content';
import type { ForTimePickerInitialFocus } from './time-picker-context';
import { ForTimePickerOption } from './time-picker-option';
import { ForTimePickerTrigger } from './time-picker-trigger';
import { ForTimePickerValue } from './time-picker-value';

stubPopover();

const PIECES = [
  ForTimePicker,
  ForTimePickerContent,
  ForTimePickerOption,
  ForTimePickerTrigger,
  ForTimePickerValue,
];
const q = (selector: string): HTMLElement => document.querySelector<HTMLElement>(selector)!;
const timeOf = (date: Date | null): string | null =>
  date && [date.getHours(), date.getMinutes()].map((n) => `${n}`.padStart(2, '0')).join(':');

@Component({
  host: { 'data-fixture': 'kit-time-picker' },
  imports: PIECES,
  providers: [provideNativeDateAdapter()],
  template: `
    <button id="before">Before</button>
    <div
      forTimePicker
      #picker="forTimePicker"
      [(value)]="value"
      [(open)]="open"
      [hourCycle]="24"
      [modal]="modal()"
      [readonly]="readonly()"
      [disabled]="disabled()"
    >
      <button forTimePickerTrigger><span forTimePickerValue></span></button>
      @if (picker.open()) {
        <div forTimePickerContent>
          @for (slot of picker.slots(); track slot.id) {
            <div forTimePickerOption [value]="slot.value" [id]="slot.id">{{ slot.label }}</div>
          }
        </div>
      }
    </div>
  `,
})
class PickerHost {
  readonly picker = viewChild.required<ForTimePicker<Date>>('picker');
  readonly value = signal<Date | null>(null);
  readonly open = signal(false);
  readonly modal = signal(false);
  readonly readonly = signal(false);
  readonly disabled = signal(false);
}

@Component({
  host: { 'data-fixture': 'kit-time-picker-in-a-date-picker' },
  imports: [...PIECES, ForDatePicker, ForDatePickerContent, ForDatePickerTrigger],
  providers: [provideNativeDateAdapter()],
  template: `
    <div
      forDatePicker
      #date="forDatePicker"
      granularity="minute"
      [(value)]="value"
      [open]="true"
      [readonly]="readonly()"
      [disabled]="disabled()"
    >
      <button forDatePickerTrigger>Date</button>
      <div forDatePickerContent>
        <div forTimePicker #time="forTimePicker" [value]="date.value()" [hourCycle]="24">
          <button forTimePickerTrigger>Time</button>
          @if (time.open()) {
            <div forTimePickerContent>
              @for (slot of time.slots(); track slot.id) {
                <div forTimePickerOption [value]="slot.value" [id]="slot.id">{{ slot.label }}</div>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
class DatePickerHost {
  readonly value = signal<Date | null>(new Date(2026, 5, 15, 14, 30));
  readonly readonly = signal(false);
  readonly disabled = signal(false);
}

@Component({
  host: { 'data-fixture': 'kit-time-picker-in-a-dialog' },
  imports: [...PIECES, ForDialog],
  providers: [provideNativeDateAdapter()],
  template: `
    @if (shown()) {
      <div forDialog ariaLabel="Meeting" (dismiss)="shown.set(false)">
        <div forTimePicker #time="forTimePicker" [step]="60">
          <button forTimePickerTrigger>Time</button>
          @if (time.open()) {
            <div forTimePickerContent>
              @for (slot of time.slots(); track slot.id) {
                <div forTimePickerOption [value]="slot.value">{{ slot.label }}</div>
              }
            </div>
          }
        </div>
      </div>
    }
  `,
})
class DialogHost {
  readonly shown = signal(true);
}

describe('ForTimePicker on the kit', () => {
  afterEachOverlayCleanup();

  describe('openOverlay()', () => {
    const slotOpenedOn = async (on?: ForTimePickerInitialFocus): Promise<string> => {
      const { fixture, instance } = renderHost(PickerHost);
      instance.value.set(new Date(2026, 0, 1, 9, 30));
      await flush(fixture);
      instance.picker().openOverlay(on);
      await flush(fixture);
      return document.activeElement!.textContent.trim();
    };

    it.each([
      [undefined, '09:30'],
      ['first', '00:00'],
      ['last', '23:30'],
    ] as const)('takes the user to %s', async (on, time) => {
      expect(await slotOpenedOn(on)).toBe(time);
    });

    it('does nothing while disabled', async () => {
      const { fixture, instance } = renderHost(PickerHost);
      instance.disabled.set(true);
      await flush(fixture);
      instance.picker().openOverlay('last');
      await flush(fixture);
      expect(instance.open()).toBe(false);
      expect(instance.picker().opensOn()).toBe('selected');
    });
  });

  describe('popup.closedBy()', () => {
    const openPicker = async () => {
      const rendered = renderHost(PickerHost);
      q('[forTimePickerTrigger]').click();
      await flush(rendered.fixture);
      return { ...rendered, closedBy: () => rendered.instance.picker().popup.closedBy() };
    };

    it("is 'select' after choosing a time", async () => {
      const { fixture, closedBy } = await openPicker();
      q('#slot-32400').click();
      await flush(fixture);
      expect(closedBy()).toBe('select');
    });

    it("is 'tab' after Tab, which selects the time the user is on", async () => {
      const { fixture, instance, closedBy } = await openPicker();
      q('#slot-32400').focus();
      pressKey(q('#slot-32400'), 'Tab');
      await flush(fixture);
      expect(closedBy()).toBe('tab');
      expect(timeOf(instance.value())).toBe('09:00');
    });

    it('is null when the application closed it', async () => {
      const { fixture, instance, closedBy } = await openPicker();
      instance.open.set(false);
      await flush(fixture);
      expect(closedBy()).toBeNull();
    });
  });

  it('select() leaves the list open, and does nothing while read-only', async () => {
    const { fixture, instance } = renderHost(PickerHost);
    instance.open.set(true);
    await flush(fixture);
    const [first, second] = instance.picker().slots();

    instance.picker().select(second!.value);
    await flush(fixture);
    expect(timeOf(instance.value())).toBe('00:30');
    expect(instance.open()).toBe(true);

    instance.readonly.set(true);
    await flush(fixture);
    instance.picker().select(first!.value);
    expect(timeOf(instance.value())).toBe('00:30');
  });

  it('makes the page inert and places nothing while [modal]', async () => {
    const { fixture, instance } = renderHost(PickerHost);
    instance.modal.set(true);
    await flush(fixture);
    q('[forTimePickerTrigger]').click();
    await flush(fixture);

    const content = q('[forTimePickerContent]');
    expect(content.dataset['side']).toBeUndefined();
    expect(content.closest('[inert]')).toBeNull();
    expect(q('#before').closest('[inert]')).not.toBeNull();

    pressKey(document.activeElement!, 'Escape');
    await flush(fixture);
    expect(q('#before').closest('[inert]')).toBeNull();
    expect(document.activeElement).toBe(q('[forTimePickerTrigger]'));
  });

  describe('inside a published DatePicker', () => {
    const open = async (set: (host: DatePickerHost) => void = () => undefined) => {
      const rendered = renderHost(DatePickerHost);
      set(rendered.instance);
      await flush(rendered.fixture);
      q('[forTimePickerTrigger]').click();
      await flush(rendered.fixture);
      return rendered;
    };

    it('changes the time and keeps the date', async () => {
      const { fixture, instance } = await open();
      expect(document.activeElement).toBe(q('#slot-52200'));
      q('#slot-32400').click();
      await flush(fixture);
      expect(instance.value()).toEqual(new Date(2026, 5, 15, 9, 0));
      expect(q('[forDatePickerContent]')).not.toBeNull();
    });

    it('keeps the date picker open after Escape in the list', async () => {
      const { fixture } = await open();
      pressKey(document.activeElement!, 'Escape');
      await flush(fixture);
      expect(q('[forTimePickerContent]')).toBeNull();
      expect(q('[forDatePickerContent]').dataset['state']).toBe('open');
    });

    it('selects nothing while the date picker is read-only', async () => {
      const { fixture, instance } = await open((host) => host.readonly.set(true));
      q('#slot-32400').click();
      await flush(fixture);
      expect(timeOf(instance.value())).toBe('14:30');
    });

    it('does not open while the date picker is disabled', async () => {
      await open((host) => host.disabled.set(true));
      expect(q('[forTimePickerContent]')).toBeNull();
    });
  });

  describe('inside a published Dialog', () => {
    const open = async () => {
      const rendered = renderHost(DialogHost);
      await flush(rendered.fixture);
      q('[forTimePickerTrigger]').click();
      await flush(rendered.fixture);
      expect(q('[forTimePickerContent]')).not.toBeNull();
      return rendered;
    };

    it('closes alone with Escape', async () => {
      const { fixture, instance } = await open();
      pressKey(document.activeElement!, 'Escape');
      await flush(fixture);
      expect(q('[forTimePickerContent]')).toBeNull();
      expect(instance.shown()).toBe(true);
      expect(document.activeElement).toBe(q('[forTimePickerTrigger]'));
    });

    it('closes alone with a press outside both', async () => {
      const { fixture, instance } = await open();
      pointerDownOn(document.body);
      await flush(fixture);
      expect(q('[forTimePickerContent]')).toBeNull();
      expect(instance.shown()).toBe(true);
    });
  });
});

describe('slotSearch()', () => {
  it.each([
    ['06:30', ['06:30', '6:30']],
    ['16:30', ['16:30']],
    ['00:30', ['00:30', '0:30']],
    ['a.m. 09:00', ['a.m. 09:00', 'a.m. 9:00']],
  ])('finds %s by %j', (label, texts) => {
    expect(slotSearch(label)).toEqual(texts);
  });
});
