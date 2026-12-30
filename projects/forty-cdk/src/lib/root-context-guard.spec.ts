import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';

import {
  FOR_ACCORDION_CONTEXT,
  type ForAccordionContext,
  ForAccordionItem,
} from 'forty-cdk/accordion';
import { FOR_AVATAR_CONTEXT, ForAvatarFallback } from 'forty-cdk/avatar';
import { FOR_CALENDAR_CONTEXT, ForCalendarHeading } from 'forty-cdk/calendar';
import { FOR_CAROUSEL_CONTEXT, ForCarouselPrevious } from 'forty-cdk/carousel';
import { FOR_CONTEXT_MENU_CONTEXT, ForContextMenuTrigger } from 'forty-cdk/context-menu';
import { FOR_DATE_PICKER_CONTEXT, ForDatePickerTrigger } from 'forty-cdk/date-picker';
import { FOR_DIALOG_CONTEXT, ForDialogTitle } from 'forty-cdk/dialog';
import { FOR_DISCLOSURE_CONTEXT, ForDisclosureTrigger } from 'forty-cdk/disclosure';
import { FOR_DRAGGABLE_CONTEXT, ForDragHandle } from 'forty-cdk/drag-drop';
import { FOR_DRAWER_CONTEXT, ForDrawerTitle } from 'forty-cdk/drawer';
import {
  FOR_COMBOBOX_CONTEXT,
  ForComboboxClear,
  type ForComboboxContext,
  ForComboboxTrigger,
} from 'forty-cdk/combobox';
import {
  FOR_HOVER_CARD_CONTEXT,
  ForHoverCardArrow,
  type ForHoverCardContext,
  ForHoverCardTrigger,
} from 'forty-cdk/hover-card';
import { FOR_LISTBOX_CONTEXT, ForListboxOption } from 'forty-cdk/listbox';
import { FOR_NAVIGATION_MENU_CONTEXT, ForNavigationMenuList } from 'forty-cdk/navigation-menu';
import {
  FOR_POPOVER_CONTEXT,
  ForPopoverClose,
  type ForPopoverContext,
  ForPopoverTrigger,
} from 'forty-cdk/popover';
import { FOR_RADIO_GROUP_CONTEXT, ForRadio } from 'forty-cdk/radio-group';
import { FOR_SCROLL_AREA_CONTEXT, ForScrollAreaCorner } from 'forty-cdk/scroll-area';
import {
  FOR_SELECT_CONTEXT,
  type ForSelectContext,
  ForSelectTrigger,
  ForSelectValue,
} from 'forty-cdk/select';
import {
  FOR_COMBOBOX_CONTEXT as KIT_COMBOBOX_CONTEXT,
  ForComboboxInput as KitComboboxInput,
  ForComboboxTrigger as KitComboboxTrigger,
} from 'forty-cdk/kit-combobox';
import {
  FOR_CONTEXT_MENU_CONTEXT as KIT_CONTEXT_MENU_CONTEXT,
  ForContextMenuTrigger as KitContextMenuTrigger,
} from 'forty-cdk/kit-context-menu';
import { ForDropdownMenuTrigger as KitDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import {
  FOR_MENU_CONTEXT as KIT_MENU_CONTEXT,
  ForMenuSub as KitMenuSub,
  ForMenuSubTrigger as KitMenuSubTrigger,
} from 'forty-cdk/kit-menu';
import {
  FOR_MENUBAR_CONTEXT as KIT_MENUBAR_CONTEXT,
  ForMenubarTrigger as KitMenubarTrigger,
} from 'forty-cdk/kit-menubar';
import {
  FOR_RADIO_GROUP_CONTEXT as KIT_RADIO_GROUP_CONTEXT,
  ForRadio as KitRadio,
} from 'forty-cdk/kit-radio-group';
import {
  FOR_SELECT_CONTEXT as KIT_SELECT_CONTEXT,
  ForSelectTrigger as KitSelectTrigger,
  ForSelectValue as KitSelectValue,
} from 'forty-cdk/kit-select';
import {
  FOR_TIME_PICKER_CONTEXT as KIT_TIME_PICKER_CONTEXT,
  ForTimePickerTrigger as KitTimePickerTrigger,
  ForTimePickerValue as KitTimePickerValue,
} from 'forty-cdk/kit-time-picker';
import {
  FOR_POPOVER_CONTEXT as KIT_POPOVER_CONTEXT,
  ForPopoverClose as KitPopoverClose,
} from 'forty-cdk/kit-popover';
import {
  FOR_TOOLTIP_CONTEXT as KIT_TOOLTIP_CONTEXT,
  ForTooltipArrow as KitTooltipArrow,
} from 'forty-cdk/kit-tooltip';
import {
  FOR_HOVER_CARD_CONTEXT as KIT_HOVER_CARD_CONTEXT,
  ForHoverCardArrow as KitHoverCardArrow,
} from 'forty-cdk/kit-hover-card';
import {
  FOR_TABS_CONTEXT as KIT_TABS_CONTEXT,
  ForTabsList as KitTabsList,
} from 'forty-cdk/kit-tabs';
import {
  FOR_TOGGLE_GROUP_CONTEXT as KIT_TOGGLE_GROUP_CONTEXT,
  ForToggleGroupItem as KitToggleGroupItem,
} from 'forty-cdk/kit-toggle-group';
import {
  FOR_TOOLBAR_CONTEXT as KIT_TOOLBAR_CONTEXT,
  ForToolbarButton as KitToolbarButton,
} from 'forty-cdk/kit-toolbar';
import {
  FOR_TREE_CONTEXT as KIT_TREE_CONTEXT,
  FOR_TREE_ITEM_CONTEXT as KIT_TREE_ITEM_CONTEXT,
  FOR_TREE_NODE_DRAG_CONTEXT as KIT_TREE_NODE_DRAG_CONTEXT,
  ForTreeItem as KitTreeItem,
  ForTreeItemToggle as KitTreeItemToggle,
  ForTreeNodeDragHandle as KitTreeNodeDragHandle,
} from 'forty-cdk/kit-tree';
import type { WritingDirection } from 'forty-cdk/shared';
import { FOR_STEPPER_CONTEXT, ForStepperProgress } from 'forty-cdk/stepper';
import { FOR_TABLE_CONTEXT, ForTableSelectAll } from 'forty-cdk/table';
import { FOR_TABS_CONTEXT, ForTabsList } from 'forty-cdk/tabs';
import {
  FOR_TIME_PICKER_CONTEXT,
  type ForTimePickerContext,
  ForTimePickerTrigger,
  ForTimePickerValue,
} from 'forty-cdk/time-picker';
import { FOR_TOAST_CONTEXT, ForToastTitle } from 'forty-cdk/toast';
import { FOR_TOOLTIP_CONTEXT, type ForTooltipContext, ForTooltipTrigger } from 'forty-cdk/tooltip';
import { FOR_TREE_CONTEXT, ForTreeItemLabel } from 'forty-cdk/tree';
import { FOR_VIRTUAL_VIEWPORT_CONTEXT, ForVirtualFor } from 'forty-cdk/virtualization';

import { renderHost } from '../test-utils/render';
import { LIBRARY_CODE, LIBRARY_SOURCES } from '../test-utils/source-scan';

/**
 * Meta-guard + behaviour sweep for `assertRootContext`
 * ([#1669](https://github.com/tutkli/forty-cdk/issues/1669)): every split root
 * rejects a `FOR_<PRIMITIVE>_CONTEXT` provider that is not the root, with its
 * own prefixed error naming the provider shape the consumer must write.
 *
 * **The derived property is "this entry point splits its context"** — a source
 * module declaring `interface <X>Context extends For<X>Context`, which is what
 * puts an unchecked cast inside its `inject<Primitive>Context`. It is exact in
 * both directions, Avatar and Table having joined
 * with [#1722](https://github.com/tutkli/forty-cdk/issues/1722)'s inverted
 * default — Table's own second token is a *registration* protocol living in
 * `forty-cdk/core`, aliased to a separate provider, and is a different surface
 * from the roving-grid model its `FOR_TABLE_CONTEXT` now hides — and Listbox
 * with the pointer-highlight channel of
 * [#1781](https://github.com/tutkli/forty-cdk/issues/1781), joined by TimePicker
 * when [#1784](https://github.com/tutkli/forty-cdk/issues/1784) gave the same
 * channel to `[forTimePickerOption]`: the inverted default applied to one new
 * member rather than a full pass over the surface behind it. Dialog, Drawer and
 * Popover joined the same way with the initial-focus marker of
 * [#2056](https://github.com/tutkli/forty-cdk/issues/2056), and ContextMenu
 * with the trigger's content read-back of
 * [#2064](https://github.com/tutkli/forty-cdk/issues/2064). So a new
 * split root cannot land without either calling the guard or turning
 * this file red — which the count-per-module case extends to a *second* resolver
 * added to a module that already calls it once.
 *
 * `useValue` is typed `any` by Angular's own `ValueProvider`, so the empty
 * object the sweep provides needs no cast to reach the piece — the compile-time
 * channel is absent, which is the whole reason the check is a runtime one. The
 * accordion case below states the sharper half: a value the public interface
 * accepts *in full*, written as a typed const so the compiler has every chance
 * to object, and it still resolves.
 *
 * The three JSDoc cases gate the *other* half of that precondition — the one a
 * consumer reads before writing the provider. A token's JSDoc lands verbatim in
 * the emitted `.d.ts`, so it is exactly what IntelliSense shows at the
 * `inject(FOR_<X>_CONTEXT)` call site: it must name the `useExisting` shape, and
 * it must not `{@link}` a symbol the entry point does not export — a hidden
 * context resolver ([#626](https://github.com/tutkli/forty-cdk/issues/626)) or an
 * internal `<X>Context` interface, both absent from the emitted types, so the
 * link is dead precisely where it is read. `For`-prefixed context interfaces are
 * the public ones, which is what makes the check a one-line pattern.
 */
/** Where `assertRootContext` is declared — the one non-caller the scan finds. */
const HELPER_SOURCE = 'core/src/root-context/root-context.ts';

interface GuardedRoot {
  /** Entry-point name, as it appears in the error prefix. */
  readonly entryPoint: string;
  /** The context module whose resolver carries the cast. */
  readonly source: string;
  /** The module that declares the token, when it is not {@link source}. */
  readonly tokenSource?: string;
  /** How many resolvers in that module guard themselves. Compared against source. */
  readonly calls: number;
  /** Name of the token the fixture provides with an impostor. */
  readonly token: string;
  /** Root selector the error must name. */
  readonly root: string;
  /** The piece the fixture mounts, as the error names it. */
  readonly piece: string;
  /** Host mounting that piece under an impostor provider. */
  readonly host: Type<unknown>;
}

@Component({
  host: { 'data-fixture': 'impostor-accordion-host' },
  imports: [ForAccordionItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_ACCORDION_CONTEXT, useValue: {} }],
  template: `<div forAccordionItem value="a"></div>`,
})
class ImpostorAccordionHost {}

