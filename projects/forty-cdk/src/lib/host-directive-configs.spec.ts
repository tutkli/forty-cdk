import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import { disabled, form, FormField, required } from '@angular/forms/signals';

import { renderHost } from '../test-utils/render';
import {
  FOR_CHECKBOX_HOST_DIRECTIVE_INPUTS,
  FOR_CHECKBOX_HOST_DIRECTIVE_OUTPUTS,
  ForCheckbox,
} from 'forty-cdk/checkbox';
import {
  FOR_COMBOBOX_HOST_DIRECTIVE_INPUTS,
  FOR_COMBOBOX_HOST_DIRECTIVE_OUTPUTS,
  FOR_COMBOBOX_VIRTUALIZED_HOST_DIRECTIVE_INPUTS,
  FOR_COMBOBOX_VIRTUALIZED_HOST_DIRECTIVE_OUTPUTS,
  ForCombobox,
  ForComboboxVirtualized,
} from 'forty-cdk/combobox';
import {
  FOR_LISTBOX_HOST_DIRECTIVE_INPUTS,
  FOR_LISTBOX_HOST_DIRECTIVE_OUTPUTS,
  FOR_LISTBOX_VIRTUALIZED_HOST_DIRECTIVE_INPUTS,
  FOR_LISTBOX_VIRTUALIZED_HOST_DIRECTIVE_OUTPUTS,
  ForListbox,
  ForListboxOption,
  ForListboxVirtualized,
} from 'forty-cdk/listbox';
import {
  FOR_SELECT_HOST_DIRECTIVE_INPUTS,
  FOR_SELECT_HOST_DIRECTIVE_OUTPUTS,
  FOR_SELECT_VIRTUALIZED_HOST_DIRECTIVE_INPUTS,
  FOR_SELECT_VIRTUALIZED_HOST_DIRECTIVE_OUTPUTS,
  ForSelect,
  ForSelectVirtualized,
} from 'forty-cdk/select';
import {
  FOR_DATE_FIELD_HOST_DIRECTIVE_INPUTS,
  FOR_DATE_FIELD_HOST_DIRECTIVE_OUTPUTS,
  FOR_DATE_RANGE_FIELD_HOST_DIRECTIVE_INPUTS,
  FOR_DATE_RANGE_FIELD_HOST_DIRECTIVE_OUTPUTS,
  ForDateField,
  ForDateRangeField,
} from 'forty-cdk/date-field';
import {
  FOR_DATE_PICKER_HOST_DIRECTIVE_INPUTS,
  FOR_DATE_PICKER_HOST_DIRECTIVE_OUTPUTS,
  FOR_DATE_RANGE_PICKER_HOST_DIRECTIVE_INPUTS,
  FOR_DATE_RANGE_PICKER_HOST_DIRECTIVE_OUTPUTS,
  ForDatePicker,
  ForDateRangePicker,
} from 'forty-cdk/date-picker';
import {
  FOR_TIME_FIELD_HOST_DIRECTIVE_INPUTS,
  FOR_TIME_FIELD_HOST_DIRECTIVE_OUTPUTS,
  FOR_TIME_RANGE_FIELD_HOST_DIRECTIVE_INPUTS,
  FOR_TIME_RANGE_FIELD_HOST_DIRECTIVE_OUTPUTS,
  ForTimeField,
  ForTimeRangeField,
} from 'forty-cdk/time-field';
import {
  FOR_TIME_PICKER_HOST_DIRECTIVE_INPUTS,
  FOR_TIME_PICKER_HOST_DIRECTIVE_OUTPUTS,
  ForTimePicker,
} from 'forty-cdk/time-picker';

