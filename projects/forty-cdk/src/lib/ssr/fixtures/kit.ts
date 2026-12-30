import { Component, signal } from '@angular/core';

import {
  ForCombobox,
  ForComboboxAction,
  ForComboboxAnchor,
  ForComboboxChip,
  ForComboboxChipRemove,
  ForComboboxChips,
  ForComboboxClear,
  ForComboboxContent,
  ForComboboxEmpty,
  ForComboboxGroup,
  ForComboboxGroupLabel,
  ForComboboxIndicator,
  ForComboboxInput,
  ForComboboxList,
  ForComboboxOption,
  ForComboboxSeparator,
  ForComboboxStatus,
  ForComboboxToggle,
  ForComboboxTrigger,
} from 'forty-cdk/kit-combobox';
import { ForContextMenu, ForContextMenuTrigger } from 'forty-cdk/kit-context-menu';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import {
  ForMenu,
  ForMenuCheckboxItem,
  ForMenuContent,
  ForMenuGroup,
  ForMenuGroupLabel,
  ForMenuItem,
  ForMenuItemIndicator,
  ForMenuRadioGroup,
  ForMenuRadioItem,
  ForMenuSeparator,
  ForMenuSub,
  ForMenuSubTrigger,
} from 'forty-cdk/kit-menu';
import { ForMenubar, ForMenubarTrigger } from 'forty-cdk/kit-menubar';
import {
  ForPopover,
  ForPopoverAnchor,
  ForPopoverArrow,
  ForPopoverClose,
  ForPopoverContent,
  ForPopoverDescription,
  ForPopoverInitialFocus,
  ForPopoverTitle,
  ForPopoverTrigger,
} from 'forty-cdk/kit-popover';
import {
  ForHoverCard,
  ForHoverCardArrow,
  ForHoverCardContent,
  ForHoverCardTrigger,
} from 'forty-cdk/kit-hover-card';
import {
  ForTooltip,
  ForTooltipArrow,
  ForTooltipContent,
  ForTooltipTrigger,
} from 'forty-cdk/kit-tooltip';
import { ForRadio, ForRadioGroup, ForRadioIndicator } from 'forty-cdk/kit-radio-group';
import {
  ForSelect,
  ForSelectAnchor,
  ForSelectContent,
  ForSelectGroup,
  ForSelectGroupLabel,
  ForSelectIndicator,
  ForSelectOption,
  ForSelectSeparator,
  ForSelectTrigger,
  ForSelectValue,
} from 'forty-cdk/kit-select';
import {
  ForTimePicker,
  ForTimePickerAnchor,
  ForTimePickerContent,
  ForTimePickerOption,
  ForTimePickerTrigger,
  ForTimePickerValue,
} from 'forty-cdk/kit-time-picker';
import { provideNativeDateAdapter } from 'forty-cdk/date-adapter';
import { ForTabs, ForTabsContent, ForTabsList, ForTabsTrigger } from 'forty-cdk/kit-tabs';
import { ForToggleGroup, ForToggleGroupItem } from 'forty-cdk/kit-toggle-group';
import {
  ForToolbar,
  ForToolbarButton,
  ForToolbarLink,
  ForToolbarSeparator,
} from 'forty-cdk/kit-toolbar';
import {
  ForTree,
  ForTreeGroup,
  ForTreeItem,
  ForTreeItemCheckbox,
  ForTreeItemCheckboxIndicator,
  ForTreeItemLabel,
  ForTreeItemToggle,
  ForTreeNodeDrag,
  ForTreeNodeDragHandle,
} from 'forty-cdk/kit-tree';

@Component({
  imports: [ForTabs, ForTabsList, ForTabsTrigger, ForTabsContent],
  host: { 'data-fixture': 'kit-tabs' },
  template: `
    <div forTabs value="a">
      <div forTabsList ariaLabel="Kit tabs">
        <button forTabsTrigger value="a">A</button>
      </div>
      <section forTabsContent value="a">A body</section>
    </div>
  `,
})
export class KitTabsFixture {}

