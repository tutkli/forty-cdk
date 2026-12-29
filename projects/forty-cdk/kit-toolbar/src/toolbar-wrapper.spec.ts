import { Component, Directive, inject, signal } from '@angular/core';

import { item } from 'forty-cdk/kit';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';
import { pressKey } from 'forty-cdk/testing';
import { ForToggleGroup, ForToggleGroupItem } from 'forty-cdk/kit-toggle-group';

import { afterEachOverlayCleanup, renderHost, stubPopover } from '../../src/test-utils';

import { ForToolbar, provideForToolbar } from './toolbar';
import { ForToolbarButton } from './toolbar-button';
import { FOR_TOOLBAR_CONTEXT } from './toolbar-context';

stubPopover();

@Directive({
  selector: '[wrapperToolbar]',
  exportAs: 'wrapperToolbar',
  providers: provideForToolbar(WrapperToolbar),
  host: { class: 'wrapper-toolbar' },
})
class WrapperToolbar extends ForToolbar {}

@Directive({
  selector: '[handWrittenToolbar]',
  providers: [{ provide: FOR_TOOLBAR_CONTEXT, useExisting: HandWrittenToolbar }],
})
class HandWrittenToolbar extends ForToolbar {}

@Component({
  imports: [WrapperToolbar, ForToolbarButton, ForToggleGroup, ForToggleGroupItem],
  template: `
    <div wrapperToolbar aria-label="Formatting">
      <button forToolbarButton data-testid="a">A</button>
      <div forToggleGroup>
        <button forToggleGroupItem value="b" data-testid="b">B</button>
        <button forToggleGroupItem value="c" data-testid="c">C</button>
      </div>
    </div>
  `,
})
class WrapperHost {}

@Component({
  imports: [HandWrittenToolbar, ForToolbarButton, ForToggleGroup, ForToggleGroupItem],
  template: `
    <div handWrittenToolbar aria-label="Formatting">
      <button forToolbarButton data-testid="a">A</button>
      <div forToggleGroup>
        <button forToggleGroupItem value="b" data-testid="b">B</button>
        <button forToggleGroupItem value="c" data-testid="c">C</button>
      </div>
    </div>
  `,
})
class HandWrittenHost {}

function tabStops(el: HTMLElement): string[] {
  return Array.from(el.querySelectorAll<HTMLElement>('[tabindex="0"]')).map(
    (node) => node.dataset['testid']!,
  );
}

describe('ForToolbar subclass wrapper', () => {
  it('keeps a single tab stop across a nested toggle group when the subclass spreads provideForToolbar', async () => {
    const { el, flush } = renderHost(WrapperHost);
    await flush();

    expect(el.querySelector('[wrapperToolbar]')?.getAttribute('role')).toBe('toolbar');
    expect(tabStops(el)).toEqual(['a']);
  });

  it('moves focus from a toolbar button into the nested toggle items with the arrow keys', async () => {
    const { el, flush } = renderHost(WrapperHost);
    await flush();
    const a = el.querySelector<HTMLElement>('[data-testid="a"]')!;
    const b = el.querySelector<HTMLElement>('[data-testid="b"]')!;
    const c = el.querySelector<HTMLElement>('[data-testid="c"]')!;

    a.focus();
    pressKey(a, 'ArrowRight');
    await flush();
    expect(document.activeElement).toBe(b);

    pressKey(b, 'ArrowRight');
    await flush();
    expect(document.activeElement).toBe(c);
    expect(tabStops(el)).toEqual(['c']);
  });

  it('splits the tab stop when a subclass re-provides only FOR_TOOLBAR_CONTEXT', async () => {
    const { el, flush } = renderHost(HandWrittenHost);
    await flush();

    expect(tabStops(el)).toEqual(['a', 'b']);
  });
});

@Directive({ selector: '[ownControl]' })
class OwnControl {
  constructor() {
    item(inject(FOR_TOOLBAR_CONTEXT).items);
  }
}

@Component({
  imports: [
    ForToolbar,
    ForToolbarButton,
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
    OwnControl,
  ],
  template: `
    <div forToolbar aria-label="Formatting" [orientation]="orientation()">
      <span ownControl data-testid="own">Own</span>
      <div forDropdownMenu #menu="forDropdownMenu">
        <button forToolbarButton forDropdownMenuTrigger data-testid="more">More</button>
        @if (menu.open()) {
          <div forMenuContent>
            <button forMenuItem data-testid="cut">Cut</button>
            <button forMenuItem data-testid="copy">Copy</button>
          </div>
        }
      </div>
      <button forToolbarButton data-testid="last">Last</button>
    </div>
  `,
})
class MixedHost {
  readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
}

describe('ForToolbar with controls of other families', () => {
  afterEachOverlayCleanup();

  async function render() {
    const page = renderHost(MixedHost);
    await page.flush();
    const part = (id: string): HTMLElement => page.query<HTMLElement>(`[data-testid="${id}"]`)!;
    const press = async (key: string): Promise<string | undefined> => {
      pressKey(document.activeElement as HTMLElement, key);
      await page.flush();
      return (document.activeElement as HTMLElement).dataset['testid'];
    };
    return { ...page, part, press };
  }

  it('moves through a control that joins its list, under one tab stop', async () => {
    const { el, part, press } = await render();
    expect(tabStops(el)).toEqual(['own']);
    part('own').focus();
    expect(await press('ArrowRight')).toBe('more');
    expect(await press('ArrowLeft')).toBe('own');
  });

  it('leaves the keys of a menu written inside it to the menu', async () => {
    const { part, press } = await render();
    part('more').focus();
    expect(await press('ArrowDown')).toBe('cut');
    expect(await press('ArrowDown')).toBe('copy');
    expect(await press('ArrowRight')).toBe('copy');
    expect(await press('Escape')).toBe('more');
    expect(await press('ArrowRight')).toBe('last');
  });

  it('opens the menu of a button without moving on when the arrow is also its own', async () => {
    const { instance, flush, part, press } = await render();
    instance.orientation.set('vertical');
    await flush();
    part('more').focus();
    expect(await press('ArrowDown')).toBe('cut');
  });
});
