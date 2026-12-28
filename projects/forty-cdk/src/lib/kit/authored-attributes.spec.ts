import { isPlatformBrowser } from '@angular/common';
import { Component, Directive, inject, PLATFORM_ID, signal } from '@angular/core';

import {
  ForAccordion,
  ForAccordionContent,
  ForAccordionItem,
  ForAccordionTrigger,
} from 'forty-cdk/accordion';
import {
  ForCombobox,
  ForComboboxContent,
  ForComboboxInput,
  ForComboboxList,
} from 'forty-cdk/kit-combobox';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenu, ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';
import { ForRadio, ForRadioGroup } from 'forty-cdk/kit-radio-group';
import { ForSelect, ForSelectContent, ForSelectTrigger } from 'forty-cdk/kit-select';
import { ForTabs, ForTabsContent, ForTabsList, ForTabsTrigger } from 'forty-cdk/kit-tabs';
import { ForTree } from 'forty-cdk/kit-tree';
import { pressKey } from 'forty-cdk/testing';

import { afterEachOverlayCleanup, renderHost, stubPopover } from '../../test-utils';
import { hydrationHarness } from '../../test-utils/hydration';

stubPopover();

@Component({
  imports: [
    ForCombobox,
    ForComboboxContent,
    ForComboboxInput,
    ForComboboxList,
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenu,
    ForMenuContent,
    ForMenuItem,
    ForSelect,
    ForSelectContent,
    ForSelectTrigger,
    ForTabs,
    ForTabsContent,
    ForTabsList,
    ForTabsTrigger,
  ],
  template: `
    <span id="heading">Heading</span>
    @switch (shown()) {
      @case ('menu') {
        <div forDropdownMenu [(open)]="open">
          <button forDropdownMenuTrigger>Menu</button>
          @if (open()) {
            <div forMenuContent class="surface" aria-label="Written">
              <a href="#there" forMenuItem (activate)="pressed.push('link')">There</a>
            </div>
          }
        </div>
      }
      @case ('bound') {
        <div forDropdownMenu [open]="true">
          <button forDropdownMenuTrigger>Menu</button>
          <div forMenuContent class="surface" [attr.aria-label]="written()"></div>
        </div>
      }
      @case ('input') {
        <div forDropdownMenu [open]="true" [ariaLabel]="written()">
          <button forDropdownMenuTrigger>Menu</button>
          <div forMenuContent class="surface"></div>
        </div>
      }
      @case ('unnamed') {
        <div forMenu [open]="true">
          <div forMenuContent class="surface" [attr.aria-label]="written()"></div>
        </div>
      }
      @case ('menu by id') {
        <div forDropdownMenu [open]="true">
          <button forDropdownMenuTrigger>Menu</button>
          <div forMenuContent class="surface" aria-label="Written" aria-labelledby="heading"></div>
        </div>
      }
      @case ('select') {
        <label for="pick">Field</label>
        <div forSelect [open]="true">
          <button forSelectTrigger id="pick">Pick</button>
          <div forSelectContent class="surface" aria-label="Written"></div>
        </div>
      }
      @case ('combobox') {
        <label for="type">Field</label>
        <div forCombobox [open]="true">
          <input forComboboxInput id="type" />
          <div forComboboxContent class="surface" aria-label="Written"></div>
        </div>
      }
      @case ('combobox list') {
        <label for="type">Field</label>
        <div forCombobox [open]="true">
          <input forComboboxInput id="type" />
          <div forComboboxContent>
            <div forComboboxList class="surface" aria-label="Written"></div>
          </div>
        </div>
      }
      @default {
        <div forTabs value="a">
          <div forTabsList><button forTabsTrigger value="a">A</button></div>
          <div forTabsContent value="a" class="surface" aria-label="Written"></div>
        </div>
      }
    }
  `,
})
class SurfacesHost {
  readonly shown = signal('');
  readonly open = signal(true);
  readonly written = signal('Written');
  readonly pressed: string[] = [];
}

@Directive({
  selector: '[wrapped]',
  host: { 'aria-label': 'Wrapper', 'aria-labelledby': 'heading' },
})
class Wrapped {}

@Component({
  imports: [ForRadioGroup, ForTabs, ForTabsContent, ForTabsList, ForTabsTrigger, ForTree, Wrapped],
  template: `
    <div forTabs value="a">
      <div forTabsList wrapped class="named" ariaLabel="Input">
        <button forTabsTrigger value="a">A</button>
      </div>
      <div forTabsContent wrapped value="a" class="panel"></div>
    </div>
    <div forRadioGroup wrapped class="named" ariaLabel="Input"></div>
    <ul forTree wrapped class="named" ariaLabel="Input"></ul>
    <div forTabs><div forTabsList class="empty" aria-label="" ariaLabel="Input"></div></div>
    <div forRadioGroup class="empty" aria-label="" ariaLabel="Input"></div>
    <ul forTree class="empty" aria-label="" ariaLabel="Input"></ul>
  `,
})
class WrappersHost {}