@Component({
  imports: [ForAvatarFallback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_AVATAR_CONTEXT, useValue: {} }],
  template: `<span forAvatarFallback></span>`,
})
class ImpostorAvatarHost {}

@Component({
  imports: [ForDisclosureTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_DISCLOSURE_CONTEXT, useValue: {} }],
  template: `<button type="button" forDisclosureTrigger></button>`,
})
class ImpostorDisclosureHost {}

@Component({
  imports: [ForDragHandle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_DRAGGABLE_CONTEXT, useValue: {} }],
  template: `<span forDragHandle></span>`,
})
class ImpostorDraggableHost {}

@Component({
  imports: [ForCalendarHeading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_CALENDAR_CONTEXT, useValue: {} }],
  template: `<h2 forCalendarHeading></h2>`,
})
class ImpostorCalendarHost {}

@Component({
  imports: [ForCarouselPrevious],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_CAROUSEL_CONTEXT, useValue: {} }],
  template: `<button type="button" forCarouselPrevious></button>`,
})
class ImpostorCarouselHost {}

@Component({
  imports: [ForComboboxClear],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_COMBOBOX_CONTEXT, useValue: {} }],
  template: `<button type="button" forComboboxClear></button>`,
})
class ImpostorComboboxHost {}

@Component({
  imports: [ForContextMenuTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_CONTEXT_MENU_CONTEXT, useValue: {} }],
  template: `<div forContextMenuTrigger>Row</div>`,
})
class ImpostorContextMenuHost {}

