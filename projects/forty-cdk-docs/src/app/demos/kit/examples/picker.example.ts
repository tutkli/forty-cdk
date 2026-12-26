import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import {
  activate,
  beside,
  host,
  item,
  items,
  linear,
  opens,
  popup,
  ReplayedEvents,
  role,
  rovingFocus,
  surface,
  typeahead,
} from 'forty-cdk/kit';

@Directive({ selector: '[appPicker]', exportAs: 'appPicker' })
export class Picker {
  readonly value = model<string | null>(null);
  readonly open = signal(false);
  readonly popup = popup(this.open, {
    primitive: 'picker',
    owner: '[appPicker]',
    claimant: '[appPickerTrigger]',
  });

  pick(value: string, event: Event): void {
    this.value.set(value);
    this.popup.hide('select', event);
  }
}

@Directive({ selector: 'button[appPickerTrigger]', hostDirectives: [ReplayedEvents] })
export class PickerTrigger {
  constructor() {
    const picker = inject(Picker);
    opens(() => picker.popup, { has: 'listbox', keys: ['ArrowDown', 'ArrowUp'] });
  }
}

@Directive({ selector: '[appPickerList]' })
export class PickerList {
  readonly #picker = inject(Picker);
  readonly options = items<string>({ start: this.#picker.value, tabStop: () => false });

  constructor() {
    const { popup } = this.#picker;
    const self = host();
    self.attr('tabindex', () => -1);
    role('listbox', { labelledby: () => popup.trigger()?.id ?? null });
    surface(popup, {
      place: beside({ align: signal('start') }),
      focus: () => this.options.entryHost()?.element ?? self.element,
      restore: (elsewhere) => !elsewhere,
      tabOut: (event) => !event.shiftKey,
    });
    typeahead(() => this.options, {
      from: () => this.options.at(),
      onMatch: (index) => this.options.goTo(index),
    });
    rovingFocus(this.options, linear());
    activate(this.options, (value, event) => this.#picker.pick(value, event));
  }
}

@Directive({ selector: '[appPickerOption]' })
export class PickerOption {
  readonly value = input.required<string>({ alias: 'appPickerOption' });

  constructor() {
    const picker = inject(Picker);
    role('option', { selected: () => this.value() === picker.value() });
    item(inject(PickerList).options, { value: this.value, text: this.value });
  }
}

@Component({
  selector: 'app-kit-picker-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Picker, PickerTrigger, PickerList, PickerOption],
  template: `
    <div appPicker #picker="appPicker" [(value)]="priority">
      <button type="button" appPickerTrigger class="trigger">
        Priority: {{ priority() ?? 'None' }}
      </button>
      @if (picker.open()) {
        <div appPickerList class="list">
          @for (option of priorities; track option) {
            <div [appPickerOption]="option" class="option">{{ option }}</div>
          }
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      display: contents;
    }

    .trigger {
      appearance: none;
      font: inherit;
      font-weight: 600;
      font-size: 0.9rem;
      padding: 0.5rem 0.9rem;
      border-radius: var(--ex-radius-sm, 14px);
      border: 1px solid var(--ex-border-strong, #d0c9bc);
      background: var(--ex-surface, #ffffff);
      color: var(--ex-text, #17191c);
      cursor: pointer;
    }

    .trigger:hover {
      background: var(--ex-surface-2, #f2eee6);
    }

    .list {
      min-width: 12rem;
      margin-block: 0.4rem;
      padding: 0.3rem;
      box-sizing: border-box;
      font-size: 0.9rem;
      font-weight: 400;
      text-align: start;
      background: var(--ex-surface, #ffffff);
      color: var(--ex-text, #17191c);
      border: 1px solid var(--ex-border, #e5e0d6);
      border-radius: var(--ex-radius-sm, 14px);
    }

    .option {
      padding: 0.45rem 0.7rem;
      border-radius: calc(var(--ex-radius-sm, 14px) - 4px);
      cursor: pointer;
    }

    .option:hover {
      background: var(--ex-surface-2, #f2eee6);
    }

    .option[aria-selected='true'] {
      font-weight: 700;
      text-decoration: underline;
    }

    .trigger:focus-visible,
    .option:focus-visible {
      outline: 2px solid var(--ex-accent, #0e7c6b);
      outline-offset: 2px;
    }
  `,
})
export class KitPickerExample {
  protected readonly priorities = ['Low', 'Medium', 'High', 'Urgent'];
  protected readonly priority = signal<string | null>(null);
}