import {
  FOR_TIME_PICKER_HOST_DIRECTIVE_INPUTS as KIT_TIME_PICKER_INPUTS,
  FOR_TIME_PICKER_HOST_DIRECTIVE_OUTPUTS as KIT_TIME_PICKER_OUTPUTS,
  ForTimePicker as KitTimePicker,
} from 'forty-cdk/kit-time-picker';
import {
  FOR_INPUT_HOST_DIRECTIVE_INPUTS,
  FOR_INPUT_HOST_DIRECTIVE_OUTPUTS,
  FOR_TEXTAREA_HOST_DIRECTIVE_INPUTS,
  FOR_TEXTAREA_HOST_DIRECTIVE_OUTPUTS,
  ForInput,
  ForTextarea,
} from 'forty-cdk/input';

import {
  FOR_NUMBER_INPUT_HOST_DIRECTIVE_INPUTS,
  FOR_NUMBER_INPUT_HOST_DIRECTIVE_OUTPUTS,
  ForNumberInput,
} from 'forty-cdk/number-input';
import {
  FOR_OTP_INPUT_HOST_DIRECTIVE_INPUTS,
  FOR_OTP_INPUT_HOST_DIRECTIVE_OUTPUTS,
  ForOtpInput,
} from 'forty-cdk/otp-input';
import {
  FOR_RADIO_GROUP_HOST_DIRECTIVE_INPUTS,
  FOR_RADIO_GROUP_HOST_DIRECTIVE_OUTPUTS,
  ForRadioGroup,
} from 'forty-cdk/radio-group';
import {
  FOR_SEARCH_HOST_DIRECTIVE_INPUTS,
  FOR_SEARCH_HOST_DIRECTIVE_OUTPUTS,
  ForSearch,
} from 'forty-cdk/search';

import {
  FOR_SLIDER_HOST_DIRECTIVE_INPUTS,
  FOR_SLIDER_HOST_DIRECTIVE_OUTPUTS,
  ForSlider,
} from 'forty-cdk/slider';
import {
  FOR_SWITCH_HOST_DIRECTIVE_INPUTS,
  FOR_SWITCH_HOST_DIRECTIVE_OUTPUTS,
  ForSwitch,
} from 'forty-cdk/switch';

import {
  FOR_TOGGLE_GROUP_HOST_DIRECTIVE_INPUTS as KIT_TOGGLE_GROUP_INPUTS,
  FOR_TOGGLE_GROUP_HOST_DIRECTIVE_OUTPUTS as KIT_TOGGLE_GROUP_OUTPUTS,
  ForToggleGroup as KitToggleGroup,
} from 'forty-cdk/kit-toggle-group';
import {
  FOR_TOGGLE_GROUP_HOST_DIRECTIVE_INPUTS,
  FOR_TOGGLE_GROUP_HOST_DIRECTIVE_OUTPUTS,
  FOR_TOGGLE_HOST_DIRECTIVE_INPUTS,
  FOR_TOGGLE_HOST_DIRECTIVE_OUTPUTS,
  ForToggle,
  ForToggleGroup,
} from 'forty-cdk/toggle';

interface DirectiveDefLike {
  readonly inputs: Readonly<Record<string, unknown>>;
  readonly outputs: Readonly<Record<string, string>>;
}

interface ConfigCase {
  readonly name: string;
  readonly directive: Type<unknown>;
  readonly inputs: readonly string[];
  readonly outputs: readonly string[];
}