@Component({
  imports: [ForDatePickerTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_DATE_PICKER_CONTEXT, useValue: {} }],
  template: `<button forDatePickerTrigger>Pick a date</button>`,
})
class ImpostorDatePickerHost {}

@Component({
  imports: [ForDialogTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_DIALOG_CONTEXT, useValue: {} }],
  template: `<h2 forDialogTitle>Confirm</h2>`,
})
class ImpostorDialogHost {}

@Component({
  imports: [ForDrawerTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_DRAWER_CONTEXT, useValue: {} }],
  template: `<h2 forDrawerTitle>Filters</h2>`,
})
class ImpostorDrawerHost {}

@Component({
  imports: [ForListboxOption],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_LISTBOX_CONTEXT, useValue: {} }],
  template: `<button type="button" forListboxOption value="a"></button>`,
})
class ImpostorListboxHost {}

@Component({
  imports: [ForNavigationMenuList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_NAVIGATION_MENU_CONTEXT, useValue: {} }],
  template: `<ul forNavigationMenuList></ul>`,
})
class ImpostorNavigationMenuHost {}

@Component({
  imports: [ForHoverCardArrow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_HOVER_CARD_CONTEXT, useValue: {} }],
  template: `<span forHoverCardArrow></span>`,
})
class ImpostorHoverCardHost {}

@Component({
  imports: [ForPopoverClose],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_POPOVER_CONTEXT, useValue: {} }],
  template: `<button type="button" forPopoverClose>Close</button>`,
})
class ImpostorPopoverHost {}

@Component({
  imports: [ForRadio],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_RADIO_GROUP_CONTEXT, useValue: {} }],
  template: `<button type="button" forRadio value="a"></button>`,
})
class ImpostorRadioGroupHost {}

@Component({
  imports: [ForScrollAreaCorner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_SCROLL_AREA_CONTEXT, useValue: {} }],
  template: `<div forScrollAreaCorner></div>`,
})
class ImpostorScrollAreaHost {}

@Component({
  imports: [ForSelectValue],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_SELECT_CONTEXT, useValue: {} }],
  template: `<span forSelectValue></span>`,
})
class ImpostorSelectHost {}

@Component({
  imports: [ForTableSelectAll],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_TABLE_CONTEXT, useValue: {} }],
  template: `<button type="button" forTableSelectAll></button>`,
})
class ImpostorTableHost {}

@Component({
  imports: [ForStepperProgress],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_STEPPER_CONTEXT, useValue: {} }],
  template: `<div forStepperProgress></div>`,
})
class ImpostorStepperHost {}

@Component({
  imports: [ForTabsList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_TABS_CONTEXT, useValue: {} }],
  template: `<div forTabsList></div>`,
})
class ImpostorTabsHost {}

@Component({
  imports: [ForTimePickerValue],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_TIME_PICKER_CONTEXT, useValue: {} }],
  template: `<span forTimePickerValue></span>`,
})
class ImpostorTimePickerHost {}

@Component({
  imports: [ForToastTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_TOAST_CONTEXT, useValue: {} }],
  template: `<div forToastTitle>Saved</div>`,
})
class ImpostorToastHost {}

@Component({
  imports: [ForTooltipTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_TOOLTIP_CONTEXT, useValue: {} }],
  template: `<button type="button" forTooltipTrigger>Info</button>`,
})
class ImpostorTooltipHost {}

@Component({
  imports: [ForTreeItemLabel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_TREE_CONTEXT, useValue: {} }],
  template: `<span forTreeItemLabel>Docs</span>`,
})
class ImpostorTreeHost {}

@Component({
  imports: [ForVirtualFor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_VIRTUAL_VIEWPORT_CONTEXT, useValue: {} }],
  template: `<div *forVirtualFor="let row of rows">{{ row }}</div>`,
})
class ImpostorVirtualViewportHost {
  readonly rows = ['a'];
}

@Component({
  host: { 'data-fixture': 'impostor-kit-menu-host' },
  imports: [KitMenuSubTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_MENU_CONTEXT, useValue: {} }],
  template: `<button forMenuSubTrigger></button>`,
})
class ImpostorKitMenuHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-menu-sub-host' },
  imports: [KitMenuSub],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_MENU_CONTEXT, useValue: {} }],
  template: `<div forMenuSub></div>`,
})
class ImpostorKitMenuSubHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-dropdown-menu-host' },
  imports: [KitDropdownMenuTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_MENU_CONTEXT, useValue: {} }],
  template: `<button forDropdownMenuTrigger></button>`,
})
class ImpostorKitDropdownMenuHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-context-menu-host' },
  imports: [KitContextMenuTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_CONTEXT_MENU_CONTEXT, useValue: {} }],
  template: `<div forContextMenuTrigger></div>`,
})
class ImpostorKitContextMenuHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-menubar-host' },
  imports: [KitMenubarTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_MENUBAR_CONTEXT, useValue: {} }],
  template: `<button forMenubarTrigger value="file"></button>`,
})
class ImpostorKitMenubarHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-select-host' },
  imports: [KitSelectValue],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_SELECT_CONTEXT, useValue: {} }],
  template: `<span forSelectValue></span>`,
})
class ImpostorKitSelectHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-select-trigger-host' },
  imports: [KitSelectTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_SELECT_CONTEXT, useValue: {} }],
  template: `<button forSelectTrigger></button>`,
})
class ImpostorKitSelectTriggerHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-time-picker-host' },
  imports: [KitTimePickerValue],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_TIME_PICKER_CONTEXT, useValue: {} }],
  template: `<span forTimePickerValue></span>`,
})
class ImpostorKitTimePickerHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-time-picker-trigger-host' },
  imports: [KitTimePickerTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_TIME_PICKER_CONTEXT, useValue: {} }],
  template: `<button forTimePickerTrigger></button>`,
})
class ImpostorKitTimePickerTriggerHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-combobox-host' },
  imports: [KitComboboxInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_COMBOBOX_CONTEXT, useValue: {} }],
  template: `<input forComboboxInput />`,
})
class ImpostorKitComboboxHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-combobox-trigger-host' },
  imports: [KitComboboxTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_COMBOBOX_CONTEXT, useValue: {} }],
  template: `<button forComboboxTrigger></button>`,
})
class ImpostorKitComboboxTriggerHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-tabs-host' },
  imports: [KitTabsList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_TABS_CONTEXT, useValue: {} }],
  template: `<div forTabsList></div>`,
})
class ImpostorKitTabsHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-toggle-group-host' },
  imports: [KitToggleGroupItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_TOGGLE_GROUP_CONTEXT, useValue: {} }],
  template: `<button forToggleGroupItem value="a"></button>`,
})
class ImpostorKitToggleGroupHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-popover-host' },
  imports: [KitPopoverClose],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_POPOVER_CONTEXT, useValue: {} }],
  template: `<button forPopoverClose></button>`,
})
class ImpostorKitPopoverHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-tooltip-host' },
  imports: [KitTooltipArrow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_TOOLTIP_CONTEXT, useValue: {} }],
  template: `<span forTooltipArrow></span>`,
})
class ImpostorKitTooltipHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-hover-card-host' },
  imports: [KitHoverCardArrow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_HOVER_CARD_CONTEXT, useValue: {} }],
  template: `<span forHoverCardArrow></span>`,
})
class ImpostorKitHoverCardHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-toolbar-host' },
  imports: [KitToolbarButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_TOOLBAR_CONTEXT, useValue: {} }],
  template: `<button forToolbarButton></button>`,
})
class ImpostorKitToolbarHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-radio-group-host' },
  imports: [KitRadio],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_RADIO_GROUP_CONTEXT, useValue: {} }],
  template: `<button forRadio value="a"></button>`,
})
class ImpostorKitRadioGroupHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-tree-host' },
  imports: [KitTreeItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_TREE_CONTEXT, useValue: {} }],
  template: `<div forTreeItem value="a"></div>`,
})
class ImpostorKitTreeHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-tree-item-host' },
  imports: [KitTreeItemToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_TREE_ITEM_CONTEXT, useValue: {} }],
  template: `<button forTreeItemToggle></button>`,
})
class ImpostorKitTreeItemHost {}