@Component({
  imports: [ForRadioGroup, ForRadio, ForRadioIndicator],
  host: { 'data-fixture': 'kit-radio-group' },
  template: `
    <div forRadioGroup ariaLabel="Kit plan">
      <button forRadio value="a"><span forRadioIndicator></span>A</button>
      <button forRadio value="b">B</button>
    </div>
  `,
})
export class KitRadioGroupFixture {}

@Component({
  imports: [
    ForSelect,
    ForSelectAnchor,
    ForSelectContent,
    ForSelectGroup,
    ForSelectGroupLabel,
    ForSelectIndicator,
    ForSelectOption,
    ForSelectSeparator,
    ForSelectTrigger,
    ForSelectValue,
  ],
  host: { 'data-fixture': 'kit-select-open' },
  template: `
    <div forSelect [open]="true" [value]="['a']">
      <div forSelectAnchor>
        <button forSelectTrigger><span forSelectValue></span></button>
      </div>
      <div forSelectContent>
        <div forSelectGroup>
          <span forSelectGroupLabel>Letters</span>
          <button forSelectOption value="a"><span forSelectIndicator>x</span>A</button>
        </div>
        <div forSelectSeparator></div>
        <button forSelectOption value="b">B</button>
      </div>
    </div>
  `,
})
export class KitSelectOpenFixture {}

@Component({
  imports: [
    ForCombobox,
    ForComboboxAction,
    ForComboboxContent,
    ForComboboxInput,
    ForComboboxList,
    ForComboboxOption,
    ForComboboxToggle,
  ],
  host: { 'data-fixture': 'kit-combobox-open' },
  template: `
    <div forCombobox [open]="true">
      <input forComboboxInput aria-label="Kit letter" />
      <button forComboboxToggle></button>
      <div forComboboxContent>
        <button forComboboxAction>Create new</button>
        <div forComboboxList>
          <div forComboboxOption value="a" label="A">A</div>
        </div>
      </div>
    </div>
  `,
})
export class KitComboboxOpenFixture {}

@Component({
  imports: [
    ForCombobox,
    ForComboboxChip,
    ForComboboxChipRemove,
    ForComboboxChips,
    ForComboboxClear,
    ForComboboxContent,
    ForComboboxInput,
    ForComboboxOption,
  ],
  host: { 'data-fixture': 'kit-combobox-chips-open' },
  template: `
    <div forCombobox multiple [open]="true" [(value)]="value">
      <div forComboboxChips>
        @for (chip of value(); track chip) {
          <span forComboboxChip [value]="chip">
            {{ chip }}
            <button forComboboxChipRemove>x</button>
          </span>
        }
        <input forComboboxInput aria-label="Kit tags" />
      </div>
      <button forComboboxClear>x</button>
      <div forComboboxContent>
        <div forComboboxOption value="a" label="Alpha">Alpha</div>
      </div>
    </div>
  `,
})
export class KitComboboxChipsOpenFixture {
  readonly value = signal<readonly string[]>(['a']);
}

@Component({
  imports: [
    ForCombobox,
    ForComboboxAnchor,
    ForComboboxContent,
    ForComboboxEmpty,
    ForComboboxGroup,
    ForComboboxGroupLabel,
    ForComboboxIndicator,
    ForComboboxInput,
    ForComboboxList,
    ForComboboxOption,
    ForComboboxSeparator,
    ForComboboxStatus,
    ForComboboxTrigger,
  ],
  host: { 'data-fixture': 'kit-combobox-picker-open' },
  template: `
    <div forCombobox [open]="true" [value]="['es']">
      <div forComboboxAnchor>
        <button forComboboxTrigger aria-label="Kit country">Spain</button>
      </div>
      <div forComboboxContent>
        <input forComboboxInput aria-label="Search kit countries" />
        <div forComboboxList>
          <div forComboboxGroup>
            <span forComboboxGroupLabel>Europe</span>
            <div forComboboxOption value="es" label="Spain">
              Spain<span forComboboxIndicator>x</span>
            </div>
          </div>
          <div forComboboxSeparator></div>
        </div>
        <div forComboboxEmpty>Nothing found</div>
        <div forComboboxStatus>1 result</div>
      </div>
    </div>
  `,
})
export class KitComboboxPickerOpenFixture {}

