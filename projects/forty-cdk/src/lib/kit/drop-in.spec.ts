import { Component, Directive, signal, viewChild } from '@angular/core';

import { pointerEvent, pressKey, pressWithMouse } from 'forty-cdk/testing';

import { afterEachOverlayCleanup, flush, renderHost, stubPopover } from '../../test-utils';
import {
  ForCombobox,
  ForComboboxContent,
  ForComboboxInput,
  ForComboboxList,
  ForComboboxOption,
  ForComboboxToggle,
  ForComboboxTrigger,
} from 'forty-cdk/kit-combobox';
import { ForContextMenuTrigger } from 'forty-cdk/kit-context-menu';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import {
  ForMenu,
  ForMenuContent,
  ForMenuItem,
  ForMenuSub,
  ForMenuSubTrigger,
} from 'forty-cdk/kit-menu';

stubPopover();

@Directive({
  selector: '[ownInput]',
  hostDirectives: [ForComboboxInput],
  host: { '(keydown.enter)': '$event.preventDefault()' },
})
class OwnInput {}

describe('kit: code written for the published Combobox', () => {
  afterEachOverlayCleanup();

  @Component({
    imports: [ForCombobox, ForComboboxContent, ForComboboxOption, ForComboboxToggle, OwnInput],
    template: `
      <div forCombobox #cb="forCombobox" [(value)]="value" [(query)]="query">
        <input ownInput />
        <button forComboboxToggle (click)="cb.open() && cb.input()?.select()"></button>
        @if (cb.open()) {
          <div forComboboxContent>
            <div forComboboxOption value="Madrid">Madrid</div>
          </div>
        }
      </div>
    `,
  })
  class ComboboxHost {
    readonly combobox = viewChild.required(ForCombobox);
    readonly value = signal<readonly string[]>([]);
    readonly query = signal('Mad');
  }

  it('selects with an Enter that the wrapper keeps from submitting the form', async () => {
    const { fixture, instance, query } = renderHost(ComboboxHost);
    instance.combobox().openOverlay('first');
    await flush(fixture);
    pressKey(query('input')!, 'Enter');

    expect(instance.value()).toEqual(['Madrid']);
  });

  it('has opened when the toggle tells the application of the click', async () => {
    const { fixture, query } = renderHost(ComboboxHost);
    await flush(fixture);
    const input = query<HTMLInputElement>('input')!;
    query<HTMLElement>('button')!.click();

    expect(input.value.slice(input.selectionStart!, input.selectionEnd!)).toBe('Mad');
  });
});

describe('kit: a Combobox list in a surface that is not its own', () => {
  @Component({
    imports: [ForCombobox, ForComboboxInput, ForComboboxList, ForComboboxOption],
    template: `
      <div forCombobox [open]="true" multiple [readonly]="readonly()" [(value)]="value">
        <input forComboboxInput />
        <div forComboboxList ariaLabel="States">
          <div forComboboxOption value="new" id="new">New</div>
          <div forComboboxOption value="done" id="done">Done</div>
        </div>
      </div>
    `,
  })
  class ListHost {
    readonly value = signal<readonly string[]>([]);
    readonly readonly = signal(false);
  }

  it('selects by pointer, once, and leaves focus in the field', async () => {
    const { fixture, instance, query } = renderHost(ListHost);
    await flush(fixture);
    query('input')!.focus();
    for (const id of ['#new', '#done']) {
      pressWithMouse(query<HTMLElement>(id)!);
    }

    expect(instance.value()).toEqual(['new', 'done']);
    expect(document.activeElement).toBe(query('input'));
  });

  it('highlights the option under the pointer', async () => {
    const { fixture, query } = renderHost(ListHost);
    await flush(fixture);
    const later = Date.now() + 1000;
    vi.spyOn(Date, 'now').mockReturnValue(later);
    query('#done')!.dispatchEvent(pointerEvent('pointermove', { pointerType: 'mouse' }));
    await flush(fixture);

    expect(query('#done')!.hasAttribute('data-highlighted')).toBe(true);
  });

  it('selects nothing while it is read-only', async () => {
    const { fixture, instance, query } = renderHost(ListHost);
    instance.readonly.set(true);
    await flush(fixture);
    query<HTMLElement>('#new')!.click();

    expect(instance.value()).toEqual([]);
  });
});