@Component({
  host: { 'data-fixture': 'impostor-kit-tree-node-drag-host' },
  imports: [KitTreeNodeDragHandle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: KIT_TREE_NODE_DRAG_CONTEXT, useValue: { drag: {} } }],
  template: `<span forTreeNodeDragHandle></span>`,
})
class ImpostorKitTreeNodeDragHost {}

const GUARDED: readonly GuardedRoot[] = [
  {
    entryPoint: 'accordion',
    source: 'accordion/src/accordion-context.ts',
    calls: 1,
    token: 'FOR_ACCORDION_CONTEXT',
    root: '[forAccordion]',
    piece: 'ForAccordionItem',
    host: ImpostorAccordionHost,
  },
  {
    entryPoint: 'avatar',
    source: 'avatar/src/avatar-context.ts',
    calls: 2,
    token: 'FOR_AVATAR_CONTEXT',
    root: '[forAvatar]',
    piece: 'ForAvatarFallback',
    host: ImpostorAvatarHost,
  },
  {
    entryPoint: 'calendar',
    source: 'calendar/src/calendar-context.ts',
    calls: 1,
    token: 'FOR_CALENDAR_CONTEXT',
    root: '[forCalendar]',
    piece: 'ForCalendarHeading',
    host: ImpostorCalendarHost,
  },
  {
    entryPoint: 'carousel',
    source: 'carousel/src/carousel-context.ts',
    calls: 1,
    token: 'FOR_CAROUSEL_CONTEXT',
    root: '[forCarousel]',
    piece: 'ForCarouselPrevious',
    host: ImpostorCarouselHost,
  },
  {
    entryPoint: 'combobox',
    source: 'combobox/src/combobox-context.ts',
    calls: 2,
    token: 'FOR_COMBOBOX_CONTEXT',
    root: '[forCombobox]',
    piece: 'ForComboboxClear',
    host: ImpostorComboboxHost,
  },
  {
    entryPoint: 'context-menu',
    source: 'context-menu/src/context-menu-context.ts',
    calls: 1,
    token: 'FOR_CONTEXT_MENU_CONTEXT',
    root: '[forContextMenu]',
    piece: 'ForContextMenuTrigger',
    host: ImpostorContextMenuHost,
  },
  {
    entryPoint: 'date-picker',
    source: 'date-picker/src/date-picker-context.ts',
    calls: 2,
    token: 'FOR_DATE_PICKER_CONTEXT',
    root: '[forDatePicker]',
    piece: 'ForDatePickerTrigger',
    host: ImpostorDatePickerHost,
  },
  {
    entryPoint: 'dialog',
    source: 'dialog/src/dialog-context.ts',
    calls: 1,
    token: 'FOR_DIALOG_CONTEXT',
    root: '[forDialog]',
    piece: 'ForDialogTitle',
    host: ImpostorDialogHost,
  },
  {
    entryPoint: 'disclosure',
    source: 'disclosure/src/disclosure-context.ts',
    calls: 1,
    token: 'FOR_DISCLOSURE_CONTEXT',
    root: '[forDisclosure]',
    piece: 'ForDisclosureTrigger',
    host: ImpostorDisclosureHost,
  },
  {
    entryPoint: 'drag-drop',
    source: 'drag-drop/src/drag-drop-context.ts',
    calls: 1,
    token: 'FOR_DRAGGABLE_CONTEXT',
    root: '[forDraggable] or [forFreeDrag]',
    piece: 'ForDragHandle',
    host: ImpostorDraggableHost,
  },
  {
    entryPoint: 'drawer',
    source: 'drawer/src/drawer-context.ts',
    calls: 1,
    token: 'FOR_DRAWER_CONTEXT',
    root: '[forDrawer]',
    piece: 'ForDrawerTitle',
    host: ImpostorDrawerHost,
  },
  {
    entryPoint: 'hover-card',
    source: 'hover-card/src/hover-card-context.ts',
    calls: 2,
    token: 'FOR_HOVER_CARD_CONTEXT',
    root: '[forHoverCard]',
    piece: 'ForHoverCardArrow',
    host: ImpostorHoverCardHost,
  },
  {
    entryPoint: 'listbox',
    source: 'listbox/src/listbox-context.ts',
    calls: 1,
    token: 'FOR_LISTBOX_CONTEXT',
    root: '[forListbox]',
    piece: 'ForListboxOption',
    host: ImpostorListboxHost,
  },
  {
    entryPoint: 'navigation-menu',
    source: 'navigation-menu/src/navigation-menu-context.ts',
    calls: 1,
    token: 'FOR_NAVIGATION_MENU_CONTEXT',
    root: '[forNavigationMenu]',
    piece: 'ForNavigationMenuList',
    host: ImpostorNavigationMenuHost,
  },
  {
    entryPoint: 'popover',
    source: 'popover/src/popover-context.ts',
    calls: 2,
    token: 'FOR_POPOVER_CONTEXT',
    root: '[forPopover]',
    piece: 'ForPopoverClose',
    host: ImpostorPopoverHost,
  },
  {
    entryPoint: 'radio-group',
    source: 'radio-group/src/radio-group-context.ts',
    calls: 1,
    token: 'FOR_RADIO_GROUP_CONTEXT',
    root: '[forRadioGroup]',
    piece: 'ForRadio',
    host: ImpostorRadioGroupHost,
  },
  {
    entryPoint: 'scroll-area',
    source: 'scroll-area/src/scroll-area-context.ts',
    calls: 1,
    token: 'FOR_SCROLL_AREA_CONTEXT',
    root: '[forScrollArea]',
    piece: 'ForScrollAreaCorner',
    host: ImpostorScrollAreaHost,
  },
  {
    entryPoint: 'select',
    source: 'select/src/select-context.ts',
    calls: 2,
    token: 'FOR_SELECT_CONTEXT',
    root: '[forSelect]',
    piece: 'ForSelectValue',
    host: ImpostorSelectHost,
  },
  {
    entryPoint: 'stepper',
    source: 'stepper/src/stepper-context.ts',
    calls: 1,
    token: 'FOR_STEPPER_CONTEXT',
    root: '[forStepper]',
    piece: 'ForStepperProgress',
    host: ImpostorStepperHost,
  },
  {
    entryPoint: 'table',
    source: 'table/src/table-context.ts',
    calls: 1,
    token: 'FOR_TABLE_CONTEXT',
    root: '[forTable]',
    piece: 'ForTableSelectAll',
    host: ImpostorTableHost,
  },
  {
    entryPoint: 'tabs',
    source: 'tabs/src/tabs-context.ts',
    calls: 1,
    token: 'FOR_TABS_CONTEXT',
    root: '[forTabs]',
    piece: 'ForTabsList',
    host: ImpostorTabsHost,
  },
  {
    entryPoint: 'time-picker',
    source: 'time-picker/src/time-picker-context.ts',
    calls: 2,
    token: 'FOR_TIME_PICKER_CONTEXT',
    root: '[forTimePicker]',
    piece: 'ForTimePickerValue',
    host: ImpostorTimePickerHost,
  },
  {
    entryPoint: 'toast',
    source: 'toast/src/toast-context.ts',
    calls: 1,
    token: 'FOR_TOAST_CONTEXT',
    root: '[forToast]',
    piece: 'ForToastTitle',
    host: ImpostorToastHost,
  },
  {
    entryPoint: 'tooltip',
    source: 'tooltip/src/tooltip-context.ts',
    calls: 2,
    token: 'FOR_TOOLTIP_CONTEXT',
    root: '[forTooltip]',
    piece: 'ForTooltipTrigger',
    host: ImpostorTooltipHost,
  },
  {
    entryPoint: 'tree',
    source: 'tree/src/tree-context.ts',
    calls: 1,
    token: 'FOR_TREE_CONTEXT',
    root: '[forTree]',
    piece: 'ForTreeItemLabel',
    host: ImpostorTreeHost,
  },
  {
    entryPoint: 'virtualization',
    source: 'virtualization/src/virtual-viewport-context.ts',
    calls: 1,
    token: 'FOR_VIRTUAL_VIEWPORT_CONTEXT',
    root: '[forVirtualViewport]',
    piece: 'ForVirtualFor',
    host: ImpostorVirtualViewportHost,
  },
];

