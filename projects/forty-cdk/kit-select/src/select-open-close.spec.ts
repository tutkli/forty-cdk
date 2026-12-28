import { Component, computed, signal, viewChild } from '@angular/core';

import { pressKey, pressWithMouse } from 'forty-cdk/testing';

import {
  afterEachOverlayCleanup,
  flushPositioning,
  renderHost,
  stubPopover,
  withScrollIntoViewStub,
} from '../../src/test-utils';
import { ForSelect } from './select';
import { ForSelectContent } from './select-content';
import type { ForSelectInitialFocus } from './select-context';
import { ForSelectOption } from './select-option';
import { ForSelectTrigger } from './select-trigger';
import { ForSelectValue } from './select-value';

stubPopover();

interface Country {
  readonly id: string;
  readonly name: string;
  readonly disabled?: boolean;
}

const COUNTRIES: readonly Country[] = [
  { id: 'at', name: 'Austria', disabled: true },
  { id: 'es', name: 'Spain' },
  { id: 'fr', name: 'France' },
  { id: 'se', name: 'Sweden' },
  { id: 'us', name: 'United States', disabled: true },
];

@Component({
  imports: [ForSelect, ForSelectTrigger, ForSelectValue, ForSelectContent, ForSelectOption],
  template: `
    <div
      forSelect
      [(open)]="open"
      [(value)]="value"
      [items]="virtual() ? ids() : undefined"
      [isItemDisabled]="isDisabled"
      [modal]="modal()"
      [multiple]="multiple()"
      [disabled]="disabled()"
      [readonly]="readonly()"
      [returnFocus]="returnFocus()"
      [position]="position()"
      (autoFocusOnOpen)="vetoesOpen() && $event.preventDefault()"
      (autoFocusOnClose)="closes.push($event)"
    >
      <button id="trigger" forSelectTrigger><span forSelectValue></span></button>
      @if (open()) {
        <div forSelectContent>
          @for (country of countries(); track country.id) {
            <button
              forSelectOption
              [value]="country.id"
              [disabled]="!!country.disabled"
              [id]="country.id"
            >
              {{ country.name }}
            </button>
          }
        </div>
      }
    </div>
    <p id="outside">Outside</p>
  `,
})
class Host {
  readonly select = viewChild.required<ForSelect<string>>(ForSelect);
  readonly open = signal(false);
  readonly value = signal<readonly string[]>([]);
  readonly countries = signal(COUNTRIES);
  readonly ids = computed(() => this.countries().map(({ id }) => id));
  readonly virtual = signal(false);
  readonly modal = signal(false);
  readonly multiple = signal(false);
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly returnFocus = signal(true);
  readonly position = signal<'popper' | 'item-aligned'>('popper');
  readonly vetoesOpen = signal(false);
  readonly closes: unknown[] = [];
  readonly isDisabled = (id: string): boolean =>
    !!COUNTRIES.find((country) => country.id === id)?.disabled;
}

async function setup(change: (host: Host) => void = () => undefined) {
  const rendered = renderHost(Host);
  change(rendered.instance);
  await rendered.flush();
  const trigger = rendered.query<HTMLElement>('#trigger')!;
  return {
    ...rendered,
    trigger,
    label: () => rendered.query('[forSelectValue]')!.textContent,
    active: () =>
      rendered.query('[forSelectContent]')?.getAttribute('aria-activedescendant') ??
      document.activeElement?.id,
    toggle: async (open: boolean) => {
      rendered.instance.open.set(open);
      await rendered.flush();
    },
  };
}

