import { Component, signal, type Type, type WritableSignal } from '@angular/core';

import { afterEachOverlayCleanup, renderHost } from '../test-utils';

import {
  ForCombobox,
  ForComboboxContent,
  ForComboboxInput,
  ForComboboxList,
  ForComboboxTrigger,
} from 'forty-cdk/combobox';
import { ForDatePicker, ForDatePickerContent, ForDatePickerTrigger } from 'forty-cdk/date-picker';
import { ForField, ForLabel } from 'forty-cdk/field';
import { ForSelect, ForSelectContent, ForSelectTrigger } from 'forty-cdk/select';
import { provideNativeDateAdapter } from 'forty-cdk/shared';
import { ForTimePicker, ForTimePickerContent, ForTimePickerTrigger } from 'forty-cdk/time-picker';
import {
  ForCombobox as KitCombobox,
  ForComboboxContent as KitComboboxContent,
  ForComboboxInput as KitComboboxInput,
  ForComboboxList as KitComboboxList,
  ForComboboxTrigger as KitComboboxTrigger,
} from 'forty-cdk/kit-combobox';
import {
  ForSelect as KitSelect,
  ForSelectContent as KitSelectContent,
  ForSelectTrigger as KitSelectTrigger,
} from 'forty-cdk/kit-select';
import {
  ForTimePicker as KitTimePicker,
  ForTimePickerContent as KitTimePickerContent,
  ForTimePickerTrigger as KitTimePickerTrigger,
} from 'forty-cdk/kit-time-picker';

interface PopupHost {
  readonly labelled: WritableSignal<boolean>;
  readonly name: WritableSignal<string | null>;
  readonly open: WritableSignal<boolean>;
}

@Component({
  imports: [ForField, ForLabel, ForSelect, ForSelectTrigger, ForSelectContent],
  template: `
    <div forField>
      @if (labelled()) {
        <span forLabel id="label">Label</span>
      }
      <div forSelect [(open)]="open">
        <button forSelectTrigger id="control" [attr.aria-label]="name()">Value</button>
        @if (open()) {
          <div forSelectContent data-test-id="popup"></div>
        }
      </div>
    </div>
  `,
})
class SelectHost implements PopupHost {
  readonly labelled = signal(false);
  readonly name = signal<string | null>(null);
  readonly open = signal(false);
}

@Component({
  host: { 'data-fixture': 'kit-select' },
  imports: [ForField, ForLabel, KitSelect, KitSelectTrigger, KitSelectContent],
  template: `
    <div forField>
      @if (labelled()) {
        <span forLabel id="label">Label</span>
      }
      <div forSelect [(open)]="open">
        <button forSelectTrigger id="control" [attr.aria-label]="name()">Value</button>
        @if (open()) {
          <div forSelectContent data-test-id="popup"></div>
        }
      </div>
    </div>
  `,
})
class KitSelectHost implements PopupHost {
  readonly labelled = signal(false);
  readonly name = signal<string | null>(null);
  readonly open = signal(false);
}

@Component({
  imports: [ForField, ForLabel, ForCombobox, ForComboboxInput, ForComboboxContent],
  template: `
    <div forField>
      @if (labelled()) {
        <span forLabel id="label">Label</span>
      }
      <div forCombobox [(open)]="open">
        <input forComboboxInput id="control" [attr.aria-label]="name()" />
        @if (open()) {
          <div forComboboxContent data-test-id="popup"></div>
        }
      </div>
    </div>
  `,
})
class ComboboxHost implements PopupHost {
  readonly labelled = signal(false);
  readonly name = signal<string | null>(null);
  readonly open = signal(false);
}

@Component({
  host: { 'data-fixture': 'kit-combobox' },
  imports: [ForField, ForLabel, KitCombobox, KitComboboxInput, KitComboboxContent],
  template: `
    <div forField>
      @if (labelled()) {
        <span forLabel id="label">Label</span>
      }
      <div forCombobox [(open)]="open">
        <input forComboboxInput id="control" [attr.aria-label]="name()" />
        @if (open()) {
          <div forComboboxContent data-test-id="popup"></div>
        }
      </div>
    </div>
  `,
})
class KitComboboxHost implements PopupHost {
  readonly labelled = signal(false);
  readonly name = signal<string | null>(null);
  readonly open = signal(false);
}