describe('kit: a label for the search of a picker', () => {
  @Component({
    imports: [
      ForCombobox,
      ForComboboxContent,
      ForComboboxInput,
      ForComboboxList,
      ForComboboxTrigger,
    ],
    template: `
      <div forCombobox #cb="forCombobox" [(open)]="open">
        <label [htmlFor]="cb.inputId()">Search</label>
        <button forComboboxTrigger>Pick</button>
        @if (cb.open()) {
          <div forComboboxContent>
            @if (own()) {
              <input forComboboxInput id="own" />
            } @else {
              <input forComboboxInput />
            }
            <div forComboboxList></div>
          </div>
        }
      </div>
    `,
  })
  class LabelHost {
    readonly open = signal(false);
    readonly own = signal(false);
  }

  it.each([false, true])(
    'points at the field before and after it mounts, own id: %s',
    async (own) => {
      const { fixture, instance, query } = renderHost(LabelHost);
      const label = query<HTMLLabelElement>('label')!;
      const before = label.htmlFor;
      expect(before).not.toBe('');

      instance.own.set(own);
      instance.open.set(true);
      await flush(fixture);
      const field = query<HTMLInputElement>('input')!;
      expect(field.id).toBe(own ? 'own' : before);
      expect(label.control).toBe(field);
    },
  );
});

describe('kit: focus after a menu that the application moved it from', () => {
  afterEachOverlayCleanup();

  @Component({
    imports: [
      ForDropdownMenu,
      ForDropdownMenuTrigger,
      ForMenuContent,
      ForMenuItem,
      ForMenuSub,
      ForMenuSubTrigger,
    ],
    template: `
      <div
        forDropdownMenu
        #menu="forDropdownMenu"
        (focusOutside)="keeps() && $event.preventDefault()"
      >
        <button forDropdownMenuTrigger id="trigger">Sections</button>
        @if (menu.open()) {
          <div forMenuContent>
            <button forMenuItem id="go" (activate)="section.focus()">Go</button>
            <button forMenuItem id="stay">Stay</button>
            <div forMenuSub #sub="forMenuSub">
              <button forMenuSubTrigger id="more">More</button>
              @if (sub.open()) {
                <div forMenuSubContent>
                  <button forMenuItem id="deep" (activate)="section.focus()">Deep</button>
                </div>
              }
            </div>
          </div>
        }
      </div>
      <section #section id="section" tabindex="-1"></section>
    `,
  })
  class SectionsHost {
    readonly menu = viewChild.required(ForDropdownMenu);
    readonly keeps = signal(false);
  }

  async function press(
    ids: readonly string[],
    keeps = false,
  ): Promise<{ focused: string; open: boolean }> {
    const { fixture, instance } = renderHost(SectionsHost);
    instance.keeps.set(keeps);
    for (const id of ['trigger', ...ids]) {
      document.getElementById(id)!.click();
      await flush(fixture);
    }
    return { focused: document.activeElement!.id, open: instance.menu().open() };
  }

  it('leaves focus where the pressed item took it', async () => {
    expect(await press(['go'])).toEqual({ focused: 'section', open: false });
  });

  it('leaves focus where an item of a submenu took it', async () => {
    expect(await press(['more', 'deep'])).toEqual({ focused: 'section', open: false });
  });

  it('takes focus back when the item left it alone', async () => {
    expect(await press(['stay'])).toEqual({ focused: 'trigger', open: false });
  });

  it('takes focus back when the menu was told to ignore focus that leaves', async () => {
    expect(await press(['go'], true)).toEqual({ focused: 'trigger', open: false });
  });
});

describe('kit: the element a menu was opened from', () => {
  afterEachOverlayCleanup();

  @Component({
    imports: [ForContextMenuTrigger, ForDropdownMenuTrigger, ForMenu, ForMenuContent, ForMenuItem],
    template: `
      <div forMenu #row="forMenu" ariaLabel="Row">
        <p [forContextMenuTrigger]="row" id="area">Text</p>
        <button forDropdownMenuTrigger id="button">More</button>
        @if (row.open()) {
          <div forMenuContent><button forMenuItem>Edit</button></div>
        }
      </div>
    `,
  })
  class RowHost {
    readonly menu = viewChild.required(ForMenu);
  }

  it('is the one the user used last', async () => {
    const { fixture, instance, query } = renderHost(RowHost);
    const [area, button] = [query<HTMLElement>('#area')!, query<HTMLElement>('#button')!];
    area.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    await flush(fixture);
    expect(instance.menu().trigger()).toBe(area);

    instance.menu().open.set(false);
    await flush(fixture);
    button.click();
    await flush(fixture);
    expect(instance.menu().trigger()).toBe(button);
  });
});
