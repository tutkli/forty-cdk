import { NgTemplateOutlet } from '@angular/common';
import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import {
  afterEachOverlayCleanup,
  flush,
  pointerDownOn,
  renderHost,
  stubPopover,
} from '../../src/test-utils';
import {
  assertDataStateContract,
  assertDismissibleLayerContract,
  assertOverlayTriggerAriaContract,
} from '../../src/test-utils/contract';
import { type VetoableNativeEvent } from 'forty-cdk/core';
import { provideForDropdownMenuDefaults } from 'forty-cdk/defaults';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';
import { pressKey } from 'forty-cdk/testing';

import { ForDropdownMenu } from './dropdown-menu';
import { ForDropdownMenuTrigger } from './dropdown-menu-trigger';

stubPopover();

const IMPORTS = [ForDropdownMenu, ForDropdownMenuTrigger, ForMenuContent, ForMenuItem];

@Component({
  imports: IMPORTS,
  template: `
    <div forDropdownMenu [(open)]="open" [disabled]="disabled()" [dismissible]="dismissible()">
      <button forDropdownMenuTrigger>Options</button>
      @if (open()) {
        <div forMenuContent>
          <button id="a" forMenuItem>A</button>
          <button id="b" forMenuItem>B</button>
          <button id="c" forMenuItem>C</button>
        </div>
      }
    </div>
  `,
})
class DropdownHost {
  readonly open = signal(false);
  readonly disabled = signal(false);
  readonly dismissible = signal(true);
}

@Component({
  imports: IMPORTS,
  template: `
    <div
      forDropdownMenu
      [(open)]="open"
      [dismissible]="dismissible()"
      (escapeKeyDown)="onEscape($event)"
      (pointerDownOutside)="onPointer($event)"
      (focusOutside)="onFocus($event)"
      (interactOutside)="onInteract($event)"
    >
      <button forDropdownMenuTrigger>Options</button>
      @if (open()) {
        <div forMenuContent>
          <button id="a" forMenuItem>A</button>
        </div>
      }
    </div>
  `,
})
class DismissibleContractHost {
  readonly open = signal(false);
  readonly dismissible = signal(true);
  escapeVeto = false;
  pointerVeto = false;
  focusVeto = false;
  eCount = 0;
  pCount = 0;
  fCount = 0;
  iCount = 0;
  onEscape(event: VetoableNativeEvent<KeyboardEvent>): void {
    this.eCount += 1;
    if (this.escapeVeto) event.preventDefault();
  }
  onPointer(event: VetoableNativeEvent<PointerEvent>): void {
    this.pCount += 1;
    if (this.pointerVeto) event.preventDefault();
  }
  onFocus(event: VetoableNativeEvent<FocusEvent>): void {
    this.fCount += 1;
    if (this.focusVeto) event.preventDefault();
  }
  onInteract(_event: VetoableNativeEvent<PointerEvent | FocusEvent>): void {
    this.iCount += 1;
  }
}

