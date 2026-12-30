import { type Type } from '@angular/core';

import {
  AccordionFixture,
  AccordionRtlFixture,
  AccordionUntilFoundFixture,
  DisclosureFixture,
  DisclosureUntilFoundFixture,
  StepperCompletedFixture,
  StepperFixture,
  StepperServerFixture,
  TabsFixture,
  TabsServerFixture,
  TabsServerRepeatFixture,
} from './disclosure';
import {
  ComboboxChipsOpenFixture,
  ComboboxOpenFixture,
  ComboboxPickerOpenFixture,
  ComboboxVirtualizedOpenFixture,
  ListboxControllerFixture,
  ListboxFixture,
  ListboxGroupedFixture,
  ListboxReorderFixture,
  ListboxVirtualizedFixture,
  SelectGroupedOpenFixture,
  SelectOpenFixture,
  SelectVirtualizedOpenFixture,
  TreeCascadeFixture,
  TreeCheckboxFixture,
  TreeFixture,
  TreeNodeDragFixture,
  TreeVirtualizedFixture,
} from './collection';
import {
  CalendarDropdownsFixture,
  CalendarFixture,
  CalendarHeadinglessFixture,
  CalendarMonthViewFixture,
  CalendarNavigationFixture,
  CalendarSelectDirectivesFixture,
  CalendarYearViewFixture,
  DateFieldFixture,
  DatePickerFixture,
  DateRangeFieldFixture,
  DateRangePickerOpenFixture,
  TimeFieldFixture,
  TimePickerOpenFixture,
  TimeRangeFieldFixture,
} from './datetime';
import {
  AspectRatioFixture,
  AvatarFixture,
  BreadcrumbsFixture,
  BreakpointsFixture,
  MeterFixture,
  PaginationFixture,
  PaneResizerFixture,
  ProgressFixture,
  ScrollAreaFixture,
  SeparatorFixture,
  ToolbarFixture,
  VisuallyHiddenFixture,
} from './display';
import {
  ButtonFixture,
  CheckboxFixture,
  FieldBoundaryFixture,
  FieldFixture,
  FieldsetFixture,
  FileUploadFixture,
  InputFixture,
  NumberInputFixture,
  OtpInputFixture,
  PreselectedToggleGroupFixture,
  RadioFixture,
  SearchFixture,
  SliderFixture,
  SwitchFixture,
  TextareaFixture,
  ToggleFixture,
  ToggleGroupFixture,
} from './form';
import {
  KitComboboxChipsOpenFixture,
  KitComboboxOpenFixture,
  KitComboboxPickerOpenFixture,
  KitContextMenuOpenFixture,
  KitDropdownMenuOpenFixture,
  KitHoverCardOpenFixture,
  KitMenuCheckableOpenFixture,
  KitMenubarOpenFixture,
  KitPopoverOpenFixture,
  KitRadioGroupFixture,
  KitSelectOpenFixture,
  KitTabsFixture,
  KitTimePickerOpenFixture,
  KitToggleGroupFixture,
  KitToolbarFixture,
  KitTooltipOpenFixture,
  KitTreeFixture,
} from './kit';
import {
  ContextMenuOpenFixture,
  DropdownMenuOpenFixture,
  MenuCheckableOpenFixture,
  MenuMultiOpenerOpenFixture,
  MenuSubOpenFixture,
  MenubarOpenFixture,
  NavigationMenuOpenFixture,
  NavigationMenuViewportOpenFixture,
} from './menu';
import {
  CarouselAutoplayFixture,
  CarouselFixture,
  DragDropFixture,
  FreeDragFixture,
  VirtualReorderFixture,
  VirtualViewportFixture,
  VirtualizerFixture,
} from './motion';
import {
  DialogContainedFixture,
  DialogContainedModalFixture,
  DialogFixture,
  DialogOpenFixture,
  DialogTriggerOpenFixture,
  DrawerContainedFixture,
  DrawerContainedModalFixture,
  DrawerOpenFixture,
  DrawerTriggerOpenFixture,
  DrawerWrapperOpenFixture,
  HoverCardArrowOpenFixture,
  HoverCardOpenFixture,
  OverlayManagersOpenFixture,
  PopoverAnatomyOpenFixture,
  PopoverOpenFixture,
  ToastFixture,
  TooltipArrowOpenFixture,
  TooltipFixture,
  TooltipOpenFixture,
} from './overlay';
import {
  TableBodyFixture,
  TableBodyPlaceholderVariantFixture,
  TableBodyReorderFixture,
  TableBodyRowInteractionFixture,
  TableBodyRowVariantFixture,
  TableBodyVirtualizedFixture,
  TableFixture,
  TableGridFixture,
  TableGridVariantFixture,
  TableSelectionFixture,
  TableTreegridFixture,
  TableVirtualizedFixture,
  TableVirtualizedReorderFixture,
  TableVirtualizedUnknownTotalFixture,
} from './table';

/**
 * One element's expected server markup. Every field is asserted against the
 * first element matching {@link SsrMarkup.select} inside the fixture host, so a
 * surface that never renders server-side fails before any attribute is read.
 */
export interface SsrMarkup {
  /** CSS selector for the element under test, resolved inside the fixture host. */
  readonly select: string;
  /** Attributes that must carry exactly this value — `null` asserts absence. */
  readonly attributes?: Readonly<Record<string, string | null>>;
  /**
   * Attributes that must carry a non-empty value, whatever it is — a generated
   * `id`, a `data-status` token. A **boolean** `data-*` / `hidden` attribute is
   * emitted with an empty value by convention, so it is falsy here and belongs
   * in {@link SsrMarkup.attributes} as `''` instead.
   */
  readonly present?: readonly string[];
  /**
   * Attribute → selector of the element whose `id` it must equal. This is the
   * pairing hydration re-resolves on the client (trigger↔surface
   * `aria-controls`, label↔control `aria-labelledby`), and the only assertion
   * that fails when a primitive drops a reference server-side.
   */
  readonly pairs?: Readonly<Record<string, string>>;
  /** Selector of an element the selected one must stay a descendant of. */
  readonly within?: string;
}

/** A fixture registered with the SSR smoke suite. */
export interface SsrFixture {
  /** The fixture component the sweeps mount. */
  readonly component: Type<unknown>;
  /**
   * `true` when the fixture mounts in its open / active state, so the
   * browser-only side effects (portal, scroll lock, inert siblings, dismissible
   * layer, focus trap, floating positioner, autoplay interval) would run if
   * their `isPlatformBrowser` gate were missing. The listener / timer /
   * position / `<body>` sweeps iterate these.
   */
  readonly open?: boolean;
  /**
   * Why the fixture emits no `role` / `aria-*` / `data-state` wiring server-side
   * — a primitive whose whole output is inline style, one whose semantics are
   * native to its tag, or a fixture mounted closed. The absence is asserted, not
   * skipped: a primitive that should wire ARIA cannot be quietly parked here,
   * and one that shouldn't cannot start. It composes with {@link
   * SsrFixture.markup}, which is how a primitive with no ARIA of its own still
   * pins what it does emit.
   */
  readonly noWiring?: string;
  /** Per-element markup the server render must emit. */
  readonly markup?: readonly SsrMarkup[];
  /**
   * Selector matching every item of a roving-tabindex composite, or one selector
   * per group when the fixture renders several. Exactly one item each selector
   * matches must carry `tabindex="0"` server-side, so a keyboard user can Tab
   * into the group before hydration — the claim a deferred registration breaks.
   * A fixture rendering the items of a single-tab-stop group owes it, or a
   * {@link SsrFixture.noTabStop}: the sweep derives which groups a render holds.
   */
  readonly tabStop?: string | readonly string[];
  /**
   * Why a fixture rendering the items of a single-tab-stop group holds no tab
   * stop among them server-side — a static table, a listbox driven from an
   * input that keeps focus. The absence is asserted: no item may carry
   * `tabindex="0"`.
   */
  readonly noTabStop?: string;
  /**
   * Id-reference attributes the render emits that no `pairs` claim covers, each
   * with why: a hand-written case loops over every pair, or the value composes
   * several ids. The id-reference sweep fails on any other uncovered reference,
   * and on an attribute listed here that the render no longer leaves uncovered.
   */
  readonly unpairedReferences?: Readonly<Record<string, string>>;
  /**
   * The `<head>` children the server render must append, each as
   * `tag#id[sorted attribute names]`. Omitted means the render appends nothing:
   * a document-level stylesheet ships only where a primitive declares it.
   */
  readonly head?: readonly string[];
}

/**
 * The fixtures of the kit. A family of the kit repeats the class names of the published piece, so
 * the coverage spec reads these apart: one would otherwise vouch for the other.
 */