const cases: readonly ConfigCase[] = [
  {
    name: 'ForCheckbox',
    directive: ForCheckbox,
    inputs: FOR_CHECKBOX_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_CHECKBOX_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForCombobox',
    directive: ForCombobox,
    inputs: FOR_COMBOBOX_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_COMBOBOX_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForComboboxVirtualized',
    directive: ForComboboxVirtualized,
    inputs: FOR_COMBOBOX_VIRTUALIZED_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_COMBOBOX_VIRTUALIZED_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForDateField',
    directive: ForDateField,
    inputs: FOR_DATE_FIELD_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_DATE_FIELD_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForDateRangeField',
    directive: ForDateRangeField,
    inputs: FOR_DATE_RANGE_FIELD_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_DATE_RANGE_FIELD_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForDatePicker',
    directive: ForDatePicker,
    inputs: FOR_DATE_PICKER_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_DATE_PICKER_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForDateRangePicker',
    directive: ForDateRangePicker,
    inputs: FOR_DATE_RANGE_PICKER_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_DATE_RANGE_PICKER_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForInput',
    directive: ForInput,
    inputs: FOR_INPUT_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_INPUT_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForTextarea',
    directive: ForTextarea,
    inputs: FOR_TEXTAREA_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_TEXTAREA_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForListbox',
    directive: ForListbox,
    inputs: FOR_LISTBOX_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_LISTBOX_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForListboxVirtualized',
    directive: ForListboxVirtualized,
    inputs: FOR_LISTBOX_VIRTUALIZED_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_LISTBOX_VIRTUALIZED_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForNumberInput',
    directive: ForNumberInput,
    inputs: FOR_NUMBER_INPUT_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_NUMBER_INPUT_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForOtpInput',
    directive: ForOtpInput,
    inputs: FOR_OTP_INPUT_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_OTP_INPUT_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForRadioGroup',
    directive: ForRadioGroup,
    inputs: FOR_RADIO_GROUP_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_RADIO_GROUP_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForSearch',
    directive: ForSearch,
    inputs: FOR_SEARCH_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_SEARCH_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForSelect',
    directive: ForSelect,
    inputs: FOR_SELECT_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_SELECT_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForSelectVirtualized',
    directive: ForSelectVirtualized,
    inputs: FOR_SELECT_VIRTUALIZED_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_SELECT_VIRTUALIZED_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForSlider',
    directive: ForSlider,
    inputs: FOR_SLIDER_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_SLIDER_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForSwitch',
    directive: ForSwitch,
    inputs: FOR_SWITCH_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_SWITCH_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForTimeField',
    directive: ForTimeField,
    inputs: FOR_TIME_FIELD_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_TIME_FIELD_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForTimeRangeField',
    directive: ForTimeRangeField,
    inputs: FOR_TIME_RANGE_FIELD_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_TIME_RANGE_FIELD_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForTimePicker',
    directive: ForTimePicker,
    inputs: FOR_TIME_PICKER_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_TIME_PICKER_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForToggle',
    directive: ForToggle,
    inputs: FOR_TOGGLE_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_TOGGLE_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForToggleGroup',
    directive: ForToggleGroup,
    inputs: FOR_TOGGLE_GROUP_HOST_DIRECTIVE_INPUTS,
    outputs: FOR_TOGGLE_GROUP_HOST_DIRECTIVE_OUTPUTS,
  },
  {
    name: 'ForToggleGroup of the kit',
    directive: KitToggleGroup,
    inputs: KIT_TOGGLE_GROUP_INPUTS,
    outputs: KIT_TOGGLE_GROUP_OUTPUTS,
  },
  {
    name: 'ForTimePicker of the kit',
    directive: KitTimePicker,
    inputs: KIT_TIME_PICKER_INPUTS,
    outputs: KIT_TIME_PICKER_OUTPUTS,
  },
];

const reflectPublicNames = (directive: Type<unknown>) => {
  const def = (directive as Partial<Record<'ɵdir', DirectiveDefLike>>)['ɵdir'];
  expect(def).toBeDefined();
  return {
    inputs: Object.keys(def!.inputs).sort(),
    outputs: Object.keys(def!.outputs).sort(),
  };
};

describe('host-directive configs', () => {
  it.each(cases)(
    '$name config lists every public input and output by exact name',
    ({ directive, inputs, outputs }) => {
      const actual = reflectPublicNames(directive);
      expect([...inputs].sort()).toEqual(actual.inputs);
      expect([...outputs].sort()).toEqual(actual.outputs);
    },
  );
});

