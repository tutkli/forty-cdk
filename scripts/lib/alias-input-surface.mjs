/**
 * The raw fields behind the library's aliased inputs, pinned as they stand today
 * ([#1724](https://github.com/tutkli/forty-cdk/issues/1724)).
 *
 * A `_`-prefixed member is internal, and `private` is how the library states
 * that to the compiler rather than to a reader — every other one in the emit
 * says it that way. The raw field of an aliased input is the single member that
 * cannot, and the reason that holds unconditionally is that narrowing it buys
 * nothing: TypeScript writes `protected` members into the `.d.ts` with their
 * full type, and only TS-`private` collapses to a typeless placeholder. What it
 * does buy is a break. `strictInputAccessModifiers` makes the template
 * type-check block assign to the **field**, not to the alias, so a
 * `protected readonly _dirInput` fails a consumer's `[dir]="…"` binding with
 * TS2445. That option is **not** implied by `strictTemplates` — it is the one
 * member of the family that stays `false` when `strictTemplates` is `true`, so a
 * consumer opts into it; this repo does, explicitly beside `strictTemplates` in
 * the root `tsconfig.json`, which is why the sweep turns the library's own specs
 * red. Opt-in is what makes it worse rather than better: the sweep would break
 * exactly the consumers who asked for the strictest checking, and hand the rest
 * an identical `.d.ts`.
 *
 * So the fields below stay public, and the point of the roster is that they
 * are a 1.0 commitment made **by decision** rather than by default.
 * `check-alias-input-surface.mjs` reads it in both directions:
 * it fails when a new `_`-prefixed public member appears without an entry here,
 * **and** when an entry outlives the member it names. Every other `_`-prefixed
 * public member is a plain failure with no entry available — those are the ones
 * `private` covers.
 *
 * The conventions section "`dir` defaults to `null` and resolves the inherited
 * ambient direction" carries the rule for the shape itself.
 */
export const ALIAS_INPUT_SURFACE = {
  'accordion/ForAccordion': ['_dirInput'],
  'calendar/ForCalendar': ['_dirInput'],
  'carousel/ForCarousel': ['_dirInput'],
  'combobox/ForCombobox': ['_dirInput'],
  'context-menu/ForContextMenu': ['_dirInput'],
  'core-anchored/AnchoredFormValueControlBase': [
    '_sideInput',
    '_alignInput',
    '_sideOffsetInput',
    '_alignOffsetInput',
    '_collisionPaddingInput',
  ],
  'core-anchored/AnchoredOverlayPositioningBase': [
    '_sideInput',
    '_alignInput',
    '_sideOffsetInput',
    '_alignOffsetInput',
    '_collisionPaddingInput',
  ],
  'date-field/ForDateField': ['_dirInput'],
  'date-field/ForDateRangeField': ['_dirInput'],
  'date-picker/DatePickerBase': ['_dirInput'],
  'drag-drop/ForDropList': ['_dirInput'],
  'dropdown-menu/ForDropdownMenu': ['_dirInput'],
  'kit-combobox/ForCombobox': ['_dirInput'],
  'kit-combobox/ForComboboxAction': ['_idInput'],
  'kit-context-menu/ForContextMenu': ['_dirInput'],
  'kit-context-menu/ForContextMenuTrigger': ['_idInput'],
  'kit-dropdown-menu/ForDropdownMenu': ['_dirInput'],
  'kit-dropdown-menu/ForDropdownMenuTrigger': ['_idInput'],
  'kit-menu/ForMenu': ['_dirInput'],
  'kit-menu/ForMenuSub': ['_dirInput'],
  'kit-menubar/ForMenubar': ['_dirInput'],
  'kit-menubar/ForMenubarTrigger': ['_idInput'],
  'kit-radio-group/ForRadio': ['_idInput'],
  'kit-radio-group/ForRadioGroup': ['_dirInput'],
  'kit-select/ForSelect': ['_dirInput'],
  'kit-time-picker/ForTimePicker': ['_dirInput'],
  'kit-tabs/ForTabs': ['_dirInput'],
  'kit-toggle-group/ForToggleGroup': ['_dirInput'],
  'kit-toolbar/ForToolbar': ['_dirInput'],
  'kit-tree/ForTree': ['_dirInput'],
  'kit-tree/ForTreeItem': ['_selectable'],
  'listbox/ForListbox': ['_dirInput', '_selectionFollowsFocusInput'],
  'menu/ForMenu': ['_dirInput'],
  'menu/ForMenuSub': ['_dirInput'],
  'menubar/ForMenubar': ['_dirInput'],
  'navigation-menu/ForNavigationMenu': ['_dirInput'],
  'pagination/ForPagination': ['_dirInput'],
  'pane-resizer/ForPaneResizer': ['_dirInput'],
  'radio-group/ForRadioGroup': ['_dirInput'],
  'scroll-area/ForScrollArea': ['_dirInput'],
  'select/ForSelect': ['_dirInput', '_selectionFollowsFocusInput'],
  'slider/ForSlider': ['_dirInput'],
  'stepper/ForStepper': ['_dirInput'],
  'stepper/ForStepperItem': ['_completedInput', '_hasErrorInput'],
  'table/ForTable': ['_dirInput', '_rowCountInput'],
  'tabs/ForTabs': ['_dirInput'],
  'time-field/ForTimeField': ['_dirInput'],
  'time-field/ForTimeRangeField': ['_dirInput'],
  'time-picker/ForTimePicker': ['_dirInput'],
  'toggle/ForToggleGroup': ['_dirInput'],
  'toolbar/ForToolbar': ['_dirInput'],
  'tooltip/ForTooltip': ['_showOnOverflowInput', '_hoverableContentInput'],
  'tree/ForTree': ['_dirInput', '_selectionFollowsFocusInput'],
  'tree/ForTreeItem': ['_levelInput', '_setSizeInput', '_posInSetInput'],
  'virtualization/ForVirtualViewport': ['_dirInput'],
};