export const KIT_SSR_FIXTURES: readonly SsrFixture[] = [
  {
    component: KitTabsFixture,
    tabStop: '[forTabsTrigger]',
    markup: [
      {
        select: '[forTabsTrigger]',
        attributes: { role: 'tab', 'aria-selected': 'true' },
        pairs: { 'aria-controls': '[forTabsContent]' },
      },
      { select: '[forTabsContent]', pairs: { 'aria-labelledby': '[forTabsTrigger]' } },
    ],
  },
  {
    component: KitRadioGroupFixture,
    tabStop: '[forRadio]',
    markup: [
      {
        select: '[forRadioGroup]',
        attributes: { role: 'radiogroup', 'aria-label': 'Kit plan' },
      },
      {
        select: '[forRadio]',
        attributes: { role: 'radio', 'aria-checked': 'false', tabindex: '0' },
      },
      { select: '[forRadioIndicator]', attributes: { 'data-state': 'unchecked' } },
    ],
  },
  {
    component: KitSelectOpenFixture,
    open: true,
    markup: [
      {
        select: '[forSelectTrigger]',
        attributes: { role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forSelectContent]' },
        within: '[forSelectAnchor]',
      },
      {
        select: '[forSelectContent]',
        attributes: { role: 'listbox', popover: 'manual', 'data-state': 'open' },
        pairs: { 'aria-labelledby': '[forSelectTrigger]' },
        within: '[forSelect]',
      },
      {
        select: '[forSelectGroup]',
        attributes: { role: 'group' },
        pairs: { 'aria-labelledby': '[forSelectGroupLabel]' },
      },
      { select: '[forSelectOption]', attributes: { role: 'option', 'aria-selected': 'true' } },
      {
        select: '[forSelectIndicator]',
        attributes: { 'aria-hidden': 'true', 'data-state': 'checked' },
      },
    ],
  },
  {
    component: KitComboboxOpenFixture,
    open: true,
    markup: [
      {
        select: '[forComboboxInput]',
        attributes: { role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'true' },
        pairs: {
          'aria-controls': '[forComboboxList]',
          'aria-activedescendant': '[forComboboxOption]',
        },
      },
      {
        select: '[forComboboxToggle]',
        attributes: { tabindex: '-1', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forComboboxList]' },
      },
      {
        select: '[forComboboxContent]',
        attributes: { role: null, popover: 'manual' },
        within: '[forCombobox]',
      },
      { select: '[forComboboxList]', attributes: { role: 'listbox' } },
      { select: '[forComboboxOption]', attributes: { role: 'option' } },
    ],
  },
  {
    component: KitComboboxChipsOpenFixture,
    open: true,
    markup: [
      { select: '[forComboboxChips]', attributes: { role: 'group' } },
      {
        select: '[forComboboxChip]',
        attributes: { tabindex: '-1' },
        within: '[forComboboxChips]',
      },
      {
        select: '[forComboboxInput]',
        pairs: {
          'aria-controls': '[forComboboxContent]',
          'aria-activedescendant': '[forComboboxOption]',
        },
      },
      {
        select: '[forComboboxContent]',
        attributes: { role: 'listbox', 'aria-multiselectable': 'true' },
      },
    ],
  },
  {
    component: KitComboboxPickerOpenFixture,
    open: true,
    markup: [
      {
        select: '[forComboboxTrigger]',
        attributes: { role: 'combobox', 'aria-haspopup': 'dialog', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forComboboxContent]' },
        within: '[forComboboxAnchor]',
      },
      { select: '[forComboboxContent]', attributes: { role: 'dialog', popover: 'manual' } },
      {
        select: '[forComboboxInput]',
        pairs: {
          'aria-controls': '[forComboboxList]',
          'aria-activedescendant': '[forComboboxOption]',
        },
      },
      {
        select: '[forComboboxGroup]',
        attributes: { role: 'group' },
        pairs: { 'aria-labelledby': '[forComboboxGroupLabel]' },
      },
      { select: '[forComboboxEmpty]', attributes: { hidden: '' } },
      { select: '[forComboboxStatus]', attributes: { role: 'status' } },
    ],
  },
  {
    component: KitDropdownMenuOpenFixture,
    open: true,
    markup: [
      {
        select: '[forDropdownMenuTrigger]',
        attributes: { 'aria-haspopup': 'menu', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forMenuContent]' },
      },
      {
        select: '[forMenuContent]',
        attributes: { role: 'menu', popover: 'manual' },
        pairs: { 'aria-labelledby': '[forDropdownMenuTrigger]' },
        within: '[forDropdownMenu]',
      },
      {
        select: '[forMenuSubTrigger]',
        attributes: { role: 'menuitem', 'aria-haspopup': 'menu', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forMenuSubContent]' },
      },
      {
        select: '[forMenuSubContent]',
        attributes: { role: 'menu', 'data-state': 'open' },
        pairs: { 'aria-labelledby': '[forMenuSubTrigger]' },
        within: '[forMenuContent]',
      },
    ],
  },
  {
    component: KitMenuCheckableOpenFixture,
    open: true,
    markup: [
      { select: '[data-opener]', pairs: { 'aria-controls': '[forMenuContent]' } },
      { select: '[forMenuContent]', pairs: { 'aria-labelledby': '[data-opener]' } },
      {
        select: '[forMenuGroup]',
        attributes: { role: 'group' },
        pairs: { 'aria-labelledby': '[forMenuGroup] [forMenuGroupLabel]' },
      },
      {
        select: '[forMenuCheckboxItem]',
        attributes: { role: 'menuitemcheckbox', 'aria-checked': 'true' },
      },
      { select: '[forMenuItemIndicator]', attributes: { 'data-state': 'checked' } },
      { select: '[forMenuSeparator]', attributes: { role: 'separator' } },
      {
        select: '[forMenuRadioGroup]',
        attributes: { role: 'group' },
        pairs: { 'aria-labelledby': '[forMenuRadioGroup] [forMenuGroupLabel]' },
      },
      {
        select: '[forMenuRadioItem][value="date"]',
        attributes: { role: 'menuitemradio', 'aria-checked': 'false' },
      },
    ],
  },
  {
    component: KitContextMenuOpenFixture,
    open: true,
    markup: [
      {
        select: '[forMenuContent]',
        attributes: { role: 'menu', popover: 'manual', 'aria-label': 'Kit file' },
        within: '[forContextMenu]',
      },
      { select: '[forContextMenuTrigger]', attributes: { 'aria-haspopup': null } },
    ],
  },
  {
    component: KitMenubarOpenFixture,
    tabStop: '[forMenubarTrigger][value="edit"]',
    open: true,
    markup: [
      {
        select: '[forMenubar]',
        attributes: { role: 'menubar', 'aria-label': 'Kit application' },
      },
      {
        select: '[forMenubarTrigger][value="file"]',
        attributes: { role: 'menuitem', 'aria-expanded': 'false', 'aria-controls': null },
      },
      {
        select: '[forMenubarTrigger][value="edit"]',
        attributes: { role: 'menuitem', 'aria-haspopup': 'menu', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forMenuContent]' },
      },
      {
        select: '[forMenuContent]',
        attributes: { role: 'menu', popover: 'manual' },
        pairs: { 'aria-labelledby': '[forMenubarTrigger][value="edit"]' },
        within: '[forMenubar]',
      },
    ],
  },
  {
    component: KitPopoverOpenFixture,
    open: true,
    markup: [
      {
        select: '[forPopoverTrigger]',
        attributes: { type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forPopoverContent]' },
      },
      {
        select: '[forPopoverContent]',
        attributes: { role: 'dialog', popover: 'manual', 'data-state': 'open' },
        pairs: {
          'aria-labelledby': '[forPopoverTitle]',
          'aria-describedby': '[forPopoverDescription]',
        },
        within: '[forPopover]',
      },
      { select: '[forPopoverArrow]', attributes: { 'aria-hidden': 'true' } },
    ],
  },
  {
    component: KitTooltipOpenFixture,
    open: true,
    markup: [
      {
        select: '[forTooltipTrigger]',
        attributes: { 'data-state': 'open' },
        pairs: { 'aria-describedby': '[forTooltipContent]' },
      },
      {
        select: '[forTooltipContent]',
        attributes: { role: 'tooltip', popover: 'manual', 'data-state': 'open' },
        within: '[forTooltip]',
      },
      { select: '[forTooltipArrow]', attributes: { 'aria-hidden': 'true' } },
    ],
  },
  {
    component: KitTimePickerOpenFixture,
    open: true,
    markup: [
      {
        select: '[forTimePickerTrigger]',
        attributes: { role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forTimePickerContent]' },
        within: '[forTimePickerAnchor]',
      },
      {
        select: '[forTimePickerContent]',
        attributes: { role: 'listbox', popover: 'manual', 'data-state': 'open' },
        pairs: { 'aria-labelledby': '[forTimePickerTrigger]' },
        within: '[forTimePicker]',
      },
      { select: '[forTimePickerOption]', attributes: { role: 'option' } },
    ],
  },
  {
    component: KitHoverCardOpenFixture,
    open: true,
    markup: [
      { select: '[forHoverCardTrigger]', attributes: { 'data-state': 'open' } },
      {
        select: '[forHoverCardContent]',
        attributes: { popover: 'manual', 'data-state': 'open' },
        within: '[forHoverCard]',
      },
      { select: '[forHoverCardArrow]', attributes: { 'aria-hidden': 'true' } },
    ],
  },
  {
    component: KitToolbarFixture,
    tabStop: '[forToolbarButton], [forToggleGroupItem], [forToolbarLink]',
    markup: [
      {
        select: '[forToolbar]',
        attributes: {
          role: 'toolbar',
          'aria-label': 'Kit formatting',
          'aria-orientation': 'horizontal',
        },
      },
      { select: '[forToolbarButton]', attributes: { type: 'button', tabindex: '0' } },
      { select: '[forToolbarSeparator]', attributes: { 'aria-orientation': 'vertical' } },
      { select: '[forToggleGroupItem]', attributes: { 'aria-pressed': 'true', tabindex: '-1' } },
    ],
  },
  {
    component: KitToggleGroupFixture,
    tabStop: '[forToggleGroupItem]',
    markup: [
      { select: '[forToggleGroup]', attributes: { role: 'group', 'aria-label': 'Kit alignment' } },
      {
        select: '[forToggleGroupItem][value="center"]',
        attributes: { 'aria-pressed': 'true', tabindex: '0' },
      },
    ],
  },
  {
    component: KitTreeFixture,
    tabStop: '[forTreeItem]',
    markup: [
      { select: '[forTree]', attributes: { role: 'tree', 'aria-label': 'Kit folders' } },
      { select: '[forTreeNodeDragHandle]', attributes: { style: 'touch-action: none;' } },
      {
        select: '[forTreeItem]',
        attributes: {
          role: 'treeitem',
          'aria-level': '1',
          'aria-posinset': '1',
          'aria-setsize': '1',
          'aria-expanded': 'true',
          tabindex: '0',
        },
        present: ['id'],
      },
      {
        select: '[forTreeGroup] [forTreeItem]',
        attributes: { role: 'treeitem', 'aria-level': '2', tabindex: '-1' },
      },
      { select: '[forTreeItemCheckbox]', attributes: { 'aria-hidden': 'true' } },
    ],
  },
];