@Component({
  selector: 'input[wrappedInput]',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [
    {
      directive: ForInput,
      inputs: [...FOR_INPUT_HOST_DIRECTIVE_INPUTS],
      outputs: [...FOR_INPUT_HOST_DIRECTIVE_OUTPUTS],
    },
  ],
})
class WrappedInput {}

interface Profile {
  name: string;
  bio: string;
}

@Component({
  imports: [WrappedInput, FormField],
  template: `
    <input wrappedInput [formField]="profile.name" data-test-id="name" />
    <input wrappedInput [formField]="profile.bio" data-test-id="bio" />
  `,
})
class WrapperFormHost {
  readonly model = signal<Profile>({ name: '', bio: '' });
  readonly profile = form(this.model, (p) => {
    required(p.name);
    disabled(p.bio);
  });
}

const byId = (host: HTMLElement, id: string) =>
  host.querySelector<HTMLInputElement>(`[data-test-id="${id}"]`)!;

describe('hostDirectives wrapper built from the exported config', () => {
  it('two-way binds the value with the field', async () => {
    const { el, fixture, flush } = renderHost(WrapperFormHost);
    const name = byId(el, 'name');

    name.value = 'Ada';
    name.dispatchEvent(new Event('input'));
    await flush();
    expect(fixture.componentInstance.model().name).toBe('Ada');

    fixture.componentInstance.model.update((m) => ({ ...m, name: 'Lin' }));
    await flush();
    expect(name.value).toBe('Lin');
  });

  it('flows schema-driven required and errors into the native required attribute and ARIA state', async () => {
    const { el, flush } = renderHost(WrapperFormHost);
    await flush();
    const name = byId(el, 'name');
    expect(name.required).toBe(true);
    expect(name.getAttribute('aria-invalid')).toBe('true');
  });

  it('marks the field touched through the re-exposed touch output', async () => {
    const { el, fixture, flush } = renderHost(WrapperFormHost);
    const name = byId(el, 'name');

    name.dispatchEvent(new Event('blur'));
    await flush();
    expect(fixture.componentInstance.profile.name().touched()).toBe(true);
    expect(name.hasAttribute('data-touched')).toBe(true);
  });

  it('flows schema-driven disabled into the native attribute', async () => {
    const { el, flush } = renderHost(WrapperFormHost);
    await flush();
    expect(byId(el, 'bio').hasAttribute('disabled')).toBe(true);
  });
});

@Component({
  selector: 'ul[wrappedListbox]',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [
    {
      directive: ForListbox,
      inputs: [...FOR_LISTBOX_HOST_DIRECTIVE_INPUTS],
      outputs: [...FOR_LISTBOX_HOST_DIRECTIVE_OUTPUTS],
    },
  ],
})
class WrappedListbox {}

@Component({
  imports: [WrappedListbox, ForListboxOption],
  template: `
    <ul wrappedListbox [(value)]="picked" ariaLabel="Fruit">
      <li>
        <button type="button" forListboxOption value="apple" data-test-id="apple">Apple</button>
      </li>
      <li>
        <button type="button" forListboxOption value="banana" data-test-id="banana">Banana</button>
      </li>
    </ul>
  `,
})
class WrappedListboxHost {
  readonly picked = signal<readonly string[]>([]);
}

describe('hostDirectives wrapper around a composite primitive', () => {
  it('keeps the context providers so projected options wire up', async () => {
    const { el, fixture, flush } = renderHost(WrappedListboxHost);
    await flush();

    const listbox = el.querySelector('ul[wrappedListbox]')!;
    expect(listbox.getAttribute('role')).toBe('listbox');
    expect(listbox.getAttribute('aria-label')).toBe('Fruit');

    const apple = byId(el, 'apple');
    expect(apple.getAttribute('role')).toBe('option');

    apple.click();
    await flush();
    expect(fixture.componentInstance.picked()).toEqual(['apple']);
    expect(apple.getAttribute('aria-selected')).toBe('true');
  });
});