describe('ForSelect opening and closing', () => {
  afterEachOverlayCleanup();

  describe('a press outside', () => {
    async function pressOutside(change: (host: Host) => void) {
      const r = await setup(change);
      r.trigger.focus();
      pressKey(r.trigger, 'ArrowDown');
      await r.flush();
      expect(document.activeElement?.id).toBe('es');
      pressWithMouse(r.query<HTMLElement>('#outside')!);
      await r.flush();
      expect(r.instance.open()).toBe(false);
      return r;
    }

    it('returns focus to the trigger in modal mode, and emits (autoFocusOnClose)', async () => {
      const { instance } = await pressOutside((host) => host.modal.set(true));

      expect(document.activeElement?.id).toBe('trigger');
      expect(instance.closes).toHaveLength(1);
    });

    it('leaves focus alone in modal mode when [returnFocus] is off', async () => {
      const { instance } = await pressOutside((host) => {
        host.modal.set(true);
        host.returnFocus.set(false);
      });

      expect(document.activeElement?.id).not.toBe('trigger');
      expect(instance.closes).toHaveLength(1);
    });

    it('leaves focus to the press when it is not modal', async () => {
      const { instance } = await pressOutside(() => undefined);

      expect(document.activeElement?.id).not.toBe('trigger');
      expect(instance.closes).toHaveLength(0);
    });
  });

  describe('the text of a selected value whose option is gone', () => {
    const withoutSpain = COUNTRIES.filter(({ id }) => id !== 'es');

    it('stays when the option leaves the open list, and after closing', async () => {
      const { instance, toggle, flush, label } = await setup((host) => host.value.set(['es']));
      await toggle(true);
      expect(label()).toBe('Spain');

      instance.countries.set(withoutSpain);
      await flush();
      expect(label()).toBe('Spain');

      await toggle(false);
      expect(label()).toBe('Spain');
    });

    it('stays when the list opens again with other options', async () => {
      const { instance, toggle, label } = await setup((host) => host.value.set(['es']));
      await toggle(true);
      await toggle(false);
      instance.countries.set(withoutSpain);
      await toggle(true);

      expect(label()).toBe('Spain');
    });

    it('follows the option when it comes back with another text', async () => {
      const { instance, toggle, flush, label } = await setup((host) => host.value.set(['es']));
      await toggle(true);
      instance.countries.set(withoutSpain);
      await flush();
      instance.countries.set([{ id: 'es', name: 'Kingdom of Spain' }, ...withoutSpain]);
      await flush();
      expect(label()).toBe('Kingdom of Spain');

      await toggle(false);
      expect(label()).toBe('Kingdom of Spain');
    });

    it('does not stop typing on the closed trigger from going round the options', async () => {
      const { instance, toggle, flush, trigger } = await setup((host) => host.value.set(['se']));
      await toggle(true);
      await toggle(false);
      pressKey(trigger, 's');
      await flush();

      expect(instance.value()).toEqual(['es']);
    });
  });

  describe('with (autoFocusOnOpen) prevented', () => {
    for (const position of ['popper', 'item-aligned'] as const) {
      for (const virtual of [false, true]) {
        it(`shows the selected option (${position}, ${virtual ? 'with' : 'without'} [items])`, () =>
          withScrollIntoViewStub(async (stub) => {
            const { instance, fixture, trigger, query } = await setup((host) => {
              host.vetoesOpen.set(true);
              host.position.set(position);
              host.virtual.set(virtual);
              host.value.set(['se']);
            });
            trigger.focus();
            instance.open.set(true);
            await flushPositioning(fixture);

            expect(stub.mock.contexts).toEqual([query('#se')]);
            expect(document.activeElement).toBe(trigger);
          }));
      }
    }

    it('scrolls to nothing without a selection', () =>
      withScrollIntoViewStub(async (stub) => {
        const { instance, fixture } = await setup((host) => host.vetoesOpen.set(true));
        instance.open.set(true);
        await flushPositioning(fixture);

        expect(stub).not.toHaveBeenCalled();
      }));
  });

  describe('openOverlay()', () => {
    const cases: readonly [ForSelectInitialFocus | undefined, string][] = [
      ['first', 'es'],
      ['last', 'se'],
      ['selected', 'fr'],
      [undefined, 'fr'],
    ];
    for (const virtual of [false, true]) {
      for (const [on, expected] of cases) {
        it(`opens on ${expected} with ${on} (${virtual ? 'with' : 'without'} [items])`, async () => {
          const { instance, flush, active } = await setup((host) => {
            host.virtual.set(virtual);
            host.value.set(['fr']);
          });
          instance.select().openOverlay(on);
          await flush();

          expect(instance.open()).toBe(true);
          expect(active()).toBe(expected);
        });
      }
    }

    it('counts only for that time', async () => {
      const { instance, flush, active, toggle } = await setup((host) => host.value.set(['fr']));
      instance.select().openOverlay('last');
      await flush();
      await toggle(false);
      await toggle(true);

      expect(active()).toBe('fr');
    });

    it('is forgotten when it closes before the list is shown', async () => {
      const { instance, flush, active, toggle } = await setup((host) => host.value.set(['fr']));
      instance.select().openOverlay('last');
      instance.select().popup.hide('programmatic');
      await flush();
      await toggle(true);

      expect(active()).toBe('fr');
    });

    it('does nothing while disabled', async () => {
      const { instance, flush, toggle, active } = await setup((host) => {
        host.disabled.set(true);
        host.value.set(['fr']);
      });
      instance.select().openOverlay('last');
      await flush();
      expect(instance.open()).toBe(false);

      instance.disabled.set(false);
      await toggle(true);
      expect(active()).toBe('fr');
    });
  });

  describe('selectAll()', () => {
    for (const virtual of [false, true]) {
      const kind = virtual ? 'with [items]' : 'without [items]';

      it(`selects every enabled option, and then none (${kind})`, async () => {
        const { instance, toggle } = await setup((host) => {
          host.multiple.set(true);
          host.virtual.set(virtual);
          host.value.set(['us', 'fr']);
        });
        await toggle(true);
        instance.select().selectAll();
        expect(instance.value()).toEqual(['us', 'fr', 'es', 'se']);

        instance.select().selectAll();
        expect(instance.value()).toEqual(['us']);
      });
    }

    it('reaches the options of [items] while closed', async () => {
      const { instance } = await setup((host) => {
        host.multiple.set(true);
        host.virtual.set(true);
      });
      instance.select().selectAll();

      expect(instance.value()).toEqual(['es', 'fr', 'se']);
    });

    const refusals: readonly [string, (host: Host) => void][] = [
      ['not multiple', (host) => host.multiple.set(false)],
      ['read-only', (host) => host.readonly.set(true)],
      ['disabled', (host) => host.disabled.set(true)],
    ];
    for (const [name, change] of refusals) {
      it(`does nothing when ${name}`, async () => {
        const { instance, toggle } = await setup((host) => {
          host.multiple.set(true);
          change(host);
        });
        await toggle(true);
        instance.select().selectAll();

        expect(instance.value()).toEqual([]);
      });
    }
  });
});