/** The roots of the kit, which the wrapping guides do not cover. */
const KIT_GUARDED: readonly GuardedRoot[] = [
  {
    entryPoint: 'kit-combobox',
    source: 'kit-combobox/src/combobox-context.ts',
    calls: 2,
    token: 'FOR_COMBOBOX_CONTEXT',
    root: '[forCombobox]',
    piece: 'ForComboboxInput',
    host: ImpostorKitComboboxHost,
  },
  {
    entryPoint: 'kit-context-menu',
    source: 'kit-context-menu/src/context-menu-trigger.ts',
    tokenSource: 'kit-context-menu/src/context-menu-context.ts',
    calls: 1,
    token: 'FOR_CONTEXT_MENU_CONTEXT',
    root: '[forContextMenu]',
    piece: 'ForContextMenuTrigger',
    host: ImpostorKitContextMenuHost,
  },
  {
    entryPoint: 'kit-dropdown-menu',
    source: 'kit-dropdown-menu/src/dropdown-menu-trigger.ts',
    tokenSource: 'kit-menu/src/menu-context.ts',
    calls: 1,
    token: 'FOR_MENU_CONTEXT',
    root: '[forDropdownMenu]',
    piece: 'ForDropdownMenuTrigger',
    host: ImpostorKitDropdownMenuHost,
  },
  {
    entryPoint: 'kit-menu',
    source: 'kit-menu/src/menu-context.ts',
    calls: 1,
    token: 'FOR_MENU_CONTEXT',
    root: '[forMenu], [forDropdownMenu], [forContextMenu], [forMenubar], or [forMenuSub]',
    piece: 'ForMenuSubTrigger',
    host: ImpostorKitMenuHost,
  },
  {
    entryPoint: 'kit-menu',
    source: 'kit-menu/src/menu-sub.ts',
    tokenSource: 'kit-menu/src/menu-context.ts',
    calls: 1,
    token: 'FOR_MENU_CONTEXT',
    root: '[forDropdownMenu], [forContextMenu], or another [forMenuSub]',
    piece: 'ForMenuSub',
    host: ImpostorKitMenuSubHost,
  },
  {
    entryPoint: 'kit-menubar',
    source: 'kit-menubar/src/menubar-context.ts',
    calls: 1,
    token: 'FOR_MENUBAR_CONTEXT',
    root: '[forMenubar]',
    piece: 'ForMenubarTrigger',
    host: ImpostorKitMenubarHost,
  },
  {
    entryPoint: 'kit-radio-group',
    source: 'kit-radio-group/src/radio-group-context.ts',
    calls: 1,
    token: 'FOR_RADIO_GROUP_CONTEXT',
    root: '[forRadioGroup]',
    piece: 'ForRadio',
    host: ImpostorKitRadioGroupHost,
  },
  {
    entryPoint: 'kit-select',
    source: 'kit-select/src/select-context.ts',
    calls: 2,
    token: 'FOR_SELECT_CONTEXT',
    root: '[forSelect]',
    piece: 'ForSelectValue',
    host: ImpostorKitSelectHost,
  },
  {
    entryPoint: 'kit-time-picker',
    source: 'kit-time-picker/src/time-picker-context.ts',
    calls: 2,
    token: 'FOR_TIME_PICKER_CONTEXT',
    root: '[forTimePicker]',
    piece: 'ForTimePickerValue',
    host: ImpostorKitTimePickerHost,
  },
  {
    entryPoint: 'kit-popover',
    source: 'kit-popover/src/popover-context.ts',
    calls: 2,
    token: 'FOR_POPOVER_CONTEXT',
    root: '[forPopover]',
    piece: 'ForPopoverClose',
    host: ImpostorKitPopoverHost,
  },
  {
    entryPoint: 'kit-tooltip',
    source: 'kit-tooltip/src/tooltip-context.ts',
    calls: 2,
    token: 'FOR_TOOLTIP_CONTEXT',
    root: '[forTooltip]',
    piece: 'ForTooltipArrow',
    host: ImpostorKitTooltipHost,
  },
  {
    entryPoint: 'kit-hover-card',
    source: 'kit-hover-card/src/hover-card-context.ts',
    calls: 2,
    token: 'FOR_HOVER_CARD_CONTEXT',
    root: '[forHoverCard]',
    piece: 'ForHoverCardArrow',
    host: ImpostorKitHoverCardHost,
  },
  {
    entryPoint: 'kit-toggle-group',
    source: 'kit-toggle-group/src/toggle-group-context.ts',
    calls: 1,
    token: 'FOR_TOGGLE_GROUP_CONTEXT',
    root: '[forToggleGroup]',
    piece: 'ForToggleGroupItem',
    host: ImpostorKitToggleGroupHost,
  },
  {
    entryPoint: 'kit-toolbar',
    source: 'kit-toolbar/src/toolbar-context.ts',
    calls: 1,
    token: 'FOR_TOOLBAR_CONTEXT',
    root: '[forToolbar]',
    piece: 'ForToolbarButton',
    host: ImpostorKitToolbarHost,
  },
  {
    entryPoint: 'kit-tabs',
    source: 'kit-tabs/src/tabs-context.ts',
    calls: 1,
    token: 'FOR_TABS_CONTEXT',
    root: '[forTabs]',
    piece: 'ForTabsList',
    host: ImpostorKitTabsHost,
  },
  {
    entryPoint: 'kit-tree',
    source: 'kit-tree/src/tree-context.ts',
    calls: 3,
    token: 'FOR_TREE_CONTEXT',
    root: '[forTree]',
    piece: 'ForTreeItem',
    host: ImpostorKitTreeHost,
  },
];