@Component({
  imports: [
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
    ForMenuSub,
    ForMenuSubTrigger,
  ],
  host: { 'data-fixture': 'kit-dropdown-menu-open' },
  template: `
    <div forDropdownMenu [open]="true">
      <button forDropdownMenuTrigger>Options</button>
      <div forMenuContent>
        <button forMenuItem>Cut</button>
        <div forMenuSub [open]="true">
          <button forMenuSubTrigger>More tools</button>
          <div forMenuSubContent>
            <button forMenuItem>Developer tools</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class KitDropdownMenuOpenFixture {}

@Component({
  imports: [
    ForDropdownMenuTrigger,
    ForMenu,
    ForMenuCheckboxItem,
    ForMenuContent,
    ForMenuGroup,
    ForMenuGroupLabel,
    ForMenuItemIndicator,
    ForMenuRadioGroup,
    ForMenuRadioItem,
    ForMenuSeparator,
  ],
  host: { 'data-fixture': 'kit-menu-checkable-open' },
  template: `
    <div forMenu #view="forMenu" [open]="true">
      <button data-opener [forDropdownMenuTrigger]="view">View</button>
      <div forMenuContent>
        <div forMenuGroup>
          <span forMenuGroupLabel>Panels</span>
          <button forMenuCheckboxItem [checked]="true">
            <span forMenuItemIndicator>x</span>Sidebar
          </button>
        </div>
        <div forMenuSeparator></div>
        <div forMenuRadioGroup value="name">
          <span forMenuGroupLabel>Sort by</span>
          <button forMenuRadioItem value="name">Name</button>
          <button forMenuRadioItem value="date">Date</button>
        </div>
      </div>
    </div>
  `,
})
export class KitMenuCheckableOpenFixture {}

@Component({
  imports: [ForContextMenu, ForContextMenuTrigger, ForMenuContent, ForMenuItem],
  host: { 'data-fixture': 'kit-context-menu-open' },
  template: `
    <div forContextMenu [open]="true" ariaLabel="Kit file">
      <div forContextMenuTrigger>Right-click here</div>
      <div forMenuContent>
        <button forMenuItem>Rename</button>
      </div>
    </div>
  `,
})
export class KitContextMenuOpenFixture {}

@Component({
  imports: [ForMenubar, ForMenubarTrigger, ForMenuContent, ForMenuItem],
  host: { 'data-fixture': 'kit-menubar-open' },
  template: `
    <div forMenubar value="edit" ariaLabel="Kit application">
      <button forMenubarTrigger value="file">File</button>
      <button forMenubarTrigger value="edit">Edit</button>
      <div forMenuContent>
        <button forMenuItem>Undo</button>
      </div>
    </div>
  `,
})
export class KitMenubarOpenFixture {}

@Component({
  imports: [
    ForPopover,
    ForPopoverAnchor,
    ForPopoverArrow,
    ForPopoverClose,
    ForPopoverContent,
    ForPopoverDescription,
    ForPopoverInitialFocus,
    ForPopoverTitle,
    ForPopoverTrigger,
  ],
  host: { 'data-fixture': 'kit-popover-open' },
  template: `
    <div forPopover [open]="true">
      <span forPopoverAnchor><button forPopoverTrigger>Filters</button></span>
      <div forPopoverContent>
        <h2 forPopoverTitle>Kit filters</h2>
        <p forPopoverDescription>Applied at once.</p>
        <button forPopoverInitialFocus>Apply</button>
        <button forPopoverClose>Close</button>
        <span forPopoverArrow></span>
      </div>
    </div>
  `,
})
export class KitPopoverOpenFixture {}

@Component({
  imports: [
    ForTimePicker,
    ForTimePickerAnchor,
    ForTimePickerContent,
    ForTimePickerOption,
    ForTimePickerTrigger,
    ForTimePickerValue,
  ],
  providers: [provideNativeDateAdapter()],
  host: { 'data-fixture': 'kit-time-picker-open' },
  template: `
    <div forTimePicker [open]="true" [step]="60" #picker="forTimePicker">
      <span forTimePickerAnchor>
        <button forTimePickerTrigger>
          Kit time <span forTimePickerValue placeholder="Pick a time"></span>
        </button>
      </span>
      <div forTimePickerContent>
        @for (slot of picker.slots(); track slot.id) {
          <div forTimePickerOption [value]="slot.value">{{ slot.label }}</div>
        }
      </div>
    </div>
  `,
})
export class KitTimePickerOpenFixture {}

@Component({
  imports: [ForTooltip, ForTooltipArrow, ForTooltipContent, ForTooltipTrigger],
  host: { 'data-fixture': 'kit-tooltip-open' },
  template: `
    <span forTooltip [open]="true">
      <button forTooltipTrigger>Kit save</button>
      <span forTooltipContent>Writes the file<span forTooltipArrow></span></span>
    </span>
  `,
})
export class KitTooltipOpenFixture {}

@Component({
  imports: [ForHoverCard, ForHoverCardArrow, ForHoverCardContent, ForHoverCardTrigger],
  host: { 'data-fixture': 'kit-hover-card-open' },
  template: `
    <span forHoverCard [open]="true">
      <a forHoverCardTrigger href="/ada">Kit Ada</a>
      <span forHoverCardContent>Mathematician<span forHoverCardArrow></span></span>
    </span>
  `,
})
export class KitHoverCardOpenFixture {}

@Component({
  imports: [
    ForToolbar,
    ForToolbarButton,
    ForToolbarLink,
    ForToolbarSeparator,
    ForToggleGroup,
    ForToggleGroupItem,
  ],
  host: { 'data-fixture': 'kit-toolbar' },
  template: `
    <div forToolbar ariaLabel="Kit formatting">
      <button forToolbarButton>Undo</button>
      <span forToolbarSeparator></span>
      <div forToggleGroup ariaLabel="Kit style" [value]="['bold']">
        <button forToggleGroupItem value="bold">Bold</button>
      </div>
      <a forToolbarLink href="/help">Help</a>
    </div>
  `,
})
export class KitToolbarFixture {}

@Component({
  imports: [ForToggleGroup, ForToggleGroupItem],
  host: { 'data-fixture': 'kit-toggle-group' },
  template: `
    <div forToggleGroup ariaLabel="Kit alignment" [value]="['center']">
      <button forToggleGroupItem value="left">Left</button>
      <button forToggleGroupItem value="center">Center</button>
    </div>
  `,
})
export class KitToggleGroupFixture {}

@Component({
  imports: [
    ForTree,
    ForTreeGroup,
    ForTreeItem,
    ForTreeItemCheckbox,
    ForTreeItemCheckboxIndicator,
    ForTreeItemLabel,
    ForTreeItemToggle,
    ForTreeNodeDrag,
    ForTreeNodeDragHandle,
  ],
  host: { 'data-fixture': 'kit-tree' },
  template: `
    <ul forTree forTreeNodeDrag ariaLabel="Kit folders" [expanded]="['src']">
      <li forTreeItem value="src">
        <div forTreeItemLabel>
          <span forTreeItemToggle></span>
          <span forTreeNodeDragHandle aria-hidden="true"></span>
          <span forTreeItemCheckbox><span forTreeItemCheckboxIndicator>x</span></span>
          src
        </div>
        <ul forTreeGroup>
          <li forTreeItem value="app"><div forTreeItemLabel>app</div></li>
        </ul>
      </li>
    </ul>
  `,
})
export class KitTreeFixture {}