@Component({
  imports: [ForField, ForLabel, ForCombobox, ForComboboxInput, ForComboboxContent, ForComboboxList],
  template: `
    <div forField>
      @if (labelled()) {
        <span forLabel id="label">Label</span>
      }
      <div forCombobox [(open)]="open">
        <input forComboboxInput id="control" [attr.aria-label]="name()" />
        @if (open()) {
          <div forComboboxContent>
            <div forComboboxList data-test-id="popup"></div>
          </div>
        }
      </div>
    </div>
  `,
})
class ComboboxListHost implements PopupHost {
  readonly labelled = signal(false);
  readonly name = signal<string | null>(null);
  readonly open = signal(false);
}

@Component({
  host: { 'data-fixture': 'kit-combobox-list' },
  imports: [ForField, ForLabel, KitCombobox, KitComboboxInput, KitComboboxContent, KitComboboxList],
  template: `
    <div forField>
      @if (labelled()) {
        <span forLabel id="label">Label</span>
      }
      <div forCombobox [(open)]="open">
        <input forComboboxInput id="control" [attr.aria-label]="name()" />
        @if (open()) {
          <div forComboboxContent>
            <div forComboboxList data-test-id="popup"></div>
          </div>
        }
      </div>
    </div>
  `,
})
class KitComboboxListHost implements PopupHost {
  readonly labelled = signal(false);
  readonly name = signal<string | null>(null);
  readonly open = signal(false);
}

@Component({
  imports: [
    ForField,
    ForLabel,
    ForCombobox,
    ForComboboxTrigger,
    ForComboboxInput,
    ForComboboxContent,
    ForComboboxList,
  ],
  template: `
    <div forField>
      @if (labelled()) {
        <span forLabel id="label">Label</span>
      }
      <div forCombobox [(open)]="open">
        <button forComboboxTrigger id="control" [attr.aria-label]="name()">Value</button>
        @if (open()) {
          <div forComboboxContent data-test-id="popup">
            <input forComboboxInput id="search" />
            <div forComboboxList></div>
          </div>
        }
      </div>
    </div>
  `,
})
class PickerHost implements PopupHost {
  readonly labelled = signal(false);
  readonly name = signal<string | null>(null);
  readonly open = signal(false);
}

@Component({
  host: { 'data-fixture': 'kit-picker' },
  imports: [
    ForField,
    ForLabel,
    KitCombobox,
    KitComboboxTrigger,
    KitComboboxInput,
    KitComboboxContent,
    KitComboboxList,
  ],
  template: `
    <div forField>
      @if (labelled()) {
        <span forLabel id="label">Label</span>
      }
      <div forCombobox [(open)]="open">
        <button forComboboxTrigger id="control" [attr.aria-label]="name()">Value</button>
        @if (open()) {
          <div forComboboxContent data-test-id="popup">
            <input forComboboxInput id="search" />
            <div forComboboxList></div>
          </div>
        }
      </div>
    </div>
  `,
})
class KitPickerHost implements PopupHost {
  readonly labelled = signal(false);
  readonly name = signal<string | null>(null);
  readonly open = signal(false);
}

@Component({
  imports: [ForField, ForLabel, ForDatePicker, ForDatePickerTrigger, ForDatePickerContent],
  providers: [provideNativeDateAdapter()],
  template: `
    <div forField>
      @if (labelled()) {
        <span forLabel id="label">Label</span>
      }
      <div forDatePicker [(open)]="open">
        <button forDatePickerTrigger id="control" [attr.aria-label]="name()">Value</button>
        @if (open()) {
          <div forDatePickerContent data-test-id="popup"></div>
        }
      </div>
    </div>
  `,
})
class DatePickerHost implements PopupHost {
  readonly labelled = signal(false);
  readonly name = signal<string | null>(null);
  readonly open = signal(false);
}