@Component({
  selector: 'served-host',
  imports: [ForRadio, ForRadioGroup, ForTabs, ForTabsContent, ForTabsList, ForTabsTrigger],
  template: `
    <div forTabs [value]="browser ? 'b' : 'a'">
      <div forTabsList>
        <button forTabsTrigger value="a">A</button>
        <button forTabsTrigger value="b" class="tab" [disabled]="!browser">B</button>
      </div>
      <div forTabsContent value="a"></div>
      <div forTabsContent value="b" class="panel"></div>
    </div>
    <div forRadioGroup class="group" [invalid]="!browser" [required]="!browser">
      <button forRadio value="a">A</button>
    </div>
  `,
})
class ServedHost {
  readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
}

describe('kit primitives: what the consumer writes on a piece', () => {
  afterEachOverlayCleanup();

  async function surface(shown: string) {
    const page = renderHost(SurfacesHost);
    page.instance.shown.set(shown);
    await page.flush();
    return { ...page, content: document.querySelector<HTMLElement>('.surface')! };
  }

  it.each(['menu', 'select', 'combobox', 'combobox list', 'tabs'])(
    'names a surface with its aria-label: %s',
    async (shown) => {
      const { content } = await surface(shown);

      expect(content.getAttribute('aria-label')).toBe('Written');
      expect(content.hasAttribute('aria-labelledby')).toBe(false);
    },
  );

  it('says that a bound aria-label does not name a surface its trigger names', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { content } = await surface('bound');

    expect(content.getAttribute('aria-labelledby')).not.toBeNull();
    expect(warn.mock.calls.map(([message]) => String(message))).toEqual([
      expect.stringContaining('FORCDK-CORE-015'),
    ]);
  });

  it.each(['menu', 'input', 'unnamed'])('warns of no other name: %s', async (shown) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { content } = await surface(shown);

    expect(content.getAttribute('aria-label')).toBe('Written');
    expect(content.hasAttribute('aria-labelledby')).toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });

  it('names a surface with its aria-labelledby before anything else', async () => {
    const { content } = await surface('menu by id');

    expect(content.getAttribute('aria-labelledby')).toBe('heading');
  });

  it('keeps the name a wrapper gives, and takes an empty one as none', async () => {
    const { queryAll, query, flush: settle } = renderHost(WrappersHost);
    await settle();
    const labels = (selector: string) =>
      queryAll(selector).map((each) => each.getAttribute('aria-label'));

    expect(labels('.named')).toEqual(['Wrapper', 'Wrapper', 'Wrapper']);
    expect(labels('.empty')).toEqual(['Input', 'Input', 'Input']);
    expect(query('.panel')!.getAttribute('aria-labelledby')).toBe('heading');
  });

  it('leaves Enter on a link of a menu to the browser, whose click presses it once', async () => {
    const { content, instance, flush: settle } = await surface('menu');
    const link = content.querySelector('a')!;
    link.focus();

    expect(pressKey(link, 'Enter', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(pressKey(link, 'Enter').defaultPrevented).toBe(false);
    expect(instance.pressed).toEqual([]);
    expect(instance.open()).toBe(true);

    link.click();
    await settle();
    expect(instance.pressed).toEqual(['link']);
    expect(instance.open()).toBe(false);
  });
});

describe('kit primitives: hydration', () => {
  const harness = hydrationHarness();

  it('drops the state of the server that is not the one of the browser', async () => {
    const { serverHtml } = await harness.renderThenHydrate(ServedHost, 'served-host');
    const server = new DOMParser().parseFromString(serverHtml, 'text/html');
    const read = (root: ParentNode): (string | null)[] => [
      root.querySelector('.panel')!.getAttribute('aria-hidden'),
      root.querySelector('.tab')!.getAttribute('aria-disabled'),
      root.querySelector('.group')!.getAttribute('aria-invalid'),
      root.querySelector('.group')!.getAttribute('aria-required'),
    ];

    expect(read(server)).toEqual(['true', 'true', 'true', 'true']);
    expect(read(document)).toEqual([null, null, null, null]);
  });
});

@Component({
  imports: [
    ForAccordion,
    ForAccordionContent,
    ForAccordionItem,
    ForAccordionTrigger,
    ForTabs,
    ForTabsContent,
    ForTabsList,
    ForTabsTrigger,
  ],
  template: `
    <div forTabs value="a">
      <div forTabsList><button forTabsTrigger id="tab" value="a">A</button></div>
      <div forAccordion [value]="['x']">
        <div forAccordionItem value="x">
          <button forAccordionTrigger id="header">X</button>
          @if (shared()) {
            <div forTabsContent value="a" forAccordionContent class="panel"></div>
          } @else {
            <div forTabsContent value="a" class="panel"></div>
          }
        </div>
      </div>
    </div>
  `,
})
class SharedPanelHost {
  readonly shared = signal(true);
}

describe('kit primitives: a name that a published piece also gives', () => {
  it('warns once, and keeps one of the two names', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { query, flush: settle, instance } = renderHost(SharedPanelHost);
    await settle();
    const messages = warn.mock.calls.map(([message]) => String(message));
    expect(messages.filter((message) => message.includes('FORCDK-CORE-013'))).toHaveLength(1);
    expect(['tab', 'header']).toContain(query('.panel')!.getAttribute('aria-labelledby'));

    warn.mockClear();
    instance.shared.set(false);
    await settle();
    expect(query('.panel')!.getAttribute('aria-labelledby')).toBe('tab');
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
