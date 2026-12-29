import { booleanAttribute, Component, Directive, input, signal } from '@angular/core';

import {
  ForCombobox,
  ForComboboxContent,
  ForComboboxInput,
  ForComboboxOption,
} from 'forty-cdk/kit-combobox';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';
import { FOR_MENUBAR_CONTEXT, ForMenubar, ForMenubarTrigger } from 'forty-cdk/kit-menubar';
import { FOR_RADIO_GROUP_CONTEXT, ForRadio, ForRadioGroup } from 'forty-cdk/kit-radio-group';
import {
  FOR_SELECT_CONTEXT,
  ForSelect,
  ForSelectContent,
  ForSelectOption,
  ForSelectTrigger,
} from 'forty-cdk/kit-select';
import { FOR_TABS_CONTEXT, ForTabs, ForTabsList, ForTabsTrigger } from 'forty-cdk/kit-tabs';
import {
  FOR_TOGGLE_GROUP_CONTEXT,
  ForToggleGroup,
  ForToggleGroupItem,
} from 'forty-cdk/kit-toggle-group';
import { ForToolbar, ForToolbarButton, provideForToolbar } from 'forty-cdk/kit-toolbar';
import { FOR_TREE_CONTEXT, ForTree, ForTreeItem } from 'forty-cdk/kit-tree';
import { pressKey } from 'forty-cdk/testing';

import { afterEachOverlayCleanup, renderHost, stubPopover } from '../../test-utils';

stubPopover();

@Directive({ selector: '[offOption]' })
class OffOption extends ForSelectOption {
  override readonly disabled = input(true, { transform: booleanAttribute });
}

@Directive({ selector: '[offSuggestion]' })
class OffSuggestion extends ForComboboxOption {
  override readonly disabled = input(true, { transform: booleanAttribute });
}

@Directive({ selector: '[offItem]' })
class OffItem extends ForMenuItem {
  override readonly disabled = input(true, { transform: booleanAttribute });
}

@Directive({ selector: '[offTab]' })
class OffTab extends ForTabsTrigger {
  override readonly disabled = input(true, { transform: booleanAttribute });
}

@Directive({ selector: '[offRadio]' })
class OffRadio extends ForRadio {
  override readonly disabled = input(true, { transform: booleanAttribute });
}

@Directive({
  selector: '[rowGroup]',
  providers: [{ provide: FOR_RADIO_GROUP_CONTEXT, useExisting: RowGroup }],
})
class RowGroup extends ForRadioGroup {
  override readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  override readonly loop = input(false, { transform: booleanAttribute });
  override readonly ariaLabel = input<string | null>('Row');
}

@Directive({
  selector: '[columnTabs]',
  providers: [{ provide: FOR_TABS_CONTEXT, useExisting: ColumnTabs }],
})
class ColumnTabs extends ForTabs {
  override readonly orientation = input<'horizontal' | 'vertical'>('vertical');
  override readonly loop = input(false, { transform: booleanAttribute });
}

@Directive({
  selector: '[rowTree]',
  providers: [{ provide: FOR_TREE_CONTEXT, useExisting: RowTree }],
})
class RowTree extends ForTree {
  override readonly orientation = input<'vertical' | 'horizontal'>('horizontal');
  override readonly multiple = input(true, { transform: booleanAttribute });
}

@Directive({
  selector: '[byLetter]',
  providers: [{ provide: FOR_SELECT_CONTEXT, useExisting: ByLetter }],
})
class ByLetter extends ForSelect {
  override readonly compareWith = input((a: string, b: string) => a[0] === b[0]);
}

@Directive({
  selector: '[columnBar]',
  providers: [{ provide: FOR_MENUBAR_CONTEXT, useExisting: ColumnBar }],
})
class ColumnBar extends ForMenubar {
  override readonly orientation = input<'horizontal' | 'vertical'>('vertical');
  override readonly loop = input(false, { transform: booleanAttribute });
}

@Directive({
  selector: '[offToolbarButton]',
})
class OffToolbarButton extends ForToolbarButton {
  override readonly disabled = input(true, { transform: booleanAttribute });
}

@Directive({
  selector: '[columnToolbar]',
  providers: provideForToolbar(ColumnToolbar),
})
class ColumnToolbar extends ForToolbar {
  override readonly orientation = input<'horizontal' | 'vertical'>('vertical');
  override readonly loop = input(false, { transform: booleanAttribute });
}

@Directive({
  selector: 'button[offToggle]',
})
class OffToggle extends ForToggleGroupItem {
  override readonly disabled = input(true, { transform: booleanAttribute });
}

@Directive({
  selector: '[columnToggles]',
  providers: [{ provide: FOR_TOGGLE_GROUP_CONTEXT, useExisting: ColumnToggles }],
})
class ColumnToggles extends ForToggleGroup {
  override readonly ariaLabel = input<string | null>('Column');
  override readonly orientation = input<'horizontal' | 'vertical'>('vertical');
  override readonly loop = input(false, { transform: booleanAttribute });
}