/**
 * The suite's registry. Adding a primitive means adding its fixture component
 * and one entry here; the sweeps in `ssr.spec.ts` pick it up from this list.
 *
 * `markup` is where a primitive's server-side ARIA pairing is pinned, and it is
 * the reason the sweep can fail: without it an entry only proves the render did
 * not throw and emitted *some* wiring.
 */
export const SSR_FIXTURES: readonly SsrFixture[] = [
  ...KIT_SSR_FIXTURES,
  {
    component: DisclosureFixture,
    markup: [
      {
        select: '[forDisclosureTrigger]',
        attributes: { 'aria-expanded': 'false' },
        pairs: { 'aria-controls': '[forDisclosureContent]' },
      },
      { select: '[forDisclosureContent]', present: ['id'] },
    ],
  },
  {
    component: AccordionFixture,
    markup: [
      {
        select: '[forAccordionTrigger]',
        attributes: { 'aria-expanded': 'false' },
        present: ['id'],
        pairs: { 'aria-controls': '[forAccordionContent]' },
      },
      {
        select: '[forAccordionContent]',
        present: ['id'],
        pairs: { 'aria-labelledby': '[forAccordionTrigger]' },
      },
    ],
  },
  {
    component: DisclosureUntilFoundFixture,
    markup: [
      {
        select: '[forDisclosureTrigger]',
        attributes: { 'aria-expanded': 'false' },
        pairs: { 'aria-controls': '[forDisclosureContent]' },
      },
      {
        select: '[forDisclosureContent]',
        attributes: { hidden: 'until-found', 'aria-hidden': null, inert: null },
      },
    ],
  },
  {
    component: AccordionUntilFoundFixture,
    markup: [
      {
        select: '[forAccordionTrigger]',
        attributes: { 'aria-expanded': 'false' },
        pairs: { 'aria-controls': '[forAccordionContent]' },
      },
      {
        select: '[forAccordionContent]',
        attributes: { hidden: 'until-found', 'aria-hidden': null, inert: null },
        pairs: { 'aria-labelledby': '[forAccordionTrigger]' },
      },
    ],
  },
  {
    component: AccordionRtlFixture,
    markup: [
      { select: '[forAccordion]', attributes: { dir: 'rtl' } },
      { select: '[forAccordionTrigger]', pairs: { 'aria-controls': '[forAccordionContent]' } },
      { select: '[forAccordionContent]', pairs: { 'aria-labelledby': '[forAccordionTrigger]' } },
    ],
  },
  {
    component: TabsFixture,
    tabStop: '[forTabsTrigger]',
    markup: [
      {
        select: '[forTabsTrigger]',
        attributes: { role: 'tab', 'aria-selected': 'true' },
        pairs: { 'aria-controls': '[forTabsContent]' },
      },
      { select: '[forTabsContent]', pairs: { 'aria-labelledby': '[forTabsTrigger]' } },
    ],
  },
  {
    component: TabsServerFixture,
    tabStop: '[forTabsTrigger]',
    unpairedReferences: {
      'aria-controls': 'every trigger↔panel pair is asserted by the ForTabs server markup loop',
      'aria-labelledby': 'every trigger↔panel pair is asserted by the ForTabs server markup loop',
    },
    markup: [{ select: '[forTabsTrigger]', attributes: { role: 'tab', 'aria-selected': 'true' } }],
  },
  {
    component: TabsServerRepeatFixture,
    tabStop: '[forTabsTrigger]',
    unpairedReferences: {
      'aria-controls': 'every trigger↔panel pair is asserted by the ForTabs server markup loop',
      'aria-labelledby': 'every trigger↔panel pair is asserted by the ForTabs server markup loop',
    },
  },
  {
    component: TableFixture,
    noTabStop: 'mode="table" is a static table, so no cell is focusable',
    markup: [
      {
        select: '[forTable]',
        attributes: {
          role: 'table',
          'data-mode': 'table',
          'aria-label': 'People',
          'aria-rowcount': null,
          'aria-colcount': null,
        },
      },
      { select: '[forTableHeaderRow]', attributes: { role: 'row', 'aria-rowindex': null } },
      {
        select: '[forTableHeaderCell]',
        attributes: {
          role: 'columnheader',
          'data-column': 'name',
          'data-sticky': '',
          'aria-colindex': null,
        },
      },
      { select: '[forTableRow]', attributes: { role: 'row', 'aria-rowindex': null } },
      {
        select: '[forTableCell]',
        attributes: { role: 'cell', 'data-column': 'name', 'aria-colindex': null },
      },
    ],
  },
  {
    component: TableGridFixture,
    tabStop: '[forTableHeaderCell], [forTableCell]',
    markup: [
      {
        select: '[forTable]',
        attributes: {
          role: 'grid',
          'data-mode': 'grid',
          'aria-rowcount': '101',
          'aria-colcount': '2',
          'aria-multiselectable': 'true',
        },
      },
      {
        select: '[forTableHeaderRow]',
        attributes: { role: 'row', 'aria-rowindex': '1', 'data-orientation': 'horizontal' },
      },
      {
        select: '[forTableHeaderCell]',
        attributes: { role: 'columnheader', 'aria-sort': 'ascending', tabindex: '0' },
      },
      { select: '[forTableHeaderCell][forDraggable]', present: ['tabindex'] },
      {
        select: '[forTableRow]',
        attributes: { role: 'row', 'aria-rowindex': '2', 'aria-selected': 'false' },
      },
      {
        select: '[forTableCell]',
        attributes: { role: 'gridcell', 'data-column': 'name', 'aria-colindex': '1' },
      },
      { select: '[forTableRowReorder]', attributes: { 'data-orientation': 'vertical' } },
    ],
  },
  {
    component: TableGridVariantFixture,
    tabStop: '[forTableHeaderCell], [forTableCell]',
    markup: [
      {
        select: '[forTable]',
        attributes: { role: 'grid', 'aria-rowcount': '3', 'aria-colcount': '2' },
      },
      {
        select: '[forTableVariantCell]',
        attributes: {
          role: 'gridcell',
          'aria-colindex': '1',
          'aria-colspan': '2',
          'data-row-variant': '',
          tabindex: null,
        },
      },
      {
        select: '[forTableHeaderCell]',
        attributes: { role: 'columnheader', 'aria-colindex': '1', tabindex: '0' },
      },
      {
        select: '[forTableCell]',
        attributes: { role: 'gridcell', 'data-column': 'name', 'aria-colindex': '1' },
      },
    ],
  },
  {
    component: TableBodyFixture,
    tabStop: '[forTableHeaderCell], [forTableCell]',
    markup: [
      {
        select: '[forTable]',
        attributes: {
          role: 'grid',
          'data-mode': 'grid',
          'aria-rowcount': '3',
          'aria-colcount': '2',
        },
      },
      { select: '[forTableHeaderRow]', attributes: { role: 'row', 'aria-rowindex': '1' } },
      {
        select: '[forTableHeaderCell]',
        attributes: { role: 'columnheader', 'data-column': 'name', 'aria-colindex': '1' },
      },
      { select: '[forTableRow]', attributes: { role: 'row', 'aria-rowindex': '2' } },
      {
        select: '[forTableCell]',
        attributes: { role: 'gridcell', 'data-column': 'name', 'aria-colindex': '1' },
      },
    ],
  },
  {
    component: TableBodyRowVariantFixture,
    tabStop: '[forTableHeaderCell], [forTableCell]',
    markup: [
      {
        select: '[data-row-variant]',
        attributes: { role: 'gridcell', 'aria-colindex': '1', 'aria-colspan': '2' },
      },
    ],
  },
  {
    component: TableBodyPlaceholderVariantFixture,
    tabStop: '[forTableHeaderCell], [forTableCell]',
  },
  {
    component: TableBodyRowInteractionFixture,
    noTabStop:
      'mode="table" holds no cell tab stop; each interactive row is a tab stop of its own, not a roving one',
    markup: [{ select: '[forTableRow]', attributes: { tabindex: '0', 'data-open': '' } }],
  },
  {
    component: TableBodyReorderFixture,
    tabStop: '[forTableHeaderCell], [forTableCell]',
    markup: [{ select: '[forTableHeaderRow]', attributes: { forTableColumnReorder: '' } }],
  },
  {
    component: TableTreegridFixture,
    tabStop: '[forTableHeaderCell], [forTableCell]',
    markup: [
      { select: '[forTable]', attributes: { role: 'treegrid', 'data-mode': 'treegrid' } },
      {
        select: '[forTableRow]',
        attributes: {
          'aria-expanded': 'true',
          'data-state': 'open',
          'aria-level': '1',
          'aria-posinset': '1',
          'aria-setsize': '2',
        },
      },
    ],
  },
  {
    component: TableVirtualizedFixture,
    markup: [
      {
        select: '[forTable]',
        attributes: {
          role: 'grid',
          'data-mode': 'grid',
          'aria-rowcount': '1000',
          'aria-colcount': '-1',
        },
      },
    ],
  },
  {
    component: TableVirtualizedUnknownTotalFixture,
    tabStop: '[forTableHeaderCell], [forTableCell]',
    markup: [
      {
        select: '[forTable]',
        attributes: {
          role: 'grid',
          'data-mode': 'grid',
          'aria-rowcount': '-1',
          'aria-colcount': '1',
        },
      },
      { select: '[forTableHeaderRow]', attributes: { role: 'row', 'aria-rowindex': '1' } },
    ],
  },
  {
    component: TableBodyVirtualizedFixture,
    tabStop: '[forTableHeaderCell], [forTableCell]',
    markup: [
      {
        select: '[forTable]',
        attributes: { role: 'grid', 'data-mode': 'grid', 'aria-rowcount': '1001' },
      },
      {
        select: '[forTableHeaderCell]',
        attributes: { role: 'columnheader', 'data-column': 'a', 'aria-colindex': '1' },
      },
    ],
  },
  {
    component: TableVirtualizedReorderFixture,
    markup: [
      {
        select: '[forTable]',
        attributes: {
          role: 'grid',
          'data-mode': 'grid',
          'aria-rowcount': '1000',
          'aria-colcount': '-1',
        },
      },
      {
        select: '[forTableRowReorder]',
        attributes: { role: 'rowgroup', 'data-orientation': 'vertical' },
      },
    ],
  },
  {
    component: StepperFixture,
    tabStop: '[forStepperTrigger]',
    unpairedReferences: {
      'aria-controls':
        'every step after the first is asserted by the ForStepper server markup loop',
      'aria-labelledby':
        'every step after the first is asserted by the ForStepper server markup loop',
    },
    markup: [
      {
        select: '[forStepperTrigger]',
        pairs: { 'aria-controls': '[forStepperContent]' },
      },
      { select: '[forStepperContent]', pairs: { 'aria-labelledby': '[forStepperTrigger]' } },
    ],
  },
  {
    component: StepperCompletedFixture,
    tabStop: '[forStepperTrigger]',
    unpairedReferences: {
      'aria-controls':
        'every step after the first is asserted by the ForStepper server markup loop',
      'aria-labelledby':
        'every step after the first is asserted by the ForStepper server markup loop',
    },
    markup: [
      { select: '[forStepperList]', attributes: { role: 'tablist', 'aria-label': 'Checkout' } },
      {
        select: '[forStepperTrigger]',
        attributes: {
          role: 'tab',
          'aria-selected': 'false',
          'data-state': 'pending',
        },
        pairs: { 'aria-controls': '[forStepperContent]' },
      },
      {
        select: '[forStepperContent]',
        attributes: {
          role: 'tabpanel',
          'aria-hidden': 'true',
          'data-state': 'inactive',
          inert: '',
        },
        pairs: { 'aria-labelledby': '[forStepperTrigger]' },
      },
      {
        select: '[forStepperCompletedContent]',
        attributes: { role: 'group', 'data-state': 'active' },
      },
    ],
  },
  {
    component: StepperServerFixture,
    tabStop: '[forStepperTrigger]',
    unpairedReferences: {
      'aria-controls':
        'every step after the first is asserted by the ForStepper server markup loop',
      'aria-labelledby':
        'every step after the first is asserted by the ForStepper server markup loop',
    },
    markup: [
      { select: '[forStepperTrigger]', pairs: { 'aria-controls': '[forStepperContent]' } },
      { select: '[forStepperContent]', pairs: { 'aria-labelledby': '[forStepperTrigger]' } },
    ],
  },
  {
    component: CarouselFixture,
    tabStop: '[forCarouselIndicator]',
    markup: [
      {
        select: '[forCarousel]',
        attributes: { 'aria-roledescription': 'carousel', 'aria-label': 'Examples' },
      },
      { select: '[forCarouselPrevious]', pairs: { 'aria-controls': '[forCarouselViewport]' } },
      { select: '[forCarouselNext]', pairs: { 'aria-controls': '[forCarouselViewport]' } },
    ],
  },
  {
    component: CarouselAutoplayFixture,
    open: true,
    markup: [{ select: '[forCarousel]', attributes: { 'aria-roledescription': 'carousel' } }],
  },
  {
    component: SwitchFixture,
    markup: [
      {
        select: '[forSwitch]',
        attributes: { role: 'switch', 'aria-checked': 'false', 'data-state': 'unchecked' },
      },
    ],
  },
  {
    component: CheckboxFixture,
    markup: [
      { select: '[forCheckbox]', attributes: { role: 'checkbox', 'aria-checked': 'false' } },
      {
        select: '[forCheckboxIndicator]',
        attributes: { 'data-state': 'unchecked' },
        within: '[forCheckbox]',
      },
    ],
  },
  {
    component: TextareaFixture,
    noWiring: 'a native <textarea>; autosize writes inline style only',
    markup: [
      { select: '[forTextarea]', attributes: { 'data-autosize': '', 'data-overflowing': null } },
    ],
  },
  {
    component: SearchFixture,
    markup: [
      { select: '[forSearch]', attributes: { role: 'searchbox' } },
      {
        select: '[forSearchClear]',
        attributes: { 'aria-label': 'Clear search', hidden: '' },
      },
    ],
  },
  {
    component: ButtonFixture,
    markup: [
      { select: 'button[forButton]', attributes: { type: 'button' } },
      { select: 'div[forButton]', attributes: { role: 'button', tabindex: '0' } },
    ],
  },
  {
    component: RadioFixture,
    tabStop: '[forRadio]',
    markup: [
      { select: '[forRadioGroup]', attributes: { role: 'radiogroup' } },
      {
        select: '[forRadio]',
        attributes: { role: 'radio', 'aria-checked': 'false', tabindex: '0' },
      },
      {
        select: '[forRadioIndicator]',
        attributes: { 'data-state': 'unchecked', 'data-orientation': 'vertical' },
      },
    ],
  },
  {
    component: TooltipFixture,
    markup: [
      { select: '[forTooltipTrigger]', attributes: { 'aria-describedby': null } },
      { select: '[forTooltipContent]', attributes: { role: 'tooltip', 'data-state': 'closed' } },
    ],
  },
  {
    component: TooltipOpenFixture,
    open: true,
    markup: [
      {
        select: '[forTooltipTrigger]',
        pairs: { 'aria-describedby': '[forTooltipContent]' },
      },
      { select: '[forTooltipContent]', attributes: { role: 'tooltip', 'data-state': 'open' } },
    ],
  },
  { component: DialogFixture, noWiring: 'mounts nothing while closed' },
  {
    component: AvatarFixture,
    noWiring: 'load state is `data-status`; the <img> carries the semantics',
    markup: [{ select: '[forAvatarImage]', present: ['data-status'] }],
  },
  {
    component: ScrollAreaFixture,
    head: ['style#for-scroll-area-hide-native[id]'],
    markup: [
      { select: '[forScrollArea]', attributes: { 'data-type': 'hover' } },
      {
        select: '[forScrollAreaViewport]',
        attributes: { tabindex: '0', 'data-for-scroll-area-viewport': '' },
      },
      {
        select: '[forScrollAreaScrollbar]',
        attributes: { 'data-orientation': 'vertical', 'data-state': 'hidden', hidden: '' },
      },
      {
        select: '[forScrollAreaThumb]',
        attributes: { 'data-orientation': 'vertical', 'data-state': 'hidden' },
      },
      { select: '[forScrollAreaCorner]', attributes: { hidden: '' } },
    ],
  },
  {
    component: PopoverOpenFixture,
    open: true,
    markup: [
      {
        select: '[forPopoverTrigger]',
        attributes: { 'aria-haspopup': 'dialog', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forPopoverContent]' },
      },
      {
        select: '[forPopoverContent]',
        attributes: { role: 'dialog', 'data-state': 'open' },
        pairs: { 'aria-labelledby': '[forPopoverTitle]' },
      },
    ],
  },
  {
    component: DialogOpenFixture,
    open: true,
    markup: [
      {
        select: '[forDialog]',
        attributes: { role: 'dialog', 'aria-modal': 'true', 'data-state': 'open' },
        pairs: { 'aria-labelledby': '[forDialogTitle]' },
      },
    ],
  },
  {
    component: DialogContainedFixture,
    open: true,
    markup: [
      {
        select: '[forDialog]',
        attributes: { role: 'dialog', 'aria-modal': null },
        pairs: { 'aria-labelledby': '[forDialogTitle]' },
      },
    ],
  },
  {
    component: DialogContainedModalFixture,
    open: true,
    markup: [
      {
        select: '[forDialog]',
        attributes: { role: 'dialog', 'aria-modal': 'true' },
        pairs: { 'aria-labelledby': '[forDialogTitle]' },
        within: 'section',
      },
    ],
  },
  {
    component: DrawerOpenFixture,
    open: true,
    markup: [
      {
        select: '[forDrawer]',
        attributes: { role: 'dialog', 'aria-modal': 'true', 'data-state': 'open' },
        pairs: { 'aria-labelledby': '[forDrawerTitle]' },
      },
    ],
  },
  {
    component: DrawerContainedFixture,
    open: true,
    markup: [
      {
        select: '[forDrawer]',
        attributes: { role: 'dialog', 'aria-modal': null },
        pairs: { 'aria-labelledby': '[forDrawerTitle]' },
      },
    ],
  },
  {
    component: DrawerContainedModalFixture,
    open: true,
    markup: [
      {
        select: '[forDrawer]',
        attributes: { role: 'dialog', 'aria-modal': 'true' },
        pairs: { 'aria-labelledby': '[forDrawerTitle]' },
        within: 'section',
      },
    ],
  },
  {
    component: DrawerWrapperOpenFixture,
    open: true,
    markup: [
      { select: '[forDrawerWrapper]', attributes: { 'data-state': 'idle' } },
      {
        select: '[forDrawer]',
        attributes: { role: 'dialog', 'aria-modal': 'true', 'data-state': 'open' },
        pairs: { 'aria-labelledby': '[forDrawerTitle]' },
        within: '[forDrawerWrapper]',
      },
    ],
  },
  {
    component: OverlayManagersOpenFixture,
    open: true,
    noWiring:
      'opens a dialog and a drawer through their managers, whose outlet renders outside the fixture host',
  },
  {
    component: ToastFixture,
    open: true,
    markup: [
      { select: 'for-toast-viewport', attributes: { role: 'region', tabindex: '-1' } },
      {
        select: '[forToast]',
        attributes: { role: 'status', 'data-state': 'open' },
        pairs: { 'aria-labelledby': '[forToastTitle]' },
      },
    ],
  },
  {
    component: SelectOpenFixture,
    open: true,
    markup: [
      {
        select: '[forSelectTrigger]',
        attributes: { role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forSelectContent]' },
      },
      {
        select: '[forSelectContent]',
        attributes: { role: 'listbox' },
        pairs: { 'aria-labelledby': '[forSelectTrigger]' },
      },
      { select: '[forSelectOption]', attributes: { role: 'option', 'aria-selected': 'true' } },
    ],
  },
  {
    component: SelectVirtualizedOpenFixture,
    open: true,
    markup: [
      {
        select: '[forSelectTrigger]',
        pairs: { 'aria-controls': '[forSelectContent]' },
      },
      {
        select: '[forSelectContent]',
        attributes: { role: 'listbox' },
        pairs: { 'aria-labelledby': '[forSelectTrigger]' },
      },
      { select: '[forSelectOption]', attributes: { role: 'option', 'aria-setsize': '3' } },
    ],
  },
  {
    component: ComboboxOpenFixture,
    open: true,
    markup: [
      {
        select: '[forComboboxInput]',
        attributes: { role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'true' },
        pairs: {
          'aria-controls': '[forComboboxList]',
          'aria-activedescendant': '[forComboboxOption]',
        },
      },
      {
        select: '[forComboboxToggle]',
        attributes: { tabindex: '-1', 'aria-label': 'Show options', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forComboboxList]' },
      },
      { select: '[forComboboxContent]', attributes: { role: null } },
      {
        select: '[forComboboxList]',
        attributes: { role: 'listbox' },
        pairs: { 'aria-labelledby': '[forComboboxInput]' },
      },
      { select: '[forComboboxAction]', attributes: { role: 'button' } },
      { select: '[forComboboxOption]', attributes: { role: 'option' } },
    ],
  },
  {
    component: NavigationMenuOpenFixture,
    open: true,
    markup: [
      {
        select: '[forNavigationMenuTrigger]',
        attributes: { 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forNavigationMenuContent]' },
      },
      {
        select: '[forNavigationMenuContent]',
        attributes: { 'data-state': 'open', role: null, 'aria-labelledby': null },
        present: ['id'],
      },
    ],
  },
  {
    component: NavigationMenuViewportOpenFixture,
    open: true,
    markup: [
      {
        select: '[forNavigationMenuViewport]',
        attributes: { 'aria-hidden': 'false', 'data-state': 'open' },
      },
      {
        select: '[forNavigationMenuContent]',
        within: '[forNavigationMenuItem]',
        attributes: { 'aria-labelledby': null },
      },
      {
        select: '[forNavigationMenuTrigger]',
        pairs: { 'aria-controls': '[forNavigationMenuContent]' },
      },
    ],
  },
  {
    component: MenubarOpenFixture,
    tabStop: '[forMenubarTrigger]',
    open: true,
    markup: [
      {
        select: '[forMenubarTrigger]',
        attributes: { role: 'menuitem', 'aria-haspopup': 'menu', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forMenuContent]' },
      },
      {
        select: '[forMenuContent]',
        attributes: { role: 'menu' },
        pairs: { 'aria-labelledby': '[forMenubarTrigger]' },
      },
      { select: '[forMenuItem]', attributes: { role: 'menuitem' } },
    ],
  },
  {
    component: OtpInputFixture,
    markup: [
      {
        select: '[forOtpInput]',
        attributes: { role: 'group', 'data-complete': null, 'aria-label': null },
      },
      { select: '[forOtpInputSlot]', attributes: { 'data-empty': '', 'data-active': null } },
    ],
  },
  {
    component: TreeFixture,
    tabStop: '[forTreeItem]',
    markup: [
      { select: '[forTree]', attributes: { role: 'tree' } },
      {
        select: '[forTreeItem]',
        attributes: {
          role: 'treeitem',
          'aria-level': '1',
          'aria-posinset': '1',
          'aria-setsize': '1',
          tabindex: '0',
        },
        present: ['id'],
      },
      {
        select: '[forTreeGroup] [forTreeItem]',
        attributes: {
          role: 'treeitem',
          'aria-level': '2',
          'aria-posinset': '1',
          'aria-setsize': '1',
          tabindex: '-1',
        },
        present: ['id'],
      },
    ],
  },
  {
    component: TreeCheckboxFixture,
    tabStop: '[forTreeItem]',
    markup: [
      {
        select: '[forTree]',
        attributes: { role: 'tree', 'aria-label': 'Categories', 'aria-orientation': 'vertical' },
      },
      {
        select: '[forTreeItem]',
        attributes: {
          role: 'treeitem',
          'aria-level': '1',
          'aria-posinset': '1',
          'aria-setsize': '2',
          'aria-checked': 'false',
          'data-checked': 'false',
        },
        present: ['id'],
      },
      {
        select: '[forTreeItemCheckbox]',
        attributes: { 'aria-hidden': 'true', 'data-state': 'unchecked' },
      },
      {
        select: '[forTreeItemCheckboxIndicator]',
        attributes: { 'data-state': 'unchecked', hidden: '' },
      },
    ],
  },
  {
    component: TreeCascadeFixture,
    tabStop: '[forTreeItem]',
    markup: [
      { select: '[forTree]', attributes: { role: 'tree', 'aria-label': 'Groups' } },
      {
        select: '[forTreeItem]',
        attributes: {
          role: 'treeitem',
          'aria-level': '1',
          'aria-posinset': '1',
          'aria-setsize': '2',
          'aria-checked': 'false',
          'data-checked': 'false',
        },
        present: ['id'],
      },
      {
        select: '[forTreeItemCheckbox]',
        attributes: { 'aria-hidden': 'true', 'data-state': 'unchecked' },
      },
    ],
  },
  {
    component: TreeVirtualizedFixture,
    tabStop: '[forTree], [forTreeItem]',
    markup: [
      {
        select: '[forTree]',
        attributes: {
          role: 'tree',
          'aria-label': 'Virtualized',
          tabindex: '0',
          'aria-activedescendant': null,
        },
      },
      {
        select: '[forTreeItem]',
        attributes: {
          role: 'treeitem',
          'aria-level': '1',
          'aria-setsize': '3',
          'aria-posinset': '1',
          'aria-selected': 'false',
        },
        present: ['id'],
      },
    ],
  },
  {
    component: TreeNodeDragFixture,
    tabStop: '[forTreeItem]',
    markup: [
      { select: '[forTree]', attributes: { role: 'tree', 'aria-label': 'Files' } },
      {
        select: '[forTreeItem]',
        attributes: {
          role: 'treeitem',
          'aria-level': '1',
          'aria-posinset': '1',
          'aria-setsize': '1',
          'aria-expanded': 'false',
          'data-state': 'closed',
        },
        present: ['id'],
      },
      { select: '[forTreeGroup]', attributes: { role: 'group' } },
      {
        select: '[forTreeGroup] [forTreeItem]',
        attributes: {
          role: 'treeitem',
          'aria-level': '2',
          'aria-posinset': '1',
          'aria-setsize': '1',
        },
        present: ['id'],
      },
      { select: '[forTreeNodeDragHandle]' },
    ],
  },
  {
    component: CalendarFixture,
    tabStop: '[forCalendarCell]',
    markup: [{ select: '[forCalendarGrid]', pairs: { 'aria-labelledby': '[forCalendarHeading]' } }],
  },
  {
    component: CalendarHeadinglessFixture,
    tabStop: '[forCalendarCell]',
    markup: [
      { select: '[forCalendarGrid]', attributes: { role: 'grid', 'aria-labelledby': null } },
    ],
  },
  {
    component: CalendarDropdownsFixture,
    tabStop: '[forCalendarCell]',
    markup: [
      { select: '[forCalendar]', attributes: { 'data-view': 'day' } },
      {
        select: '[forCalendarGrid]',
        attributes: { role: 'grid' },
        pairs: { 'aria-labelledby': '[forCalendarHeading]' },
      },
      {
        select: '[forCalendarCell]',
        attributes: { role: 'gridcell', 'aria-selected': 'false' },
        present: ['aria-label'],
      },
    ],
  },
  {
    component: CalendarSelectDirectivesFixture,
    tabStop: '[forCalendarCell]',
    markup: [
      { select: '[forCalendar]', attributes: { 'data-view': 'day' } },
      {
        select: '[forCalendarGrid]',
        attributes: { role: 'grid' },
        pairs: { 'aria-labelledby': '[forCalendarHeading]' },
      },
      {
        select: '[forCalendarCell]',
        attributes: { role: 'gridcell', 'aria-selected': 'false' },
        present: ['aria-label'],
      },
    ],
  },
  {
    component: CalendarMonthViewFixture,
    tabStop: '[forCalendarMonthCell]',
    markup: [
      { select: '[forCalendar]', attributes: { 'data-view': 'month' } },
      {
        select: '[forCalendarMonthGrid]',
        attributes: { role: 'grid', 'data-view': 'month' },
        pairs: { 'aria-labelledby': '[forCalendarHeading]' },
      },
      {
        select: '[forCalendarMonthCell]',
        attributes: { role: 'gridcell', 'aria-selected': 'false' },
      },
    ],
  },
  {
    component: CalendarYearViewFixture,
    tabStop: '[forCalendarYearCell]',
    markup: [
      { select: '[forCalendar]', attributes: { 'data-view': 'year' } },
      {
        select: '[forCalendarYearGrid]',
        attributes: { role: 'grid', 'data-view': 'year' },
        pairs: { 'aria-labelledby': '[forCalendarHeading]' },
      },
      {
        select: '[forCalendarYearCell]',
        attributes: { role: 'gridcell', 'aria-selected': 'false' },
      },
    ],
  },
  {
    component: DateFieldFixture,
    tabStop: '[forDateFieldSegment]',
    markup: [
      {
        select: '[forDateField]',
        attributes: { role: 'group', 'aria-label': 'Date', 'data-empty': '' },
      },
      {
        select: '[forDateFieldSegment]',
        attributes: {
          role: 'spinbutton',
          'aria-valuetext': 'Empty',
          'aria-valuenow': null,
          'data-placeholder': '',
        },
        present: ['aria-label', 'aria-valuemin', 'aria-valuemax'],
      },
      { select: '[forDateFieldLiteral]', attributes: { 'aria-hidden': 'true' } },
    ],
  },
  {
    component: TimeFieldFixture,
    tabStop: '[forTimeFieldSegment]',
    markup: [
      {
        select: '[forTimeField]',
        attributes: { role: 'group', 'aria-label': 'Time', 'data-empty': '' },
      },
      {
        select: '[forTimeFieldSegment]',
        attributes: { role: 'spinbutton', 'aria-valuenow': null, 'data-placeholder': '' },
        present: ['aria-label', 'aria-valuemin', 'aria-valuemax'],
      },
      { select: '[forTimeFieldLiteral]', attributes: { 'aria-hidden': 'true' } },
    ],
  },
  {
    component: DateRangeFieldFixture,
    tabStop: [
      '[forDateRangeFieldStart] [forDateRangeFieldSegment]',
      '[forDateRangeFieldEnd] [forDateRangeFieldSegment]',
    ],
    markup: [
      {
        select: '[forDateRangeField]',
        attributes: { role: 'group', 'aria-label': 'Stay', 'data-empty': '' },
      },
      {
        select: '[forDateRangeFieldStart]',
        attributes: { role: 'group', 'aria-label': 'Start date' },
      },
      { select: '[forDateRangeFieldEnd]', attributes: { role: 'group', 'aria-label': 'End date' } },
      {
        select: '[forDateRangeFieldSegment]',
        attributes: {
          role: 'spinbutton',
          'aria-valuetext': 'Empty',
          'aria-valuenow': null,
          'data-placeholder': '',
        },
        present: ['aria-label', 'aria-valuemin', 'aria-valuemax'],
      },
      { select: '[forDateRangeFieldLiteral]', attributes: { 'aria-hidden': 'true' } },
    ],
  },
  {
    component: TimeRangeFieldFixture,
    tabStop: [
      '[forTimeRangeFieldStart] [forTimeRangeFieldSegment]',
      '[forTimeRangeFieldEnd] [forTimeRangeFieldSegment]',
    ],
    markup: [
      {
        select: '[forTimeRangeField]',
        attributes: { role: 'group', 'aria-label': 'Opening hours', 'data-empty': '' },
      },
      {
        select: '[forTimeRangeFieldStart]',
        attributes: { role: 'group', 'aria-label': 'Start time' },
      },
      { select: '[forTimeRangeFieldEnd]', attributes: { role: 'group', 'aria-label': 'End time' } },
      {
        select: '[forTimeRangeFieldSegment]',
        attributes: { role: 'spinbutton', 'aria-valuenow': null, 'data-placeholder': '' },
        present: ['aria-label', 'aria-valuemin', 'aria-valuemax'],
      },
      { select: '[forTimeRangeFieldLiteral]', attributes: { 'aria-hidden': 'true' } },
    ],
  },
  {
    component: DatePickerFixture,
    markup: [
      {
        select: '[forDatePickerTrigger]',
        attributes: {
          role: 'combobox',
          'aria-haspopup': 'dialog',
          'aria-expanded': 'false',
          'aria-controls': null,
        },
        within: '[forDatePickerAnchor]',
      },
    ],
  },
  {
    component: DateRangePickerOpenFixture,
    open: true,
    tabStop: '[forCalendarCell]',
    markup: [
      {
        select: '[forDatePickerTrigger]',
        attributes: { role: 'combobox', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forDatePickerContent]' },
      },
      { select: '[forDatePickerContent]', attributes: { role: 'dialog' } },
      { select: '[forCalendarGrid]', pairs: { 'aria-labelledby': '[forCalendarHeading]' } },
    ],
  },
  {
    component: TimePickerOpenFixture,
    open: true,
    markup: [
      {
        select: '[forTimePickerTrigger]',
        attributes: { role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forTimePickerContent]' },
        within: '[forTimePickerAnchor]',
      },
      {
        select: '[forTimePickerContent]',
        attributes: { role: 'listbox' },
        pairs: { 'aria-labelledby': '[forTimePickerTrigger]' },
      },
      { select: '[forTimePickerOption]', attributes: { role: 'option' } },
    ],
  },
  {
    component: DragDropFixture,
    tabStop: [
      '[forDropList]:first-of-type [forDraggable]',
      '[forDropList]:last-of-type [forDraggable]',
    ],
    markup: [
      { select: '[forDropList]', attributes: { 'data-orientation': 'vertical' } },
      {
        select: '[forDraggable]',
        attributes: { 'aria-roledescription': 'sortable', tabindex: '0' },
      },
      { select: '[forDragHandle]', attributes: { 'data-drag-handle': '' } },
    ],
  },
  {
    component: FreeDragFixture,
    noWiring: 'free repositioning is pointer-only; the moved element keeps its own semantics',
    markup: [
      {
        select: '[forFreeDrag]',
        attributes: { role: null, 'aria-roledescription': null, tabindex: null },
      },
      { select: '[forDragHandle]', attributes: { 'data-drag-handle': '' } },
    ],
  },
  {
    component: DropdownMenuOpenFixture,
    open: true,
    markup: [
      {
        select: '[forDropdownMenuTrigger]',
        attributes: { 'aria-haspopup': 'menu', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forMenuContent]' },
      },
      {
        select: '[forMenuContent]',
        attributes: { role: 'menu' },
        pairs: { 'aria-labelledby': '[forDropdownMenuTrigger]' },
      },
    ],
  },
  {
    component: MenuSubOpenFixture,
    open: true,
    markup: [
      { select: '[forDropdownMenuTrigger]', pairs: { 'aria-controls': '[forMenuContent]' } },
      {
        select: '[forMenuContent]',
        attributes: { role: 'menu' },
        pairs: { 'aria-labelledby': '[forDropdownMenuTrigger]' },
      },
      {
        select: '[forMenuSubTrigger]',
        attributes: { role: 'menuitem', 'aria-haspopup': 'menu', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forMenuSubContent]' },
      },
      {
        select: '[forMenuSubContent]',
        attributes: { role: 'menu', 'data-state': 'open' },
        pairs: { 'aria-labelledby': '[forMenuSubTrigger]' },
      },
    ],
  },
  {
    component: ContextMenuOpenFixture,
    open: true,
    markup: [{ select: '[forMenuContent]', attributes: { role: 'menu' } }],
  },
  {
    component: MenuMultiOpenerOpenFixture,
    open: true,
    markup: [
      { select: '[forMenuContent]', attributes: { role: 'menu', 'aria-label': 'Row actions' } },
      { select: '[data-opener="kebab"]', pairs: { 'aria-controls': '[forMenuContent]' } },
    ],
  },
  {
    component: HoverCardOpenFixture,
    open: true,
    markup: [{ select: '[forHoverCardContent]', attributes: { 'data-state': 'open' } }],
  },
  {
    component: ListboxFixture,
    tabStop: '[forListboxOption]',
    markup: [
      { select: '[forListbox]', attributes: { role: 'listbox', 'aria-label': 'Fruit' } },
      {
        select: '[forListboxOption]',
        attributes: { role: 'option', 'aria-selected': 'false' },
        present: ['id'],
      },
    ],
  },
  {
    component: ListboxControllerFixture,
    noTabStop:
      'the controlling input keeps DOM focus and drives the options through aria-activedescendant',
    markup: [
      {
        select: 'input',
        attributes: { role: 'combobox', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forListbox]' },
      },
      { select: '[forListbox]', attributes: { role: 'listbox' } },
    ],
  },
  {
    component: ListboxVirtualizedFixture,
    tabStop: '[forListbox], [forListboxOption]',
    markup: [
      { select: '[forListbox]', attributes: { role: 'listbox' } },
      { select: '[forListboxOption]', attributes: { role: 'option', 'aria-setsize': '3' } },
    ],
  },
  {
    component: ListboxReorderFixture,
    tabStop: '[forListboxOption]',
    markup: [
      {
        select: '[forListbox]',
        attributes: {
          role: 'listbox',
          'aria-label': 'Tags',
          'aria-multiselectable': 'true',
          'aria-orientation': 'vertical',
        },
      },
      {
        select: '[forListboxOption]',
        attributes: { role: 'option', 'aria-selected': 'false', 'data-state': 'unchecked' },
        present: ['id'],
      },
    ],
  },
  {
    component: SliderFixture,
    markup: [
      {
        select: '[forSliderThumb]',
        attributes: { role: 'slider', 'aria-label': 'Volume' },
        present: ['aria-valuenow', 'aria-valuemin', 'aria-valuemax'],
      },
    ],
  },
  {
    component: PaneResizerFixture,
    markup: [
      {
        select: '[forPaneResizer]',
        attributes: {
          role: 'separator',
          'aria-orientation': 'vertical',
          'aria-valuemin': '0',
          'aria-valuemax': '100',
          'aria-valuenow': '50',
          'data-orientation': 'vertical',
          tabindex: '0',
        },
      },
    ],
  },
  {
    component: NumberInputFixture,
    markup: [{ select: '[forNumberInput]', attributes: { role: 'spinbutton' } }],
  },
  {
    component: ToolbarFixture,
    tabStop: '[forToolbarButton], [forToolbarLink]',
    markup: [{ select: '[forToolbar]', attributes: { role: 'toolbar' } }],
  },
  {
    component: PaginationFixture,
    markup: [
      {
        select: '[forPagination]',
        attributes: { role: 'navigation', 'aria-label': 'Pagination' },
      },
    ],
  },
  {
    component: BreadcrumbsFixture,
    markup: [
      {
        select: '[forBreadcrumbs]',
        attributes: { role: 'navigation', 'aria-label': 'Breadcrumb' },
      },
    ],
  },
  {
    component: MeterFixture,
    markup: [
      {
        select: '[forMeter]',
        attributes: {
          role: 'meter',
          'aria-valuemin': '0',
          'aria-valuemax': '100',
          'aria-valuenow': '40',
        },
      },
    ],
  },
  {
    component: ProgressFixture,
    markup: [
      {
        select: '[forProgress]',
        attributes: {
          role: 'progressbar',
          'aria-valuemin': '0',
          'aria-valuemax': '100',
          'aria-valuenow': '40',
        },
      },
    ],
  },
  {
    component: ToggleFixture,
    markup: [{ select: '[forToggle]', attributes: { 'aria-pressed': 'false' } }],
  },
  {
    component: ToggleGroupFixture,
    tabStop: '[forToggleGroupItem]',
    markup: [{ select: '[forToggleGroup]', attributes: { role: 'group' } }],
  },
  {
    component: PreselectedToggleGroupFixture,
    tabStop: '[forToggleGroupItem]',
    markup: [
      {
        select: '[forToggleGroupItem][data-option="center"]',
        attributes: { 'aria-pressed': 'true', tabindex: '0' },
      },
    ],
  },
  {
    component: SeparatorFixture,
    markup: [{ select: '[forSeparator]', attributes: { role: 'separator' } }],
  },
  { component: AspectRatioFixture, noWiring: 'the ratio is inline style only' },
  {
    component: FileUploadFixture,
    markup: [
      { select: 'input[forFileUploadInput]', attributes: { type: 'file' } },
      { select: '[forFileUploadTrigger]', attributes: { type: 'button' } },
    ],
  },
  { component: VirtualizerFixture, noWiring: 'the sizer is inline style only' },
  { component: VirtualViewportFixture, noWiring: 'the sizer is inline style only' },
  { component: VirtualReorderFixture, noWiring: 'the sizer is inline style only' },
  { component: BreakpointsFixture, noWiring: 'a composable with no host of its own' },
  { component: VisuallyHiddenFixture, noWiring: 'the clip is inline style only' },
  {
    component: FieldFixture,
    unpairedReferences: {
      'aria-describedby':
        'composes the description and the error id, asserted by the hand-written substring case',
    },
    markup: [
      { select: '[forLabel]', present: ['id'], pairs: { for: '[forFieldControl]' } },
      {
        select: '[forFieldControl]',
        pairs: { 'aria-labelledby': '[forLabel]', 'aria-errormessage': '[forFieldError]' },
      },
    ],
  },
  {
    component: FieldsetFixture,
    markup: [
      { select: '[forLabel]', pairs: { for: '[forFieldControl]' } },
      { select: '[forFieldControl]', pairs: { 'aria-labelledby': '[forLabel]' } },
    ],
  },
  {
    component: TooltipArrowOpenFixture,
    open: true,
    markup: [
      { select: '[forTooltipTrigger]', pairs: { 'aria-describedby': '[forTooltipContent]' } },
      {
        select: '[forTooltipArrow]',
        attributes: { 'aria-hidden': 'true', 'data-tooltip-arrow': '' },
        within: '[forTooltipContent]',
      },
    ],
  },
  {
    component: HoverCardArrowOpenFixture,
    open: true,
    markup: [
      {
        select: '[forHoverCardArrow]',
        attributes: { 'aria-hidden': 'true', 'data-hover-card-arrow': '' },
        within: '[forHoverCardContent]',
      },
    ],
  },
  {
    component: PopoverAnatomyOpenFixture,
    open: true,
    markup: [
      {
        select: '[forPopoverTrigger]',
        attributes: { 'aria-haspopup': 'dialog', 'aria-expanded': 'true' },
        pairs: { 'aria-controls': '[forPopoverContent]' },
        within: '[forPopoverAnchor]',
      },
      {
        select: '[forPopoverContent]',
        attributes: { role: 'dialog', 'data-state': 'open' },
        pairs: {
          'aria-labelledby': '[forPopoverTitle]',
          'aria-describedby': '[forPopoverDescription]',
        },
      },
      { select: '[forPopoverClose]', attributes: { type: 'button' } },
      {
        select: '[forPopoverArrow]',
        attributes: { 'aria-hidden': 'true', 'data-popover-arrow': '' },
      },
    ],
  },
  {
    component: DialogTriggerOpenFixture,
    open: true,
    markup: [
      {
        select: '[forDialogTrigger]',
        attributes: {
          type: 'button',
          'aria-haspopup': 'dialog',
          'aria-expanded': 'true',
          'data-state': 'open',
        },
        pairs: { 'aria-controls': '[forDialog]' },
      },
      {
        select: '[forDialog]',
        attributes: { role: 'dialog', 'aria-modal': 'true' },
        pairs: {
          'aria-labelledby': '[forDialogTitle]',
          'aria-describedby': '[forDialogDescription]',
        },
      },
      { select: '[forDialogClose]', attributes: { type: 'button', 'data-state': 'open' } },
    ],
  },
  {
    component: DrawerTriggerOpenFixture,
    open: true,
    markup: [
      {
        select: '[forDrawerTrigger]',
        attributes: {
          type: 'button',
          'aria-haspopup': 'dialog',
          'aria-expanded': 'true',
          'data-state': 'open',
        },
        pairs: { 'aria-controls': '[forDrawer]' },
      },
      {
        select: '[forDrawer]',
        attributes: { role: 'dialog', 'aria-modal': 'true' },
        pairs: {
          'aria-labelledby': '[forDrawerTitle]',
          'aria-describedby': '[forDrawerDescription]',
        },
      },
      {
        select: '[forDrawerHandle]',
        attributes: { 'aria-hidden': 'true', 'data-for-drawer-handle': '' },
      },
      { select: '[forDrawerClose]', attributes: { type: 'button', 'data-state': 'open' } },
    ],
  },
  {
    component: SelectGroupedOpenFixture,
    open: true,
    markup: [
      {
        select: '[forSelectTrigger]',
        pairs: { 'aria-controls': '[forSelectContent]' },
        within: '[forSelectAnchor]',
      },
      {
        select: '[forSelectContent]',
        attributes: { role: 'listbox' },
        pairs: { 'aria-labelledby': '[forSelectTrigger]' },
      },
      {
        select: '[forSelectGroup]',
        attributes: { role: 'group' },
        pairs: { 'aria-labelledby': '[forSelectGroupLabel]' },
      },
      {
        select: '[forSelectIndicator]',
        attributes: { 'aria-hidden': 'true', 'data-state': 'checked', hidden: null },
      },
      {
        select: '[forSelectSeparator]',
        attributes: { role: 'none', 'data-orientation': 'horizontal' },
      },
    ],
  },
  {
    component: ComboboxPickerOpenFixture,
    open: true,
    markup: [
      {
        select: '[forComboboxTrigger]',
        attributes: {
          role: 'combobox',
          'aria-haspopup': 'dialog',
          'aria-expanded': 'true',
          'data-state': 'open',
        },
        pairs: {
          'aria-controls': '[forComboboxContent]',
          'aria-labelledby': '#ssr-picker-label',
        },
        within: '[forComboboxAnchor]',
      },
      {
        select: '[forComboboxContent]',
        attributes: { role: 'dialog' },
        pairs: { 'aria-labelledby': '#ssr-picker-label' },
      },
      {
        select: '[forComboboxInput]',
        pairs: {
          'aria-controls': '[forComboboxList]',
          'aria-activedescendant': '[forComboboxOption]',
        },
      },
      {
        select: '[forComboboxList]',
        attributes: { role: 'listbox', 'aria-label': 'Search countries' },
      },
      {
        select: '[forComboboxGroup]',
        attributes: { role: 'group' },
        pairs: { 'aria-labelledby': '[forComboboxGroupLabel]' },
      },
      {
        select: '[forComboboxIndicator]',
        attributes: { 'aria-hidden': 'true', 'data-state': 'checked', hidden: null },
      },
      {
        select: '[forComboboxSeparator]',
        attributes: { role: 'none', 'data-orientation': 'horizontal' },
      },
      { select: '[forComboboxEmpty]', attributes: { hidden: '' } },
      { select: '[forComboboxStatus]', attributes: { role: 'status' } },
    ],
  },
  {
    component: ComboboxChipsOpenFixture,
    open: true,
    markup: [
      {
        select: '[forComboboxChips]',
        attributes: { role: 'group', 'aria-label': 'Selected items' },
      },
      {
        select: '[forComboboxChip]',
        attributes: { 'data-value': 'a', tabindex: '-1' },
        within: '[forComboboxChips]',
      },
      {
        select: '[forComboboxChipRemove]',
        attributes: { type: 'button', tabindex: '-1', 'aria-label': 'Remove Alpha' },
      },
      {
        select: '[forComboboxClear]',
        attributes: { 'aria-label': 'Clear', tabindex: '-1', hidden: null },
      },
      {
        select: '[forComboboxInput]',
        pairs: {
          'aria-controls': '[forComboboxContent]',
          'aria-activedescendant': '[forComboboxOption]',
        },
      },
      {
        select: '[forComboboxContent]',
        attributes: { role: 'listbox', 'aria-multiselectable': 'true', 'aria-label': 'Tags' },
      },
    ],
  },
  {
    component: ComboboxVirtualizedOpenFixture,
    open: true,
    markup: [
      {
        select: '[forComboboxInput]',
        pairs: {
          'aria-controls': '[forComboboxContent]',
          'aria-activedescendant': '[forComboboxOption]',
        },
      },
      {
        select: '[forComboboxContent]',
        attributes: { role: 'listbox', 'aria-label': 'Letters' },
      },
      {
        select: '[forComboboxOption]',
        attributes: { role: 'option', 'aria-posinset': '1', 'aria-setsize': '3' },
      },
    ],
  },
  {
    component: ListboxGroupedFixture,
    tabStop: '[forListboxOption]',
    markup: [
      { select: '[forListbox]', attributes: { role: 'listbox' } },
      {
        select: '[forListboxGroup]',
        attributes: { role: 'group' },
        pairs: { 'aria-labelledby': '[forListboxGroupLabel]' },
      },
      {
        select: '[forListboxOptionCheckbox]',
        attributes: {
          'aria-hidden': 'true',
          'data-state': 'unchecked',
          hidden: null,
          tabindex: null,
        },
      },
      {
        select: '[forListboxOptionIndicator]',
        attributes: { 'aria-hidden': 'true', 'data-state': 'unchecked', hidden: '' },
      },
    ],
  },
  {
    component: MenuCheckableOpenFixture,
    open: true,
    markup: [
      { select: '[forDropdownMenuTrigger]', pairs: { 'aria-controls': '[forMenuContent]' } },
      {
        select: '[forMenuContent]',
        attributes: { role: 'menu' },
        pairs: { 'aria-labelledby': '[forDropdownMenuTrigger]' },
      },
      {
        select: '[forMenuGroup]',
        attributes: { role: 'group' },
        pairs: { 'aria-labelledby': '[forMenuGroup] [forMenuGroupLabel]' },
      },
      {
        select: '[forMenuCheckboxItem]',
        attributes: { role: 'menuitemcheckbox', 'aria-checked': 'true', 'data-state': 'checked' },
      },
      {
        select: '[forMenuItemIndicator]',
        attributes: { 'aria-hidden': 'true', 'data-state': 'checked', hidden: null },
      },
      {
        select: '[forMenuSeparator]',
        attributes: { role: 'separator', 'data-orientation': 'horizontal' },
      },
      {
        select: '[forMenuRadioGroup]',
        attributes: { role: 'group' },
        pairs: { 'aria-labelledby': '[forMenuRadioGroup] [forMenuGroupLabel]' },
      },
      {
        select: '[forMenuRadioItem]',
        attributes: { role: 'menuitemradio', 'aria-checked': 'true', 'data-state': 'checked' },
      },
      {
        select: '[forMenuRadioItem][value="date"]',
        attributes: { 'aria-checked': 'false', 'data-state': 'unchecked' },
      },
    ],
  },
  {
    component: CalendarNavigationFixture,
    tabStop: '[forCalendarCell]',
    markup: [
      { select: '[forCalendarGrid]', pairs: { 'aria-labelledby': '[forCalendarHeading]' } },
      { select: '[forCalendarGridHeader]', attributes: { role: 'rowgroup' } },
      {
        select: '[forCalendarPrevButton]',
        attributes: {
          type: 'button',
          'aria-label': 'Previous month',
          'aria-disabled': null,
          'data-disabled': null,
        },
      },
      {
        select: '[forCalendarNextButton]',
        attributes: {
          type: 'button',
          'aria-label': 'Next month',
          'aria-disabled': 'true',
          'data-disabled': '',
        },
      },
    ],
  },
  {
    component: InputFixture,
    markup: [
      {
        select: '[forInput]',
        attributes: {
          'aria-readonly': 'true',
          'aria-invalid': 'true',
          'aria-busy': 'true',
          'data-readonly': '',
        },
      },
    ],
  },
  {
    component: FieldBoundaryFixture,
    markup: [
      { select: '[forLabel]', pairs: { for: '[forFieldControl]' } },
      {
        select: '[forFieldControl]',
        pairs: { 'aria-labelledby': '[forLabel]' },
        within: '[forFieldAnchor]',
      },
      {
        select: '[forFieldBoundary] [forInput]',
        attributes: { id: null, 'aria-labelledby': null, 'aria-label': 'Picker search' },
      },
    ],
  },
  {
    component: TableSelectionFixture,
    tabStop: '[forTableHeaderCell], [forTableCell]',
    markup: [
      { select: '[forTable]', attributes: { role: 'grid', 'aria-multiselectable': 'true' } },
      {
        select: '[forTableSelectAll]',
        attributes: {
          role: 'checkbox',
          type: 'button',
          tabindex: '-1',
          'aria-checked': 'false',
          'aria-label': 'Select all rows',
          'data-state': 'unchecked',
        },
      },
      {
        select: '[forTableRowSelector]',
        attributes: {
          role: 'checkbox',
          tabindex: '-1',
          'aria-checked': 'false',
          'aria-label': 'Select Ada',
          'data-state': 'unchecked',
        },
      },
    ],
  },
];

/**
 * The subset of {@link SSR_FIXTURES} mounted in their open / active state. A
 * closed overlay proves nothing about the browser-only side effects, which is
 * why the position / `<body>` sweeps iterate this list rather than every
 * fixture. The listener / timer sweeps run over every fixture instead, since a
 * construction-time listener or timer does not wait for an open state.
 */
export const OPEN_STATE_FIXTURES: ReadonlyArray<Type<unknown>> = SSR_FIXTURES.filter(
  (fixture) => fixture.open,
).map((fixture) => fixture.component);