describe('ForDropdownMenu', () => {
  afterEachOverlayCleanup();

  assertDataStateContract({
    vocabulary: ['closed', 'open'],
    mount: () => {
      const r = renderHost(DropdownHost);
      return {
        pieces: () => ({
          root: r.query<HTMLElement>('[forDropdownMenu]'),
          trigger: r.query<HTMLElement>('[forDropdownMenuTrigger]'),
          content: document.querySelector<HTMLElement>('[forMenuContent]'),
        }),
        setState: (state) => r.instance.open.set(state === 'open'),
        flush: r.flush,
      };
    },
  });

  assertDismissibleLayerContract({
    mount: async (options = {}) => {
      const r = renderHost(DismissibleContractHost);
      r.instance.dismissible.set(options.dismissible ?? true);
      r.instance.escapeVeto = options.escapeVeto ?? false;
      r.instance.pointerVeto = options.pointerVeto ?? false;
      r.instance.focusVeto = options.focusVeto ?? false;
      r.instance.open.set(true);
      await flush(r.fixture);
      return {
        flush: () => flush(r.fixture),
        isOpen: () => r.instance.open(),
        escapeCount: () => r.instance.eCount,
        surface: () => document.querySelector<HTMLElement>('[forMenuContent]')!,
        pointerOutsideCount: () => r.instance.pCount,
        focusOutsideCount: () => r.instance.fCount,
        interactOutsideCount: () => r.instance.iCount,
      };
    },
  });

  assertOverlayTriggerAriaContract(
    {
      mount: async () => {
        const r = renderHost(DropdownHost);
        await flush(r.fixture);
        return {
          trigger: r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!,
          flush: () => flush(r.fixture),
          open: () => r.instance.open.set(true),
          surface: () => document.querySelector<HTMLElement>('[forMenuContent]')!,
        };
      },
    },
    { haspopup: 'menu' },
  );

  describe('a11y baseline', () => {
    it('leaves an enabled trigger free of every disabled marker', () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;

      expect(trigger.hasAttribute('data-disabled')).toBe(false);
      expect(trigger.hasAttribute('aria-disabled')).toBe(false);
      expect(trigger.hasAttribute('disabled')).toBe(false);
    });
  });

  describe('ambient writing direction', () => {
    @Component({
      imports: IMPORTS,
      template: `
        <div [attr.dir]="ambient()">
          <div forDropdownMenu [(open)]="open" [dir]="explicit()">
            <button forDropdownMenuTrigger>Options</button>
            @if (open()) {
              <div forMenuContent>
                <button id="a" forMenuItem>A</button>
              </div>
            }
          </div>
        </div>
      `,
    })
    class AmbientHost {
      readonly open = signal(false);
      readonly ambient = signal<string | null>(null);
      readonly explicit = signal<'ltr' | 'rtl' | null>(null);
    }

    it('reflects dir="rtl" on the root from an ancestor [dir] when none is set', async () => {
      TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
      const fixture = TestBed.createComponent(AmbientHost);
      fixture.componentInstance.ambient.set('rtl');
      await flush(fixture);
      const root = fixture.nativeElement.querySelector('[forDropdownMenu]') as HTMLElement;
      expect(root.getAttribute('dir')).toBe('rtl');
    });

    it('lets an explicit [dir]="ltr" win over an rtl ancestor', async () => {
      TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
      const fixture = TestBed.createComponent(AmbientHost);
      fixture.componentInstance.ambient.set('rtl');
      fixture.componentInstance.explicit.set('ltr');
      await flush(fixture);
      const root = fixture.nativeElement.querySelector('[forDropdownMenu]') as HTMLElement;
      expect(root.getAttribute('dir')).toBe('ltr');
    });
  });

  describe('trigger interaction', () => {
    it('opens on click and focuses the first item', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      trigger.click();
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(document.activeElement?.id).toBe('a');
    });

    it('closes on a second click', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      trigger.click();
      await flush(r.fixture);
      trigger.click();
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
    });

    it('opens on Enter and Space and focuses the first item', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      const enter = pressKey(trigger, 'Enter');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(document.activeElement?.id).toBe('a');
      expect(enter.defaultPrevented).toBe(true);

      r.instance.open.set(false);
      await flush(r.fixture);

      const space = pressKey(trigger, ' ');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(document.activeElement?.id).toBe('a');
      expect(space.defaultPrevented).toBe(true);
    });

    it('opens on ArrowDown and focuses the first item', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      pressKey(trigger, 'ArrowDown');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(document.activeElement?.id).toBe('a');
    });

    it('opens on ArrowUp and focuses the last item', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      pressKey(trigger, 'ArrowUp');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(document.activeElement?.id).toBe('c');
    });

    it('does nothing when disabled', async () => {
      const r = renderHost(DropdownHost);
      r.instance.disabled.set(true);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      trigger.click();
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);

      pressKey(trigger, 'ArrowDown');
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);

      expect(trigger.getAttribute('data-disabled')).toBe('');
      expect(trigger.hasAttribute('aria-disabled')).toBe(false);
      expect(trigger.getAttribute('disabled')).toBe('');
    });
  });

  describe('open keys over an already-open trigger', () => {
    @Component({
      imports: IMPORTS,
      template: `
        <div forDropdownMenu [(open)]="open" (openChange)="onOpenChange()">
          <button forDropdownMenuTrigger>Options</button>
          @if (open()) {
            <div forMenuContent>
              <button id="a" forMenuItem>A</button>
              <button id="b" forMenuItem>B</button>
              <button id="c" forMenuItem>C</button>
            </div>
          }
        </div>
      `,
    })
    class CountingHost {
      readonly open = signal(false);
      readonly openChanges = signal(0);
      onOpenChange(): void {
        this.openChanges.update((n) => n + 1);
      }
    }

    @Component({
      imports: IMPORTS,
      template: `
        <div forDropdownMenu [(open)]="open">
          <button forDropdownMenuTrigger>Options</button>
          @if (open()) {
            <div forMenuContent>
              <button id="a" forMenuItem disabled>A</button>
              <button id="b" forMenuItem disabled>B</button>
            </div>
          }
        </div>
      `,
    })
    class AllDisabledHost {
      readonly open = signal(false);
    }

    it('ArrowDown moves focus to the first item without a second open transition', async () => {
      const r = renderHost(CountingHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      pressKey(trigger, 'ArrowDown');
      await flush(r.fixture);
      expect(r.instance.openChanges()).toBe(1);

      trigger.focus();
      await flush(r.fixture);
      expect(document.querySelector('#a')!.hasAttribute('data-highlighted')).toBe(false);

      pressKey(trigger, 'ArrowDown');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(document.activeElement?.id).toBe('a');
      expect(document.querySelector('#a')!.getAttribute('data-highlighted')).toBe('');
      expect(r.instance.openChanges()).toBe(1);
    });

    it('ArrowUp moves focus to the last item', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      pressKey(trigger, 'ArrowDown');
      await flush(r.fixture);
      trigger.focus();
      await flush(r.fixture);

      pressKey(trigger, 'ArrowUp');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(document.activeElement?.id).toBe('c');
    });

    it('Enter and Space move focus to the first item and never close the menu', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      pressKey(trigger, 'ArrowUp');
      await flush(r.fixture);
      expect(document.activeElement?.id).toBe('c');

      trigger.focus();
      await flush(r.fixture);
      pressKey(trigger, 'Enter');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(document.activeElement?.id).toBe('a');

      trigger.focus();
      await flush(r.fixture);
      pressKey(trigger, ' ');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(document.activeElement?.id).toBe('a');
    });

    it('leaves focus on the trigger when the open menu has no enabled item', async () => {
      const r = renderHost(AllDisabledHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      pressKey(trigger, 'ArrowDown');
      await flush(r.fixture);
      trigger.focus();
      await flush(r.fixture);

      pressKey(trigger, 'ArrowDown');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(document.activeElement).toBe(trigger);
    });
  });

  describe('open modality and data-highlighted', () => {
    function pointerClick(el: HTMLElement): void {
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      el.click();
    }

    it('pointer click opens and focuses the first item without highlighting it', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      pointerClick(trigger);
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(document.activeElement?.id).toBe('a');
      expect(document.querySelector('[data-highlighted]')).toBeNull();
    });

    it('keyboard-style activation (click without a preceding pointerdown) highlights the first item', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      trigger.click();
      await flush(r.fixture);

      expect(document.querySelector('#a')!.getAttribute('data-highlighted')).toBe('');
    });

    it('ArrowDown open highlights the first item', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      pressKey(trigger, 'ArrowDown');
      await flush(r.fixture);

      expect(document.querySelector('#a')!.getAttribute('data-highlighted')).toBe('');
    });

    it('ArrowUp open highlights the last item', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      pressKey(trigger, 'ArrowUp');
      await flush(r.fixture);

      expect(document.querySelector('#c')!.getAttribute('data-highlighted')).toBe('');
    });

    it('a keydown after a stale pointerdown reads the open as keyboard', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      pressKey(trigger, 'ArrowDown');
      await flush(r.fixture);

      expect(document.querySelector('#a')!.getAttribute('data-highlighted')).toBe('');
    });

    it('arrow navigation after a pointer open highlights the focused item', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      pointerClick(trigger);
      await flush(r.fixture);

      const a = document.querySelector<HTMLElement>('#a')!;
      pressKey(a, 'ArrowDown');
      await flush(r.fixture);

      expect(document.querySelector('#b')!.getAttribute('data-highlighted')).toBe('');
      expect(a.hasAttribute('data-highlighted')).toBe(false);
    });

    it('a pointer reopen still suppresses after a keyboard open consumed its highlight', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      pressKey(trigger, 'ArrowDown');
      await flush(r.fixture);
      expect(document.querySelector('#a')!.getAttribute('data-highlighted')).toBe('');

      pressKey(document.querySelector('#a')!, 'Escape');
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);

      pointerClick(trigger);
      await flush(r.fixture);
      expect(r.instance.open()).toBe(true);
      expect(document.querySelector('[data-highlighted]')).toBeNull();
    });
  });

  describe('trigger disabled hygiene', () => {
    @Component({
      imports: IMPORTS,
      template: `
        <div forDropdownMenu [(open)]="open" [disabled]="rootDisabled()">
          <button forDropdownMenuTrigger [disabled]="triggerDisabled()">Options</button>
          @if (open()) {
            <div forMenuContent>
              <button id="a" forMenuItem>A</button>
            </div>
          }
        </div>
      `,
    })
    class TriggerDisabledHost {
      readonly open = signal(false);
      readonly rootDisabled = signal(false);
      readonly triggerDisabled = signal(false);
    }

    @Component({
      imports: IMPORTS,
      template: `
        <div forDropdownMenu [(open)]="open" [disabled]="rootDisabled()">
          <button forDropdownMenuTrigger disabled>Options</button>
          @if (open()) {
            <div forMenuContent>
              <button id="a" forMenuItem>A</button>
            </div>
          }
        </div>
      `,
    })
    class StaticDisabledHost {
      readonly open = signal(false);
      readonly rootDisabled = signal(false);
    }

    it('disables via the trigger-only input while the root stays enabled', async () => {
      const r = renderHost(TriggerDisabledHost);
      r.instance.triggerDisabled.set(true);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      trigger.click();
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);

      pressKey(trigger, 'ArrowDown');
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);

      expect(trigger.getAttribute('data-disabled')).toBe('');
      expect(trigger.hasAttribute('aria-disabled')).toBe(false);
      expect(trigger.getAttribute('disabled')).toBe('');
    });

    it('reflects disabled through the native attribute only — never aria-disabled', async () => {
      const r = renderHost(TriggerDisabledHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;

      r.instance.triggerDisabled.set(true);
      await flush(r.fixture);
      expect(trigger.getAttribute('disabled')).toBe('');
      expect(trigger.getAttribute('data-disabled')).toBe('');
      expect(trigger.hasAttribute('aria-disabled')).toBe(false);

      r.instance.triggerDisabled.set(false);
      r.instance.rootDisabled.set(true);
      await flush(r.fixture);
      expect(trigger.getAttribute('disabled')).toBe('');
      expect(trigger.getAttribute('data-disabled')).toBe('');
      expect(trigger.hasAttribute('aria-disabled')).toBe(false);
    });

    it('removes the disabled attribute it set once the trigger is re-enabled', async () => {
      const r = renderHost(TriggerDisabledHost);
      r.instance.triggerDisabled.set(true);
      await flush(r.fixture);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      expect(trigger.getAttribute('disabled')).toBe('');

      r.instance.triggerDisabled.set(false);
      await flush(r.fixture);

      expect(trigger.hasAttribute('disabled')).toBe(false);
      expect(trigger.hasAttribute('data-disabled')).toBe(false);
      expect(trigger.hasAttribute('aria-disabled')).toBe(false);

      trigger.click();
      await flush(r.fixture);
      expect(r.instance.open()).toBe(true);
    });

    it('keeps reflecting root-only disabling on the effective state', async () => {
      const r = renderHost(TriggerDisabledHost);
      r.instance.rootDisabled.set(true);
      await flush(r.fixture);

      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      trigger.click();
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);

      expect(trigger.getAttribute('data-disabled')).toBe('');
      expect(trigger.hasAttribute('aria-disabled')).toBe(false);
      expect(trigger.getAttribute('disabled')).toBe('');

      r.instance.rootDisabled.set(false);
      await flush(r.fixture);
      expect(trigger.hasAttribute('disabled')).toBe(false);
    });

    it('preserves a consumer-set static disabled while the context is enabled', async () => {
      const r = renderHost(StaticDisabledHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;

      expect(trigger.hasAttribute('disabled')).toBe(true);

      trigger.click();
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);
    });

    it('never removes a consumer-set static disabled across a root disabled cycle', async () => {
      const r = renderHost(StaticDisabledHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;

      r.instance.rootDisabled.set(true);
      await flush(r.fixture);
      expect(trigger.hasAttribute('disabled')).toBe(true);

      r.instance.rootDisabled.set(false);
      await flush(r.fixture);
      expect(trigger.hasAttribute('disabled')).toBe(true);
    });

    it('preserves a consumer-set disabled attribute that bypasses the input', async () => {
      const r = renderHost(TriggerDisabledHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      trigger.setAttribute('disabled', '');

      r.instance.rootDisabled.set(true);
      await flush(r.fixture);
      r.instance.rootDisabled.set(false);
      await flush(r.fixture);

      expect(trigger.hasAttribute('disabled')).toBe(true);
    });
  });

  describe('Escape key', () => {
    it('closes the menu and returns focus to the trigger', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      trigger.focus();
      r.instance.open.set(true);
      await flush(r.fixture);

      pressKey(document, 'Escape');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(document.activeElement).toBe(trigger);
    });
  });

  describe('close reason across an [(open)]-driven open', () => {
    it('returns focus on a model close after an earlier Tab close', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      r.instance.open.set(true);
      await flush(r.fixture);
      const item = document.querySelector<HTMLButtonElement>('#a')!;
      item.focus();
      pressKey(item, 'Tab');
      await flush(r.fixture);
      expect(r.instance.open()).toBe(false);

      r.instance.open.set(true);
      await flush(r.fixture);
      document.querySelector<HTMLButtonElement>('#b')!.focus();
      const focusSpy = vi.spyOn(trigger, 'focus');
      r.instance.open.set(false);
      await flush(r.fixture);

      expect(focusSpy).toHaveBeenCalled();
    });
  });

  describe('outside dismissal', () => {
    it('does NOT close when pointer-down lands on the trigger (exempt)', async () => {
      const r = renderHost(DropdownHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      pointerDownOn(r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!);
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
    });

    it('keeps open when (interactOutside) is preventDefault-ed', async () => {
      @Component({
        imports: IMPORTS,
        template: `
          <div forDropdownMenu [(open)]="open" (interactOutside)="$event.preventDefault()">
            <button forDropdownMenuTrigger>x</button>
            @if (open()) {
              <div forMenuContent>
                <button id="a" forMenuItem>A</button>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(true);
      }

      const r = renderHost(Host);
      await flush(r.fixture);

      const outside = document.createElement('button');
      document.body.appendChild(outside);
      pointerDownOn(outside);
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      outside.remove();
    });

    it('does not snap focus back to the trigger on a focus-outside close', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      const outside = document.createElement('input');
      document.body.appendChild(outside);
      trigger.focus();
      r.instance.open.set(true);
      await flush(r.fixture);

      outside.focus();
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(document.activeElement).toBe(outside);
      outside.remove();
    });

    it('does not snap focus back to the trigger on a pointer-down-outside close', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;
      r.instance.open.set(true);
      await flush(r.fixture);

      document.querySelector<HTMLButtonElement>('#a')!.focus();

      const outside = document.createElement('div');
      document.body.appendChild(outside);
      pointerDownOn(outside);
      await flush(r.fixture);

      expect(r.instance.open()).toBe(false);
      expect(document.activeElement).not.toBe(trigger);
      outside.remove();
    });
  });

  describe('mount / portal', () => {
    it('does not render content while closed', () => {
      renderHost(DropdownHost);
      expect(document.querySelector('[forMenuContent]')).toBeNull();
    });

    it('leaves content inside the root once open', async () => {
      const r = renderHost(DropdownHost);
      r.instance.open.set(true);
      await flush(r.fixture);

      const content = document.querySelector<HTMLElement>('[forMenuContent]')!;
      expect(content.parentElement).toBe(document.querySelector('[forDropdownMenu]'));
      expect(content.getAttribute('popover')).toBe('manual');
    });

    it('removes content when open flips false', async () => {
      const r = renderHost(DropdownHost);
      r.instance.open.set(true);
      await flush(r.fixture);
      expect(document.querySelector('[forMenuContent]')).not.toBeNull();

      r.instance.open.set(false);
      await flush(r.fixture);
      expect(document.querySelector('[forMenuContent]')).toBeNull();
    });
  });

  describe('(openChange) contract', () => {
    it('honors consumer writes via [(open)] without re-emitting (openChange)', async () => {
      let internalEmits = 0;

      @Component({
        imports: IMPORTS,
        template: `
          <div forDropdownMenu [(open)]="open" (openChange)="onChange($event)">
            <button forDropdownMenuTrigger>x</button>
            @if (open()) {
              <div forMenuContent>
                <button id="a" forMenuItem>A</button>
              </div>
            }
          </div>
        `,
      })
      class Host {
        readonly open = signal(false);
        onChange(_: boolean): void {
          internalEmits++;
        }
      }

      const r = renderHost(Host);

      r.instance.open.set(true);
      await flush(r.fixture);
      expect(internalEmits).toBe(0);

      // Internal transition (Escape) — should fire once.
      pressKey(document, 'Escape');
      await flush(r.fixture);
      expect(internalEmits).toBe(1);
    });
  });

  describe('reactive updates', () => {
    it('reflects open writes in the trigger aria-expanded', async () => {
      const r = renderHost(DropdownHost);
      const trigger = r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!;

      r.instance.open.set(true);
      await flush(r.fixture);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');

      r.instance.open.set(false);
      await flush(r.fixture);
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });
  });

  describe('scoped defaults', () => {
    it('reads the loop default from provideForDropdownMenuDefaults when no [loop] is bound', async () => {
      @Component({
        imports: IMPORTS,
        providers: [provideForDropdownMenuDefaults({ loop: false })],
        template: `
          <div forDropdownMenu [(open)]="open">
            <button forDropdownMenuTrigger>Options</button>
            @if (open()) {
              <div forMenuContent>
                <button id="a" forMenuItem>A</button>
                <button id="b" forMenuItem>B</button>
              </div>
            }
          </div>
        `,
      })
      class ScopedLoopHost {
        readonly open = signal(false);
      }

      const r = renderHost(ScopedLoopHost);
      pressKey(r.query<HTMLButtonElement>('[forDropdownMenuTrigger]')!, 'ArrowDown');
      await flush(r.fixture);
      expect(document.activeElement?.id).toBe('a');

      pressKey(document.activeElement as HTMLElement, 'ArrowUp');
      await flush(r.fixture);
      expect(document.activeElement?.id).toBe('a');
    });
  });

  describe('orphan errors', () => {
    it('throws when [forDropdownMenuTrigger] is used without [forDropdownMenu]', () => {
      @Component({
        imports: [ForDropdownMenuTrigger],
        template: `<button forDropdownMenuTrigger>orphan</button>`,
      })
      class Orphan {}

      TestBed.configureTestingModule({
        providers: [provideZonelessChangeDetection()],
      });
      const fixture = TestBed.createComponent(Orphan);
      expect(() => fixture.detectChanges()).toThrow(/\[forty-cdk\/kit-dropdown-menu\]/);
    });

    it('mentions the declaration-site rule and the explicit-reference escape hatch', () => {
      @Component({
        imports: [ForDropdownMenuTrigger],
        template: `<button forDropdownMenuTrigger>orphan</button>`,
      })
      class Orphan {}

      TestBed.configureTestingModule({
        providers: [provideZonelessChangeDetection()],
      });
      const fixture = TestBed.createComponent(Orphan);
      let error: unknown;
      try {
        fixture.detectChanges();
      } catch (e) {
        error = e;
      }
      expect(error).toBeInstanceOf(Error);
      const message = (error as Error).message;
      expect(message).toMatch(/declaration site/);
      expect(message).toMatch(/\[forDropdownMenuTrigger\]="root"/);
      expect(message).toMatch(/#root="forDropdownMenu"/);
    });
  });

  describe('explicit root reference (stamped templates)', () => {
    @Component({
      imports: [...IMPORTS, NgTemplateOutlet],
      template: `
        <ng-template #trig let-root="root">
          <button [forDropdownMenuTrigger]="root">Options</button>
        </ng-template>

        <div forDropdownMenu [(open)]="open" #root="forDropdownMenu">
          <ng-container [ngTemplateOutlet]="trig" [ngTemplateOutletContext]="{ root }" />
          @if (open()) {
            <div forMenuContent>
              <button id="a" forMenuItem>A</button>
              <button id="b" forMenuItem>B</button>
            </div>
          }
        </div>
      `,
    })
    class StampedHost {
      readonly open = signal(false);
    }

    it('opens on click and focuses the first item when the root is passed explicitly', async () => {
      const r = renderHost(StampedHost);
      const trigger = r.query<HTMLButtonElement>('button')!;

      trigger.click();
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(trigger.getAttribute('data-state')).toBe('open');
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      expect(document.activeElement?.id).toBe('a');
    });

    it('opens on ArrowUp focusing the last item through the explicit reference', async () => {
      const r = renderHost(StampedHost);
      const trigger = r.query<HTMLButtonElement>('button')!;
      trigger.focus();

      pressKey(trigger, 'ArrowUp');
      await flush(r.fixture);

      expect(r.instance.open()).toBe(true);
      expect(document.activeElement?.id).toBe('b');
    });

    it('open state stays reactive through the explicit reference', async () => {
      const r = renderHost(StampedHost);
      const trigger = r.query<HTMLButtonElement>('button')!;

      r.instance.open.set(true);
      await flush(r.fixture);
      expect(trigger.getAttribute('data-state')).toBe('open');
      expect(document.querySelector('[forMenuContent]')).not.toBeNull();

      r.instance.open.set(false);
      await flush(r.fixture);
      expect(trigger.getAttribute('data-state')).toBe('closed');
      expect(document.querySelector('[forMenuContent]')).toBeNull();
    });

    @Component({
      imports: [...IMPORTS, NgTemplateOutlet],
      template: `
        <ng-template #trig let-root="root">
          <button data-testid="trigger" [forDropdownMenuTrigger]="root">Options</button>
        </ng-template>

        <div forDropdownMenu [(open)]="openA" #a="forDropdownMenu">
          @if (openA()) {
            <div forMenuContent data-testid="content-a">
              <button forMenuItem>A</button>
            </div>
          }
        </div>
        <div forDropdownMenu [(open)]="openB" #b="forDropdownMenu">
          @if (openB()) {
            <div forMenuContent data-testid="content-b">
              <button forMenuItem>B</button>
            </div>
          }
        </div>

        <ng-container
          [ngTemplateOutlet]="trig"
          [ngTemplateOutletContext]="{ root: useB() ? b : a }"
        />
      `,
    })
    class RetargetedHost {
      readonly openA = signal(false);
      readonly openB = signal(false);
      readonly useB = signal(false);
    }

    it('follows an explicit root swapped at runtime', async () => {
      const r = renderHost(RetargetedHost);
      const trigger = r.query<HTMLButtonElement>('[data-testid="trigger"]')!;

      r.instance.useB.set(true);
      await flush(r.fixture);
      trigger.click();
      await flush(r.fixture);

      expect(r.query('[data-testid="trigger"]')).toBe(trigger);
      expect(r.instance.openA()).toBe(false);
      expect(r.instance.openB()).toBe(true);
      expect(trigger.getAttribute('aria-controls')).toBe(
        document.querySelector('[data-testid="content-b"]')!.id,
      );
    });
  });
});

@Component({
  imports: IMPORTS,
  template: `
    <div forDropdownMenu [(open)]="open" [disabled]="rootDisabled()">
      <span
        tabindex="0"
        forDropdownMenuTrigger
        #trigger="forDropdownMenuTrigger"
        [id]="id()"
        [disabled]="disabled()"
        >Options</span
      >
      @if (open()) {
        <div forMenuContent><button forMenuItem>A</button></div>
      }
    </div>
    <output>{{ trigger.id() }}</output>
  `,
})
class SpanTriggerHost {
  readonly open = signal(true);
  readonly id = signal<string | null>('mine');
  readonly disabled = signal(false);
  readonly rootDisabled = signal(false);
}

describe('ForDropdownMenuTrigger on an element that is not a button', () => {
  afterEachOverlayCleanup();

  it('leaves an open menu open when it is pressed while disabled', async () => {
    const r = renderHost(SpanTriggerHost);
    const trigger = r.query<HTMLElement>('[forDropdownMenuTrigger]')!;
    for (const disabled of [r.instance.disabled, r.instance.rootDisabled]) {
      disabled.set(true);
      await flush(r.fixture);
      trigger.click();
      await flush(r.fixture);
      expect(r.instance.open()).toBe(true);
      disabled.set(false);
    }
    await flush(r.fixture);
    trigger.click();
    await flush(r.fixture);
    expect(r.instance.open()).toBe(false);
  });

  it('has the bound [id] in id() and in the name of the menu, and follows it', async () => {
    const r = renderHost(SpanTriggerHost);
    const ids = (): (string | null | undefined)[] => [
      r.query('[forDropdownMenuTrigger]')!.id,
      r.query('output')!.textContent,
      document.querySelector('[forMenuContent]')!.getAttribute('aria-labelledby'),
    ];
    await flush(r.fixture);
    expect(ids()).toEqual(['mine', 'mine', 'mine']);

    r.instance.id.set('other');
    await flush(r.fixture);
    expect(ids()).toEqual(['other', 'other', 'other']);
  });
});