const ALL_GUARDED = [...GUARDED, ...KIT_GUARDED];

/**
 * A value satisfying `ForAccordionContext` in full, declared with the type so
 * the compiler checks it: the read surface is all the token's declared type
 * promises, and none of it is the registration protocol a piece reaches for.
 */
const READ_SURFACE_ONLY: ForAccordionContext = {
  multiple: signal(false),
  collapsible: signal(false),
  disabled: signal(false),
  orientation: signal<'horizontal' | 'vertical'>('vertical'),
  dir: signal<WritingDirection>('ltr'),
  isExpanded: () => false,
  toggle: () => undefined,
  canCollapse: () => false,
  focusByOffset: () => undefined,
};

@Component({
  host: { 'data-fixture': 'read-surface-accordion-host' },
  imports: [ForAccordionItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FOR_ACCORDION_CONTEXT, useValue: READ_SURFACE_ONLY }],
  template: `<div forAccordionItem value="a"></div>`,
})
class ReadSurfaceAccordionHost {}

@Component({
  imports: [ForSelectTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button type="button" [forSelectTrigger]="impostor()"></button>`,
})
class ExplicitSelectTriggerHost {
  readonly impostor = signal({} as ForSelectContext);
}

@Component({
  imports: [ForPopoverTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button type="button" [forPopoverTrigger]="impostor()"></button>`,
})
class ExplicitPopoverTriggerHost {
  readonly impostor = signal({} as ForPopoverContext);
}

@Component({
  imports: [ForTooltipTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button type="button" [forTooltipTrigger]="impostor()"></button>`,
})
class ExplicitTooltipTriggerHost {
  readonly impostor = signal({} as ForTooltipContext);
}

@Component({
  imports: [ForHoverCardTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button type="button" [forHoverCardTrigger]="impostor()"></button>`,
})
class ExplicitHoverCardTriggerHost {
  readonly impostor = signal({} as ForHoverCardContext);
}

@Component({
  imports: [ForComboboxTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button type="button" [forComboboxTrigger]="impostor()"></button>`,
})
class ExplicitComboboxTriggerHost {
  readonly impostor = signal({} as ForComboboxContext);
}

@Component({
  imports: [ForTimePickerTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button type="button" [forTimePickerTrigger]="impostor()"></button>`,
})
class ExplicitTimePickerTriggerHost {
  readonly impostor = signal({} as ForTimePickerContext);
}

const escaped = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The JSDoc block immediately above a token's declaration, or `null` when the
 * declaration or an adjacent block is missing. Adjacency is required: a block
 * separated by anything but whitespace documents something else.
 */
function tokenDoc(entry: GuardedRoot): string | null {
  const source = LIBRARY_SOURCES.get(entry.tokenSource ?? entry.source);
  if (source === undefined) {
    return null;
  }
  const declaration = source.indexOf(`export const ${entry.token} = new InjectionToken`);
  if (declaration === -1) {
    return null;
  }
  const close = source.lastIndexOf('*/', declaration);
  const open = source.lastIndexOf('/**', close);
  if (close === -1 || open === -1 || source.slice(close + 2, declaration).trim() !== '') {
    return null;
  }
  return source.slice(open, close + 2);
}

/** Source paths declaring an internal `<X>Context extends For<X>Context`. */
function splitContextSources(): Set<string> {
  const sources = new Set<string>();
  for (const [path, source] of LIBRARY_CODE) {
    if (/export interface \w+Context(?:<[^>]*>)?\s+extends\s+For\w+Context/.test(source)) {
      sources.add(path);
    }
  }
  return sources;
}

/** Contexts of the kit whose public type declares everything a piece reads. */
const OPEN_KIT_CONTEXTS = ['FOR_MENU_GROUP_CONTEXT', 'FOR_MENU_RADIO_GROUP_CONTEXT'];

/** Source paths of the kit primitives that resolve the root of a primitive from a context token. */
function kitRootSources(): Set<string> {
  const sources = new Set<string>();
  for (const [path, code] of LIBRARY_CODE) {
    const thrown = /(?:orphanContext|unresolvedRoot)Error\(\{[^}]*?token: '(FOR_\w*CONTEXT)'/g;
    const tokens = [...code.matchAll(thrown)].map((match) => match[1]!);
    if (path.startsWith('kit-') && tokens.some((token) => !OPEN_KIT_CONTEXTS.includes(token))) {
      sources.add(path);
    }
  }
  return sources;
}

/** Source paths that have to guard the root they resolve. */
const guardedSources = (): Set<string> => new Set([...splitContextSources(), ...kitRootSources()]);

/** Source path → how many times it calls `assertRootContext`. */
function guardCalls(): Map<string, number> {
  const calls = new Map<string, number>();
  for (const [path, source] of LIBRARY_CODE) {
    const count = (source.match(/assertRootContext\(/g) ?? []).length;
    if (count > 0) {
      calls.set(path, count);
    }
  }
  return calls;
}

/**
 * Every `assertRootContext` argument with the source calling it. The helper
 * empties itself in a production build, so a bundler drops the call only when
 * its argument is provably free of side effects; a spread, or a value built
 * anywhere but at the call, survives the build and runs once per piece.
 */
function guardArguments(): { readonly source: string; readonly argument: string }[] {
  const args: { source: string; argument: string }[] = [];
  for (const [path, code] of LIBRARY_CODE) {
    if (path === HELPER_SOURCE) {
      continue;
    }
    for (const match of code.matchAll(/assertRootContext\(/g)) {
      const start = match.index + match[0].length;
      let depth = 1;
      let end = start;
      while (depth > 0 && end < code.length) {
        const char = code[end];
        if (char === '(' || char === '{' || char === '[') {
          depth++;
        } else if (char === ')' || char === '}' || char === ']') {
          depth--;
        }
        end++;
      }
      args.push({ source: path, argument: code.slice(start, end - 1).trim() });
    }
  }
  return args;
}

function rootedTriggerResolvers(): { readonly id: string; readonly guarded: boolean }[] {
  const resolvers: { id: string; guarded: boolean }[] = [];
  for (const [path, code] of LIBRARY_CODE) {
    for (const declaration of code.split(/\n(?=[^\s}])/)) {
      const name = /^(?:export )?function (\w+)/.exec(declaration)?.[1];
      if (
        name !== undefined &&
        /readonly root: Signal<[^;]*;\s*readonly ctx: Signal</.test(declaration)
      ) {
        resolvers.push({
          id: `${path}::${name}`,
          guarded: declaration.includes('assertRootContext('),
        });
      }
    }
  }
  return resolvers;
}

interface UnguardedTriggerResolver {
  readonly id: string;
  readonly reason: string;
  readonly holds: () => boolean;
}

const UNGUARDED_TRIGGER_RESOLVERS: readonly UnguardedTriggerResolver[] = [
  {
    id: 'dropdown-menu/src/dropdown-menu-trigger.ts::injectDropdownMenuTriggerContext',
    reason:
      "FOR_MENU_CONTEXT also resolves [forMenubar]'s multiplexed context, which is no menu root " +
      'and which the trigger drives on purpose, narrowing it to the opener protocol it may lack',
    holds: () =>
      /provide: FOR_MENU_CONTEXT,\s*useFactory:/.test(
        LIBRARY_CODE.get('menubar/src/menubar.ts') ?? '',
      ) &&
      (LIBRARY_CODE.get('dropdown-menu/src/dropdown-menu-trigger.ts') ?? '').includes(
        'asMenuOpenerRegistration(',
      ),
  },
];

const sorted = (values: Iterable<string>): string[] => [...values].sort();

const claimedSources = new Set(ALL_GUARDED.map((entry) => entry.source));

const entryFor = (entryPoint: string): GuardedRoot => {
  const entry = ALL_GUARDED.find((candidate) => candidate.entryPoint === entryPoint);
  if (!entry) {
    throw new Error(`no guarded root declared for ${entryPoint}`);
  }
  return entry;
};

const expectedFailure = (entry: GuardedRoot): RegExp =>
  new RegExp(
    `${escaped(`[forty-cdk/${entry.entryPoint}]`)} FORCDK-CORE-007: ` +
      `${entry.piece} resolved a ${entry.token} ` +
      `provider that is not the ${escaped(entry.root)} root.*` +
      `\\{ provide: ${entry.token}, useExisting: MyRoot \\}`,
    's',
  );

describe('split-root context guard (meta-guard)', () => {
  it('finds the library sources through the glob', () => {
    expect(LIBRARY_CODE.size).toBeGreaterThan(100);
  });

  it('names the module that still declares the helper', () => {
    expect(LIBRARY_CODE.get(HELPER_SOURCE)).toMatch(/export function assertRootContext\(/);
  });

  it('has an entry for every module that splits its context', () => {
    const missing = [...guardedSources()].filter((path) => !claimedSources.has(path));

    expect(sorted(missing)).toEqual([]);
  });

  it('claims no module that no longer splits its context', () => {
    const split = guardedSources();
    const stale = [...claimedSources].filter((path) => !split.has(path));

    expect(sorted(stale)).toEqual([]);
  });

  it('is called from every module that splits its context, and nowhere else', () => {
    const callers = new Set(guardCalls().keys());
    callers.delete(HELPER_SOURCE);

    expect(sorted(callers)).toEqual(sorted(guardedSources()));
  });

  it('resolves the JSDoc block above every guarded token', () => {
    const undocumented = ALL_GUARDED.filter((entry) => tokenDoc(entry) === null).map(
      (entry) => entry.token,
    );

    expect(sorted(undocumented)).toEqual([]);
  });

  it('documents the `useExisting` precondition on every guarded token', () => {
    const silent = ALL_GUARDED.filter(
      (entry) => !(tokenDoc(entry) ?? '').includes('useExisting'),
    ).map((entry) => entry.token);

    expect(sorted(silent)).toEqual([]);
  });

  it('links no internal symbol from a guarded token', () => {
    const leaked = ALL_GUARDED.filter((entry) =>
      /\{@link (?!For)\w+Context\}/.test(tokenDoc(entry) ?? ''),
    ).map((entry) => entry.token);

    expect(sorted(leaked)).toEqual([]);
  });

  it('finds the trigger resolvers whose root keys a registry handle', () => {
    expect(rootedTriggerResolvers().length).toBeGreaterThanOrEqual(4);
  });

  it('guards the resolved root of every trigger resolver whose root keys a registry handle', () => {
    const excluded = new Set(UNGUARDED_TRIGGER_RESOLVERS.map((exclusion) => exclusion.id));
    const unguarded = rootedTriggerResolvers()
      .filter((resolver) => !resolver.guarded && !excluded.has(resolver.id))
      .map((resolver) => resolver.id);

    expect(sorted(unguarded)).toEqual([]);
  });

  it('excludes only unguarded trigger resolvers whose stated reason still holds', () => {
    const guarded = new Map(
      rootedTriggerResolvers().map((resolver) => [resolver.id, resolver.guarded]),
    );
    const stale = UNGUARDED_TRIGGER_RESOLVERS.filter(
      (exclusion) => guarded.get(exclusion.id) !== false || !exclusion.holds(),
    ).map((exclusion) => `${exclusion.id}: ${exclusion.reason}`);

    expect(stale).toEqual([]);
  });

  it('passes every guard an object literal with no spread, so production drops the call', () => {
    const args = guardArguments();
    const shaped = args
      .filter(({ argument }) => !/^\{[\s\S]*\}$/.test(argument) || argument.includes('...'))
      .map(({ source, argument }) => `${source}: ${argument}`);

    expect(args.length).toBe(ALL_GUARDED.reduce((sum, entry) => sum + entry.calls, 0));
    expect(sorted(shaped)).toEqual([]);
  });

  it('declares the number of guarded resolvers each module has', () => {
    const calls = guardCalls();
    const mismatched = ALL_GUARDED.filter((entry) => calls.get(entry.source) !== entry.calls).map(
      (entry) =>
        `${entry.source}: declares ${entry.calls}, source calls ${calls.get(entry.source) ?? 0}`,
    );

    expect(sorted(mismatched)).toEqual([]);
  });
});

describe('split-root context guard', () => {
  for (const [entryPoint, piece, host] of [
    ['kit-select', 'ForSelectTrigger', ImpostorKitSelectTriggerHost],
    ['kit-combobox', 'ForComboboxTrigger', ImpostorKitComboboxTriggerHost],
    ['kit-time-picker', 'ForTimePickerTrigger', ImpostorKitTimePickerTriggerHost],
  ] as const) {
    it(`fails ${piece} of ${entryPoint}, which may name its root explicitly`, () => {
      expect(() => renderHost(host)).toThrow(expectedFailure({ ...entryFor(entryPoint), piece }));
    });
  }

  it('fails a piece of a kit tree node when the node is not the one around it', () => {
    const entry = entryFor('kit-tree');

    expect(() => renderHost(ImpostorKitTreeItemHost)).toThrow(
      expectedFailure({
        ...entry,
        token: 'FOR_TREE_ITEM_CONTEXT',
        root: '[forTreeItem]',
        piece: 'ForTreeItemToggle',
      }),
    );
  });

  it('fails a handle of a kit tree node when the drag is not the one of the tree', () => {
    expect(() => renderHost(ImpostorKitTreeNodeDragHost)).toThrow(
      expectedFailure({
        ...entryFor('kit-tree'),
        token: 'FOR_TREE_NODE_DRAG_CONTEXT',
        root: '[forTreeNodeDrag]',
        piece: 'ForTreeNodeDragHandle',
      }),
    );
  });

  for (const entry of ALL_GUARDED) {
    it(`fails ${entry.piece} when ${entry.token} resolves to something other than the root`, () => {
      expect(() => renderHost(entry.host)).toThrow(expectedFailure(entry));
    });
  }

  it('fails a value satisfying the public read surface in full', () => {
    expect(() => renderHost(ReadSurfaceAccordionHost)).toThrow(
      /\[forty-cdk\/accordion\] FORCDK-CORE-007: ForAccordionItem resolved a FOR_ACCORDION_CONTEXT provider that is not the \[forAccordion\] root/,
    );
  });

  it('fails ForSelectTrigger on its explicit-root path', () => {
    expect(() => renderHost(ExplicitSelectTriggerHost)).toThrow(
      expectedFailure({ ...entryFor('select'), piece: 'ForSelectTrigger' }),
    );
  });

  it('fails ForPopoverTrigger on its explicit-root path', () => {
    expect(() => renderHost(ExplicitPopoverTriggerHost)).toThrow(
      expectedFailure({ ...entryFor('popover'), piece: 'ForPopoverTrigger' }),
    );
  });

  it('fails ForTooltipTrigger on its explicit-root path', () => {
    expect(() => renderHost(ExplicitTooltipTriggerHost)).toThrow(
      expectedFailure(entryFor('tooltip')),
    );
  });

  it('fails ForHoverCardTrigger on its explicit-root path', () => {
    expect(() => renderHost(ExplicitHoverCardTriggerHost)).toThrow(
      expectedFailure({ ...entryFor('hover-card'), piece: 'ForHoverCardTrigger' }),
    );
  });

  it('fails ForTimePickerTrigger on its explicit-root path', () => {
    expect(() => renderHost(ExplicitTimePickerTriggerHost)).toThrow(
      expectedFailure({ ...entryFor('time-picker'), piece: 'ForTimePickerTrigger' }),
    );
  });

  it('fails ForComboboxTrigger on its explicit-root path', () => {
    expect(() => renderHost(ExplicitComboboxTriggerHost)).toThrow(
      expectedFailure({ ...entryFor('combobox'), piece: 'ForComboboxTrigger' }),
    );
  });
});