@Component({
  imports: [
    ByLetter,
    ColumnBar,
    ColumnTabs,
    ColumnToggles,
    ColumnToolbar,
    ForCombobox,
    ForComboboxContent,
    ForComboboxInput,
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenubarTrigger,
    ForRadio,
    ForSelect,
    ForSelectContent,
    ForSelectOption,
    ForSelectTrigger,
    ForTabsList,
    ForTabsTrigger,
    ForToggleGroupItem,
    ForToolbarButton,
    ForTreeItem,
    OffItem,
    OffOption,
    OffRadio,
    OffSuggestion,
    OffTab,
    OffToggle,
    OffToolbarButton,
    RowGroup,
    RowTree,
  ],
  template: `
    @switch (shown()) {
      @case ('select') {
        <div forSelect [open]="true" [(value)]="picked">
          <button forSelectTrigger>Pick</button>
          <div forSelectContent><button offOption value="a" id="off">A</button></div>
        </div>
      }
      @case ('combobox') {
        <div forCombobox [open]="true" [(value)]="picked">
          <input forComboboxInput />
          <div forComboboxContent><div offSuggestion value="a" id="off">A</div></div>
        </div>
      }
      @case ('menubar') {
        <div columnBar id="root">
          <button forMenubarTrigger value="a" id="first">A</button>
          <button forMenubarTrigger value="b" id="last">B</button>
        </div>
      }
      @case ('menu') {
        <div forDropdownMenu [open]="true">
          <button forDropdownMenuTrigger>Menu</button>
          <div forMenuContent>
            <button offItem id="off" (activate)="picked.set(['item'])">A</button>
          </div>
        </div>
      }
      @case ('radio') {
        <div rowGroup id="root" (valueChange)="picked.set([$event ?? ''])">
          <button forRadio value="a" id="first">A</button>
          <button forRadio value="b" id="last">B</button>
          <button offRadio value="c" id="off">C</button>
        </div>
      }
      @case ('tabs') {
        <div columnTabs (valueChange)="picked.set([$event ?? ''])">
          <div forTabsList id="root">
            <button offTab value="c" id="off">C</button>
            <button forTabsTrigger value="a" id="first">A</button>
            <button forTabsTrigger value="b" id="last">B</button>
          </div>
        </div>
      }
      @case ('toggles') {
        <div columnToggles id="root" (valueChange)="picked.set($event)">
          <button offToggle value="c" id="off">C</button>
          <button forToggleGroupItem value="a" id="first">A</button>
          <button forToggleGroupItem value="b" id="last">B</button>
        </div>
      }
      @case ('toolbar') {
        <div columnToolbar id="root">
          <button offToolbarButton id="off" (click)="picked.set(['off'])">C</button>
          <button forToolbarButton id="first">A</button>
          <button forToolbarButton id="last">B</button>
        </div>
      }
      @case ('tree') {
        <ul rowTree id="root">
          <li forTreeItem value="a" id="first">A</li>
          <li forTreeItem value="b" id="last">B</li>
        </ul>
      }
      @default {
        <div byLetter [open]="true" [value]="['apple']">
          <button forSelectTrigger>Pick</button>
          <div forSelectContent><button forSelectOption value="avocado" id="off">A</button></div>
        </div>
      }
    }
  `,
})
class OverridesHost {
  readonly shown = signal('');
  readonly picked = signal<readonly string[]>([]);
}

describe('kit primitives: a subclass that declares an input again', () => {
  afterEachOverlayCleanup();

  async function render(shown: string) {
    const page = renderHost(OverridesHost);
    page.instance.shown.set(shown);
    await page.flush();
    return { ...page, part: (id: string) => page.query(`#${id}`)! };
  }

  it.each(['select', 'combobox', 'menu', 'radio', 'tabs', 'toggles', 'toolbar'])(
    'does not press an item it disables: %s',
    async (shown) => {
      const { part, instance, flush: settle } = await render(shown);
      expect(part('off').getAttribute('aria-disabled')).toBe('true');
      expect(part('off').hasAttribute('data-disabled')).toBe(true);
      part('off').click();
      await settle();
      expect(instance.picked()).toEqual([]);
    },
  );

  it.each([
    ['radio', 'ArrowRight', 'horizontal'],
    ['tabs', 'ArrowDown', 'vertical'],
    ['menubar', 'ArrowDown', 'vertical'],
    ['toggles', 'ArrowDown', null],
    ['toolbar', 'ArrowDown', 'vertical'],
  ])('moves on its axis and stops at the end: %s', async (shown, key, orientation) => {
    const { part } = await render(shown);
    expect(part('root').getAttribute('aria-orientation')).toBe(orientation);
    part('first').focus();
    pressKey(part('first'), key);
    expect(document.activeElement).toBe(part('last'));
    pressKey(part('last'), key);
    expect(document.activeElement).toBe(part('last'));
  });

  it.each([
    ['radio', 'Row'],
    ['toggles', 'Column'],
  ])('takes its name: %s', async (shown, name) => {
    expect((await render(shown)).part('root').getAttribute('aria-label')).toBe(name);
  });

  it('moves through a tree on its axis, and says how many it selects', async () => {
    const { part } = await render('tree');
    expect(part('root').getAttribute('aria-orientation')).toBe('horizontal');
    expect(part('root').getAttribute('aria-multiselectable')).toBe('true');
    part('first').focus();
    pressKey(part('first'), 'ArrowRight');
    expect(document.activeElement).toBe(part('last'));
  });

  it('compares values its way', async () => {
    expect((await render('')).part('off').getAttribute('aria-selected')).toBe('true');
  });
});