@Component({
  imports: [ForField, ForLabel, ForTimePicker, ForTimePickerTrigger, ForTimePickerContent],
  providers: [provideNativeDateAdapter()],
  template: `
    <div forField>
      @if (labelled()) {
        <span forLabel id="label">Label</span>
      }
      <div forTimePicker [(open)]="open">
        <button forTimePickerTrigger id="control" [attr.aria-label]="name()">Value</button>
        @if (open()) {
          <div forTimePickerContent data-test-id="popup"></div>
        }
      </div>
    </div>
  `,
})
class TimePickerHost implements PopupHost {
  readonly labelled = signal(false);
  readonly name = signal<string | null>(null);
  readonly open = signal(false);
}

@Component({
  host: { 'data-fixture': 'kit-time-picker' },
  imports: [ForField, ForLabel, KitTimePicker, KitTimePickerTrigger, KitTimePickerContent],
  providers: [provideNativeDateAdapter()],
  template: `
    <div forField>
      @if (labelled()) {
        <span forLabel id="label">Label</span>
      }
      <div forTimePicker [(open)]="open">
        <button forTimePickerTrigger id="control" [attr.aria-label]="name()">Value</button>
        @if (open()) {
          <div forTimePickerContent data-test-id="popup"></div>
        }
      </div>
    </div>
  `,
})
class KitTimePickerHost implements PopupHost {
  readonly labelled = signal(false);
  readonly name = signal<string | null>(null);
  readonly open = signal(false);
}

@Component({
  imports: [ForSelect, ForSelectTrigger, ForSelectContent],
  template: `
    <span id="caption">Caption</span>
    <div forSelect [open]="true">
      <button forSelectTrigger aria-labelledby="caption">Value</button>
      <div forSelectContent data-test-id="popup"></div>
    </div>
  `,
})
class ReferenceHost {}

const HOSTS: readonly (readonly [string, Type<PopupHost>])[] = [
  ['select', SelectHost],
  ['kit select', KitSelectHost],
  ['combobox', ComboboxHost],
  ['kit combobox', KitComboboxHost],
  ['combobox list', ComboboxListHost],
  ['kit combobox list', KitComboboxListHost],
  ['combobox picker', PickerHost],
  ['kit combobox picker', KitPickerHost],
  ['date picker', DatePickerHost],
  ['time picker', TimePickerHost],
  ['kit time picker', KitTimePickerHost],
];

afterEachOverlayCleanup();

function popupName(attribute = 'aria-labelledby'): string | null | undefined {
  return document.querySelector('[data-test-id="popup"]')?.getAttribute(attribute);
}

describe.each(HOSTS)('the popup name of a %s', (_name, host) => {
  async function openPopup(labelled: boolean, name: string | null = null): Promise<void> {
    const r = renderHost(host);
    r.instance.labelled.set(labelled);
    r.instance.name.set(name);
    await r.flush();
    r.instance.open.set(true);
    await r.flush();
  }

  it('is the label of the field around the control', async () => {
    await openPopup(true);
    expect(popupName()).toBe('label');
  });

  it('is the control while the field has no label', async () => {
    await openPopup(false);
    expect(popupName()).toBe('control');
    expect(popupName('aria-label')).toBeNull();
  });

  it('is the `aria-label` of the control', async () => {
    await openPopup(false, 'Project');
    expect(popupName('aria-label')).toBe('Project');
    expect(popupName()).toBeNull();
  });

  it('is the label of the field over the `aria-label` of the control', async () => {
    await openPopup(true, 'Project');
    expect(popupName()).toBe('label');
    expect(popupName('aria-label')).toBeNull();
  });
});

it('names the popup after what the consumer labelled the control with', async () => {
  const r = renderHost(ReferenceHost);
  await r.flush();
  expect(popupName()).toBe('caption');
});
