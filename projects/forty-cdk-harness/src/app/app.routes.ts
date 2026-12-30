import type { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: '/dialog', pathMatch: 'full' },
  {
    path: 'dialog',
    loadComponent: () => import('./fixtures/dialog.fixture').then((m) => m.DialogFixture),
  },
  {
    path: 'dialog-shadow',
    loadComponent: () =>
      import('./fixtures/dialog-shadow.fixture').then((m) => m.DialogShadowFixture),
  },
  {
    path: 'dialog-large-table',
    loadComponent: () =>
      import('./fixtures/dialog-large-table.fixture').then((m) => m.DialogLargeTableFixture),
  },
  {
    path: 'dialog-programmatic',
    loadComponent: () =>
      import('./fixtures/dialog-programmatic.fixture').then((m) => m.DialogProgrammaticFixture),
  },
  {
    path: 'overlay-close-all',
    loadComponent: () =>
      import('./fixtures/overlay-close-all.fixture').then((m) => m.OverlayCloseAllFixture),
  },
  {
    path: 'focus-predicates',
    loadComponent: () =>
      import('./fixtures/focus-predicates.fixture').then((m) => m.FocusPredicatesFixture),
  },
  {
    path: 'dialog-swap',
    loadComponent: () => import('./fixtures/dialog-swap.fixture').then((m) => m.DialogSwapFixture),
  },
  {
    path: 'drawer-programmatic',
    loadComponent: () =>
      import('./fixtures/drawer-programmatic.fixture').then((m) => m.DrawerProgrammaticFixture),
  },
  {
    path: 'accordion',
    loadComponent: () => import('./fixtures/accordion.fixture').then((m) => m.AccordionFixture),
  },
  {
    path: 'drawer',
    loadComponent: () => import('./fixtures/drawer.fixture').then((m) => m.DrawerFixture),
  },
  {
    path: 'drawer-contained',
    loadComponent: () =>
      import('./fixtures/drawer-contained.fixture').then((m) => m.DrawerContainedFixture),
  },
  {
    path: 'disclosure',
    loadComponent: () => import('./fixtures/disclosure.fixture').then((m) => m.DisclosureFixture),
  },
  {
    path: 'button',
    loadComponent: () => import('./fixtures/button.fixture').then((m) => m.ButtonFixture),
  },
  {
    path: 'popover',
    loadComponent: () => import('./fixtures/popover.fixture').then((m) => m.PopoverFixture),
  },
  {
    path: 'popover-positioning',
    loadComponent: () =>
      import('./fixtures/popover-positioning.fixture').then((m) => m.PopoverPositioningFixture),
  },
  {
    path: 'popover-animation',
    loadComponent: () =>
      import('./fixtures/popover-animation.fixture').then((m) => m.PopoverAnimationFixture),
  },
  {
    path: 'radio-group',
    loadComponent: () => import('./fixtures/radio-group.fixture').then((m) => m.RadioGroupFixture),
  },
  {
    path: 'menu',
    loadComponent: () =>
      import('./fixtures/dropdown-menu.fixture').then((m) => m.DropdownMenuFixture),
  },
  {
    path: 'menu-base',
    loadComponent: () => import('./fixtures/menu-base.fixture').then((m) => m.MenuBaseFixture),
  },
  {
    path: 'menu-sub',
    loadComponent: () => import('./fixtures/menu-sub.fixture').then((m) => m.MenuSubFixture),
  },
  {
    path: 'menu-sub-corridor',
    loadComponent: () =>
      import('./fixtures/menu-sub-corridor.fixture').then((m) => m.MenuSubCorridorFixture),
  },
  {
    path: 'menu-shared-openers',
    loadComponent: () =>
      import('./fixtures/menu-shared-openers.fixture').then((m) => m.MenuSharedOpenersFixture),
  },
  {
    path: 'context-menu',
    loadComponent: () =>
      import('./fixtures/context-menu.fixture').then((m) => m.ContextMenuFixture),
  },
  {
    path: 'combobox',
    loadComponent: () => import('./fixtures/combobox.fixture').then((m) => m.ComboboxFixture),
  },
  {
    path: 'combobox-scroll',
    loadComponent: () =>
      import('./fixtures/combobox-scroll.fixture').then((m) => m.ComboboxScrollFixture),
  },
  {
    path: 'otp-input',
    loadComponent: () => import('./fixtures/otp-input.fixture').then((m) => m.OtpInputFixture),
  },
  {
    path: 'tooltip',
    loadComponent: () => import('./fixtures/tooltip.fixture').then((m) => m.TooltipFixture),
  },
  {
    path: 'tooltip-over-menu',
    loadComponent: () =>
      import('./fixtures/tooltip-over-menu.fixture').then((m) => m.TooltipOverMenuFixture),
  },
  {
    path: 'popover-with-tooltip',
    loadComponent: () =>
      import('./fixtures/popover-with-tooltip.fixture').then((m) => m.PopoverWithTooltipFixture),
  },
  {
    path: 'toolbar',
    loadComponent: () => import('./fixtures/toolbar.fixture').then((m) => m.ToolbarFixture),
  },
  {
    path: 'toggle-group',
    loadComponent: () =>
      import('./fixtures/toggle-group.fixture').then((m) => m.ToggleGroupFixture),
  },
  {
    path: 'hover-card',
    loadComponent: () => import('./fixtures/hover-card.fixture').then((m) => m.HoverCardFixture),
  },
  {
    path: 'select',
    loadComponent: () => import('./fixtures/select.fixture').then((m) => m.SelectFixture),
  },
  {
    path: 'field-anchor',
    loadComponent: () =>
      import('./fixtures/field-anchor.fixture').then((m) => m.FieldAnchorFixture),
  },
  {
    path: 'form-required',
    loadComponent: () =>
      import('./fixtures/form-required.fixture').then((m) => m.FormRequiredFixture),
  },
  {
    path: 'form-required-scroller',
    loadComponent: () =>
      import('./fixtures/form-required-scroller.fixture').then(
        (m) => m.FormRequiredScrollerFixture,
      ),
  },
  {
    path: 'form-touch-pointer',
    loadComponent: () =>
      import('./fixtures/form-touch-pointer.fixture').then((m) => m.FormTouchPointerFixture),
  },
  {
    path: 'listbox',
    loadComponent: () => import('./fixtures/listbox.fixture').then((m) => m.ListboxFixture),
  },
  {
    path: 'listbox-reorder',
    loadComponent: () =>
      import('./fixtures/listbox-reorder.fixture').then((m) => m.ListboxReorderFixture),
  },
  {
    path: 'menubar',
    loadComponent: () => import('./fixtures/menubar.fixture').then((m) => m.MenubarFixture),
  },
  {
    path: 'navigation-menu',
    loadComponent: () =>
      import('./fixtures/navigation-menu.fixture').then((m) => m.NavigationMenuFixture),
  },
  {
    path: 'nested',
    loadComponent: () => import('./fixtures/nested.fixture').then((m) => m.NestedFixture),
  },
  {
    path: 'overlay-inside-dialog',
    loadComponent: () =>
      import('./fixtures/overlay-inside-dialog.fixture').then((m) => m.OverlayInsideDialogFixture),
  },
  {
    path: 'pane-resizer',
    loadComponent: () =>
      import('./fixtures/pane-resizer.fixture').then((m) => m.PaneResizerFixture),
  },
  {
    path: 'slider',
    loadComponent: () => import('./fixtures/slider.fixture').then((m) => m.SliderFixture),
  },
  {
    path: 'scroll-area',
    loadComponent: () => import('./fixtures/scroll-area.fixture').then((m) => m.ScrollAreaFixture),
  },
  {
    path: 'textarea',
    loadComponent: () => import('./fixtures/textarea.fixture').then((m) => m.TextareaFixture),
  },
  {
    path: 'search',
    loadComponent: () => import('./fixtures/search.fixture').then((m) => m.SearchFixture),
  },
  {
    path: 'tabs',
    loadComponent: () => import('./fixtures/tabs.fixture').then((m) => m.TabsFixture),
  },
  {
    path: 'stepper',
    loadComponent: () => import('./fixtures/stepper.fixture').then((m) => m.StepperFixture),
  },
  {
    path: 'toast',
    loadComponent: () => import('./fixtures/toast.fixture').then((m) => m.ToastFixture),
  },
  {
    path: 'toast-over-dialog',
    loadComponent: () =>
      import('./fixtures/toast-over-dialog.fixture').then((m) => m.ToastOverDialogFixture),
  },
  {
    path: 'tree',
    loadComponent: () => import('./fixtures/tree.fixture').then((m) => m.TreeFixture),
  },
  {
    path: 'tree-drag-drop',
    loadComponent: () =>
      import('./fixtures/tree-drag-drop.fixture').then((m) => m.TreeDragDropFixture),
  },
  {
    path: 'carousel',
    loadComponent: () => import('./fixtures/carousel.fixture').then((m) => m.CarouselFixture),
  },
  {
    path: 'calendar',
    loadComponent: () => import('./fixtures/calendar.fixture').then((m) => m.CalendarFixture),
  },
  {
    path: 'date-field',
    loadComponent: () => import('./fixtures/date-field.fixture').then((m) => m.DateFieldFixture),
  },
  {
    path: 'date-picker',
    loadComponent: () => import('./fixtures/date-picker.fixture').then((m) => m.DatePickerFixture),
  },
  {
    path: 'date-range-field',
    loadComponent: () =>
      import('./fixtures/date-range-field.fixture').then((m) => m.DateRangeFieldFixture),
  },
  {
    path: 'time-field',
    loadComponent: () => import('./fixtures/time-field.fixture').then((m) => m.TimeFieldFixture),
  },
  {
    path: 'time-range-field',
    loadComponent: () =>
      import('./fixtures/time-range-field.fixture').then((m) => m.TimeRangeFieldFixture),
  },
  {
    path: 'date-time-picker',
    loadComponent: () =>
      import('./fixtures/date-time-picker.fixture').then((m) => m.DateTimePickerFixture),
  },
  {
    path: 'time-picker',
    loadComponent: () => import('./fixtures/time-picker.fixture').then((m) => m.TimePickerFixture),
  },
  {
    path: 'drag-drop',
    loadComponent: () => import('./fixtures/drag-drop.fixture').then((m) => m.DragDropFixture),
  },
  {
    path: 'drag-drop-native',
    loadComponent: () =>
      import('./fixtures/drag-drop-native.fixture').then((m) => m.DragDropNativeFixture),
  },
  {
    path: 'drag-drop-grid',
    loadComponent: () =>
      import('./fixtures/drag-drop-grid.fixture').then((m) => m.DragDropGridFixture),
  },
  {
    path: 'drag-drop-templates',
    loadComponent: () =>
      import('./fixtures/drag-drop-templates.fixture').then((m) => m.DragDropTemplatesFixture),
  },
  {
    path: 'drag-drop-scroll',
    loadComponent: () =>
      import('./fixtures/drag-drop-scroll.fixture').then((m) => m.DragDropScrollFixture),
  },
  {
    path: 'drag-drop-stacked',
    loadComponent: () =>
      import('./fixtures/drag-drop-stacked.fixture').then((m) => m.DragDropStackedFixture),
  },
  {
    path: 'drag-drop-animate',
    loadComponent: () =>
      import('./fixtures/drag-drop-animate.fixture').then((m) => m.DragDropAnimateFixture),
  },
  {
    path: 'drag-in-dialog',
    loadComponent: () =>
      import('./fixtures/drag-in-dialog.fixture').then((m) => m.DragInDialogFixture),
  },
  {
    path: 'free-drag',
    loadComponent: () => import('./fixtures/free-drag.fixture').then((m) => m.FreeDragFixture),
  },
  {
    path: 'table',
    loadComponent: () => import('./fixtures/table.fixture').then((m) => m.TableFixture),
  },
  {
    path: 'table-perf',
    loadComponent: () => import('./fixtures/table-perf.fixture').then((m) => m.TablePerfFixture),
  },
  {
    path: 'table-perf-virtualized',
    loadComponent: () =>
      import('./fixtures/table-perf-virtualized.fixture').then(
        (m) => m.TablePerfVirtualizedFixture,
      ),
  },
  {
    path: 'table-resizer-wrapped',
    loadComponent: () =>
      import('./fixtures/table-resizer-wrapped.fixture').then((m) => m.TableResizerWrappedFixture),
  },
  {
    path: 'table-combined',
    loadComponent: () =>
      import('./fixtures/table-combined.fixture').then((m) => m.TableCombinedFixture),
  },
  {
    path: 'table-reorder',
    loadComponent: () =>
      import('./fixtures/table-reorder.fixture').then((m) => m.TableReorderFixture),
  },
  {
    path: 'table-column-reorder',
    loadComponent: () =>
      import('./fixtures/table-column-reorder.fixture').then((m) => m.TableColumnReorderFixture),
  },
  {
    path: 'table-treegrid',
    loadComponent: () =>
      import('./fixtures/table-treegrid.fixture').then((m) => m.TableTreegridFixture),
  },
  {
    path: 'table-virtualized',
    loadComponent: () =>
      import('./fixtures/table-virtualized.fixture').then((m) => m.TableVirtualizedFixture),
  },
  {
    path: 'table-virtualized-ancestor',
    loadComponent: () =>
      import('./fixtures/table-virtualized-ancestor.fixture').then(
        (m) => m.TableVirtualizedAncestorFixture,
      ),
  },
  {
    path: 'for-table-body',
    loadComponent: () =>
      import('./fixtures/for-table-body.fixture').then((m) => m.ForTableBodyFixture),
  },
  {
    path: 'for-table-body-virtualized',
    loadComponent: () =>
      import('./fixtures/for-table-body-virtualized.fixture').then(
        (m) => m.ForTableBodyVirtualizedFixture,
      ),
  },
  {
    path: 'for-table-body-reorder',
    loadComponent: () =>
      import('./fixtures/for-table-body-reorder.fixture').then((m) => m.ForTableBodyReorderFixture),
  },
  {
    path: 'for-table-body-variants',
    loadComponent: () =>
      import('./fixtures/for-table-body-variants.fixture').then(
        (m) => m.ForTableBodyVariantsFixture,
      ),
  },
  {
    path: 'for-table-body-measured',
    loadComponent: () =>
      import('./fixtures/for-table-body-measured.fixture').then(
        (m) => m.ForTableBodyMeasuredFixture,
      ),
  },
  {
    path: 'for-table-body-variants-virtualized',
    loadComponent: () =>
      import('./fixtures/for-table-body-variants-virtualized.fixture').then(
        (m) => m.ForTableBodyVariantsVirtualizedFixture,
      ),
  },
  {
    path: 'table-virtualized-reorder',
    loadComponent: () =>
      import('./fixtures/table-virtualized-reorder.fixture').then(
        (m) => m.TableVirtualizedReorderFixture,
      ),
  },
  {
    path: 'virtual-reorder',
    loadComponent: () =>
      import('./fixtures/virtual-reorder.fixture').then((m) => m.VirtualReorderFixture),
  },
  {
    path: 'combobox-virtualized',
    loadComponent: () =>
      import('./fixtures/combobox-virtualized.fixture').then((m) => m.ComboboxVirtualizedFixture),
  },
  {
    path: 'listbox-virtualized',
    loadComponent: () =>
      import('./fixtures/listbox-virtualized.fixture').then((m) => m.ListboxVirtualizedFixture),
  },
  {
    path: 'select-virtualized',
    loadComponent: () =>
      import('./fixtures/select-virtualized.fixture').then((m) => m.SelectVirtualizedFixture),
  },
  {
    path: 'tree-virtualized',
    loadComponent: () =>
      import('./fixtures/tree-virtualized.fixture').then((m) => m.TreeVirtualizedFixture),
  },
  {
    path: 'virtualization',
    loadComponent: () =>
      import('./fixtures/virtualization.fixture').then((m) => m.VirtualizationFixture),
  },
  {
    path: 'virtualization-dynamic',
    loadComponent: () =>
      import('./fixtures/virtualization-dynamic.fixture').then(
        (m) => m.VirtualizationDynamicFixture,
      ),
  },
  {
    path: 'virtualization-infinite',
    loadComponent: () =>
      import('./fixtures/virtualization-infinite.fixture').then(
        (m) => m.VirtualizationInfiniteFixture,
      ),
  },
  {
    path: 'virtualization-reattach',
    loadComponent: () =>
      import('./fixtures/virtualization-reattach.fixture').then(
        (m) => m.VirtualizationReattachFixture,
      ),
  },
  {
    path: 'pagination',
    loadComponent: () => import('./fixtures/pagination.fixture').then((m) => m.PaginationFixture),
  },
  {
    path: 'number-input',
    loadComponent: () =>
      import('./fixtures/number-input.fixture').then((m) => m.NumberInputFixture),
  },
  {
    path: 'file-upload',
    loadComponent: () => import('./fixtures/file-upload.fixture').then((m) => m.FileUploadFixture),
  },
  {
    path: 'kit-beside-published',
    loadComponent: () =>
      import('./fixtures/kit-beside-published.fixture').then((m) => m.KitBesidePublishedFixture),
  },
  {
    path: 'kit-consumer-controls',
    loadComponent: () =>
      import('./fixtures/kit-consumer-controls.fixture').then((m) => m.KitConsumerControlsFixture),
  },
  {
    path: 'kit-in-place',
    loadComponent: () => import('./fixtures/kit-in-place.fixture').then((m) => m.KitInPlaceFixture),
  },
  {
    path: 'kit-combobox-virtualized',
    loadComponent: () =>
      import('./fixtures/kit-combobox-virtualized.fixture').then(
        (m) => m.KitComboboxVirtualizedFixture,
      ),
  },
  {
    path: 'kit-hover-card',
    loadComponent: () =>
      import('./fixtures/kit-hover-card.fixture').then((m) => m.KitHoverCardFixture),
  },
  {
    path: 'kit-tooltip',
    loadComponent: () => import('./fixtures/kit-tooltip.fixture').then((m) => m.KitTooltipFixture),
  },
  {
    path: 'kit-menubar',
    loadComponent: () => import('./fixtures/kit-menubar.fixture').then((m) => m.KitMenubarFixture),
  },
  {
    path: 'kit-popover',
    loadComponent: () => import('./fixtures/kit-popover.fixture').then((m) => m.KitPopoverFixture),
  },
  {
    path: 'kit-time-picker',
    loadComponent: () =>
      import('./fixtures/kit-time-picker.fixture').then((m) => m.KitTimePickerFixture),
  },
  {
    path: 'kit-toolbar',
    loadComponent: () => import('./fixtures/kit-toolbar.fixture').then((m) => m.KitToolbarFixture),
  },
  {
    path: 'kit-select-modal',
    loadComponent: () =>
      import('./fixtures/kit-select-modal.fixture').then((m) => m.KitSelectModalFixture),
  },
  {
    path: 'kit-tabs-two-lists',
    loadComponent: () =>
      import('./fixtures/kit-tabs-two-lists.fixture').then((m) => m.KitTabsTwoListsFixture),
  },
  {
    path: 'kit-tree',
    loadComponent: () => import('./fixtures/kit-tree.fixture').then((m) => m.KitTreeFixture),
  },
  {
    path: 'kit-tree-drag',
    loadComponent: () =>
      import('./fixtures/kit-tree-drag.fixture').then((m) => m.KitTreeDragFixture),
  },
  {
    path: 'kit-tree-drag-items',
    loadComponent: () =>
      import('./fixtures/kit-tree-drag-items.fixture').then((m) => m.KitTreeDragItemsFixture),
  },
];
