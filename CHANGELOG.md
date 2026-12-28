# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.48.0] - 2026-12-28

This release only changes the experimental kit. The published primitives behave as in 0.47.0.

### Added

- **Kit — experimental** ([#2874](https://github.com/tutkli/forty-cdk/pull/2874)). `items()` takes
  `compareWith`, which keeps the user on the same item when the data is loaded again as new objects,
  and `whenGone`, which says where the user goes when the item they are on leaves the list.
  `indexAt()` and `keyedAt()` also take the event, which finds an item inside an open shadow root.

### Changed

- **Kit — experimental** ([#2874](https://github.com/tutkli/forty-cdk/pull/2874)). When the item the
  user is on leaves a list made with `items()`, they go to the one beside it, and not to where the
  list is entered. **Pass `whenGone: 'start'` to keep the earlier behaviour.** An outside press or an
  `Escape` with two unrelated surfaces open closes only the one on top.

### Fixed

All of these are in the experimental primitives at `forty-cdk/kit-*`
([#2874](https://github.com/tutkli/forty-cdk/pull/2874)).

- **Your own controls** — a text field inside a menu or a Select can be typed in, and `Tab` moves
  between the controls of a surface before it closes it. A press inside a web component no longer
  closes the surface it is in, and items inside an open shadow root respond.
- **Links** — `Enter` with `Ctrl`, `Shift` or `Meta` on an item that is a link opens it elsewhere. It
  opened in the same tab.
- **Names and attributes** — an `aria-label` written on a surface names it, and is no longer hidden
  by a generated `aria-labelledby`. A `role` or `aria-*` set in the `host` of your own directive is
  kept, and an empty one no longer counts as written. ARIA from the server render is replaced after
  hydration: a visible Tabs panel could stay hidden from screen readers.
- **Wrapping** — a subclass that redefines an input is respected everywhere. An option disabled that
  way could still be chosen.
- **Reloaded data** — with `[compareWith]`, a Select, Combobox or Tree given new objects keeps the
  active item. In a Select, a click on an option chose nothing.
- **Focus** — when the focused node of a Tree or tab of a manual Tabs is removed, focus goes to the
  one beside it. It went to the selected one.
- **Closing** — a press inside an `<iframe>` closes an open surface, and `(autoFocusOnClose)` is
  emitted with `[returnFocus]="false"` too.
- **Diagnostics** — `FORCDK-CORE-007`, `FORCDK-CORE-013` and `FORCDK-CORE-015` are reported for the
  kit as well, so a test that fails on any library warning can report new ones.

## [0.47.0] - 2026-12-26

### Added

- **Kit — experimental** ([#2872](https://github.com/tutkli/forty-cdk/pull/2872)). `forty-cdk/kit`
  holds the blocks to build your own accessible primitives with: ARIA roles, lists with a single tab
  stop, keyboard movement, type-to-search and popups, each a function called in the constructor of a
  directive. Eight published primitives are rebuilt on it, at `forty-cdk/kit-menu`,
  `kit-dropdown-menu`, `kit-context-menu`, `kit-select`, `kit-combobox`, `kit-tabs`,
  `kit-radio-group` and `kit-tree`; each README lists what differs from the published one. Every
  export of these entry points can change or disappear in any version, a patch included, so pin the
  exact version if you use them. The published primitives keep their API, and an app that imports
  only those loads none of this code. The new error codes start with `FORCDK-KIT-`.

- **Testing** — `installPopoverPolyfill()` in `forty-cdk/testing`
  ([#2872](https://github.com/tutkli/forty-cdk/pull/2872)). It gives jsdom the native popover
  methods that the overlays of the kit call.

### Changed

- **Angular peers — BREAKING.** The minimum version of `@angular/common`, `@angular/core`,
  `@angular/forms` and `@angular/platform-browser` rises from `22.1.0` to `22.3.2`
  ([#2843](https://github.com/tutkli/forty-cdk/issues/2843)). **Update Angular to 22.3.2 or later.**
  Earlier versions keep the DOM of every dismissed **Toast** in memory.

- **Combobox — BREAKING.** `[forComboboxEmpty]` no longer carries `role="status"`
  ([#2871](https://github.com/tutkli/forty-cdk/pull/2871)). Its message now goes through
  `LiveAnnouncer`, so it is announced when it appears and again when its text changes. **Remove any
  `role="status"` or `aria-live` you added to it**, or the message is read twice. While it is shown,
  the text is also in the live region of the page, so a test that looks the message up by text has to
  scope the query to the popup.

### Fixed

- **Select**, **Combobox**, **Date picker**, **Time picker** — the popup takes the name of its field
  label, or the `aria-label` of its control
  ([#2870](https://github.com/tutkli/forty-cdk/pull/2870)). It was named by the text of the trigger,
  so a labelled Select announced its list with the chosen value.

- **Tooltip**, **Hover card** — the focus an overlay moves in as it opens no longer opens them
  ([#2862](https://github.com/tutkli/forty-cdk/issues/2862)). A dialog whose first button has a
  tooltip opened with that tooltip showing. A later focus move inside the overlay still opens it.

- **Server rendering** — attributes the library generated on the server are no longer adopted as the
  consumer's after hydration ([#2866](https://github.com/tutkli/forty-cdk/pull/2866),
  [#2869](https://github.com/tutkli/forty-cdk/pull/2869)). A changed `[ariaLabel]` was ignored, a
  control rendered disabled stayed disabled, and ARIA references could point at pieces that were
  gone. Server-rendered HTML gains a `data-for-generated` attribute on those elements, which can move
  your snapshots.

- **Event replay** — a key pressed before hydration acts once Angular replays it
  ([#2867](https://github.com/tutkli/forty-cdk/pull/2867)), and a label pressed before hydration
  activates its control ([#2868](https://github.com/tutkli/forty-cdk/pull/2868)). Both were lost with
  an error in the console.

## [0.46.0] - 2026-11-21

### Added

- **Listbox** — an always-visible checkbox part for multi-select options
  ([#2841](https://github.com/tutkli/forty-cdk/issues/2841)). `[forListboxOptionCheckbox]`,
  published from `forty-cdk/listbox` as `ForListboxOptionCheckbox`, goes inside a
  `[forListboxOption]` and stays rendered whatever the selection, so it can paint the empty box; it
  reflects `data-state="checked" | "unchecked"` and `data-disabled` while its option is disabled. It
  is `aria-hidden`, adds no tab stop and has no click handler: the option keeps `role="option"`,
  `aria-selected`, the tab stop and the toggle. Put a `[forListboxOptionIndicator]` inside it for
  the check mark. Used outside an option it throws `FORCDK-LISTBOX-004`. The recipe is in the
  listbox README's introduction, and the part is listed under its API reference.

### Changed

- **Tabs — BREAKING.** `ForTabsContext.hasSelectedTrigger` and `ForTabs.hasSelectedTrigger` change
  from a method returning `boolean` to a `Signal<boolean>`
  ([#2844](https://github.com/tutkli/forty-cdk/issues/2844)). Code that reads it,
  `ctx.hasSelectedTrigger()`, compiles unchanged; a consumer that provides `FOR_TABS_CONTEXT` by
  hand, such as a test double, must **pass a signal, for example `computed(() => …)`, instead of a
  function**.

### Performance

- **Listbox**, **Radio group**, **Tabs**, **Toggle group**, **Menubar**, **Navigation menu**,
  **Tree** — mounting a collection is linear in its item count instead of quadratic
  ([#2844](https://github.com/tutkli/forty-cdk/issues/2844)). Each item's bindings asked the root a
  question answered by scanning every item's `value()`, so a list of N items made N² value reads on
  mount; the lookups are now split into memoized buckets, Tabs resolves whether a trigger is
  selected once per value change instead of once per trigger, and the Tree finds its first focusable
  item with a walk that stops at the first hit.

- **Table** — a focus move resolves the cell that owns its target by walking up from the target
  instead of calling `contains()` on every cell
  ([#2846](https://github.com/tutkli/forty-cdk/issues/2846)), so an ArrowDown costs the same at 100
  and 1000 rows. The pointerdown lookups of **Drag and drop** (drag items and handles), **Listbox**
  and **Table** reordering and the **Slider** thumb resolve their owner the same way.

- **Popover**, **Tooltip**, **Hover card**, **Menu**, **Combobox**, **Select** and every other
  non-modal anchored overlay — registering as a modal peer no longer retains the inert-siblings
  engine ([#2845](https://github.com/tutkli/forty-cdk/issues/2845)). A route that opens anchored
  overlays but never a modal no longer bundles the code that makes the rest of the page inert.

## [0.45.1] - 2026-11-16

### Performance

- **Combobox**, **Select**, **Listbox**, **Menu**, **Context menu**, **Tree**, **Table**, **Time
  picker** — each highlightable item no longer allocates an `AbortController` to remove its
  `pointermove` listener ([#2830](https://github.com/tutkli/forty-cdk/issues/2830)). Filtering a
  long non-virtualized list no longer runs one `abort()` per destroyed item.

- **Every collection-based primitive** — when 16 or more items share one parent, their document
  order is resolved with a single walk of that parent's children instead of one
  `compareDocumentPosition` per comparison
  ([#2831](https://github.com/tutkli/forty-cdk/issues/2831)). Smaller sets and items spread across
  several parents keep the previous path, and the order is unchanged.

- **Avatar**, **Combobox**, **Select** — the dev-mode guard that reports a piece used outside its
  root is now dropped from production builds, as it already was for every other primitive
  ([#2832](https://github.com/tutkli/forty-cdk/issues/2832)). Before, a production build kept the
  guard's argument and probe and ran them once per piece.

- **Every primitive whose pieces register with their root** — registration is synchronous, so these
  entry points no longer pull in `afterNextRender` and Angular's after-render manager for it
  ([#2833](https://github.com/tutkli/forty-cdk/issues/2833)). Date field, Time field and the pickers
  built on them still defer their segments' registration to after the first render.

- **Popover**, **Tooltip**, **Hover card** — only these overlays, the ones whose surface can render
  an arrow, now bundle floating-ui's `arrow` middleware; the other anchored overlays, such as
  Select, Combobox, Dropdown menu, Date picker and Time picker, drop it
  ([#2834](https://github.com/tutkli/forty-cdk/issues/2834)).

## [0.45.0] - 2026-11-11

### Added

- **Accordion**, **Disclosure** — `[forAccordionContent]` and `[forDisclosureContent]` gain an
  opt-in `hiddenUntilFound` input (default `false`) that makes a closed, mounted panel searchable by
  find-in-page ([#2824](https://github.com/tutkli/forty-cdk/issues/2824)). With it set, the closed
  panel carries `hidden="until-found"` in place of `aria-hidden="true"` + `inert`, so the browser
  hides it with no consumer CSS, and a find-in-page match or a fragment link to an id inside it
  opens the panel exactly as a trigger click would (collapsing the open item in a single-mode
  accordion). A disabled item or root stays closed and the panel stays hidden. Closing is instant,
  so the opt-in rules out an exit animation, and the host's own padding and border still render: put
  them on an inner element. Under a `@if` mount the input has nothing to act on. The recipe is in
  each README's **Searchable closed panels with `hiddenUntilFound`** section.

- **Core** — every piece with an `ariaLabel` input warns `FORCDK-CORE-015` in dev mode when its
  `aria-label` host binding removes a name the consumer bound with `[attr.aria-label]`
  ([#2818](https://github.com/tutkli/forty-cdk/issues/2818)). Only a static `aria-label` is adopted,
  so a bound one is written and then removed when the piece has no name of its own. The warning
  names the element and says to bind the name through `[ariaLabel]` instead.

### Changed

- **Combobox — BREAKING.** `restoreQueryOnClose` now applies in multi mode too
  ([#2819](https://github.com/tutkli/forty-cdk/issues/2819)). In the editable anatomy, a close for
  any reason but a pick (Escape, an outside press, Tab, a `[forComboboxToggle]` press,
  `closeOverlay()`) clears the typed filter, so the input no longer shows text that filters nothing
  next to the chips. An option press keeps the listbox open as before, and single mode and the
  picker anatomy are unchanged. A multi-select combobox that sets the input, or inherits it from
  `provideForComboboxDefaults({ restoreQueryOnClose: true })`, used to keep the typed query on
  close; bind `[restoreQueryOnClose]="false"` on it to keep that.

- **Disclosure — BREAKING.** `FOR_DISCLOSURE_CONTEXT` must now resolve to the `[forDisclosure]` root
  ([#2823](https://github.com/tutkli/forty-cdk/issues/2823)). The pieces read the token at an
  internal type that adds a content-registration protocol, the same split Accordion, Dialog, Tabs
  and the other roots already have. A wrapper that re-provides the token with a hand-built object
  satisfying `ForDisclosureContext` used to work; the first piece to reach it now throws
  `FORCDK-CORE-007` in dev mode, and fails in production. **Alias the token to the root instead:
  `{ provide: FOR_DISCLOSURE_CONTEXT, useExisting: MyDisclosure }`, where `MyDisclosure` is
  `ForDisclosure` or a subclass of it.** See
  [docs/wrapping-non-form-roots.md](docs/wrapping-non-form-roots.md).

### Fixed

- **Accordion**, **Disclosure** — a collapsed panel that stays mounted is now referenced from its
  trigger's `aria-controls` ([#2823](https://github.com/tutkli/forty-cdk/issues/2823)). The trigger
  used to emit `aria-controls` only while open, so a closed panel left in the DOM had no
  programmatic link to the button that controls it. It is now emitted whenever a
  `[forAccordionContent]` / `[forDisclosureContent]` is mounted, open or closed, and still dropped
  while a `@if` mount keeps the panel out of the DOM, so the reference never points at a missing id.
  The Disclosure half carries the break described under **Changed**.

- **Table** — in `grid` / `treegrid` mode, removing the row or column of the focused cell no longer
  drops focus to `<body>` ([#2820](https://github.com/tutkli/forty-cdk/issues/2820)). Focus moves to
  the cell that takes over the tab stop: the same row in the next column (or the previous one when
  the last column was removed) for a removed column, and the same column in the next row (or the
  previous one) for a removed row, handing over to the nearest enabled cell of that row when the
  target is disabled. It also applies when focus was on a widget inside the cell. Nothing moves when
  focus had already left the grid, and under `[forTableVirtualized]` a focused row leaving the
  rendered window is left alone, since moving focus would scroll it back.

## [0.44.0] - 2026-11-10

### Added

- **Shared** — `RovingTabindex` (`forty-cdk/shared`) gains the per-element reads `isActive(el)` and
  `holdsActive()` ([#2808](https://github.com/tutkli/forty-cdk/issues/2808)). `isActive(el)` reports
  whether `el` is the active element, and a move notifies only the reads for the element losing the
  tab stop and the element gaining it, so a composite widget built on the tracker can bind each
  item's state without re-evaluating every item per arrow key. `holdsActive()` reports whether
  `active()` is non-null without `hasActive()`'s discount of a stale element, and notifies only when
  that answer changes. `tabindexFor(el)` and `hasActive()` get the same per-element cost with no
  change on the consumer's side.

### Performance

- **Listbox, Tree, Table, Tabs, Toolbar, Toggle group, Stepper, Menubar, Drag & drop, Date field,
  Time field** — an arrow key or a pointer move re-evaluates only the two items it touches, instead
  of every item's `tabindex` and highlight
  ([#2808](https://github.com/tutkli/forty-cdk/issues/2808)). On a 1000-option listbox under a 4×
  CPU throttle, an ArrowDown drops from about 54 ms to 38 ms, and its script time from about 30 ms
  to 12 ms. What still grows with the item count is Angular's own refresh of the consumer's `@for`
  views.

- **Every primitive** — a production build no longer keeps five `new Date(…)` reference dates from
  `forty-cdk/core` when it never builds date or time segments
  ([#2810](https://github.com/tutkli/forty-cdk/issues/2810)). They were module-level constants a
  bundler cannot prove free of side effects, so every application importing any primitive kept them,
  about 110 B raw. Six more top-level initializers, in the focus-trap helpers, `forty-cdk/table`,
  `forty-cdk/number-input` and `forty-cdk/otp-input`, can now be dropped too.

## [0.43.0] - 2026-11-09

### Added

- **Dialog, Drawer** — `injectDialogRef()` and `injectDrawerRef()` hand an opened component its own
  ref, typed with the result its contract declares
  ([#2751](https://github.com/tutkli/forty-cdk/issues/2751)). On a component that declares
  `FOR_DIALOG_CONTRACT` / `FOR_DRAWER_CONTRACT`, `injectDialogRef<ConfirmDialog>()` returns a
  `ForDialogRef<ConfirmResult>`, so `ref.close(42)` fails to compile; any other type argument types
  the ref as that type, and none types it `unknown`. They are published from `forty-cdk/dialog` and
  `forty-cdk/drawer` and replace `inject(ForDialogRef<…>)`, which repeated the result type by hand.
  A `[forDialogClose]` / `[forDrawerClose]` button's `[closeWith]` is still not checked against the
  contract, so close through the ref wherever the result type matters; the README contract sections
  show the pattern.

- **Radio group, Toggle group** — `[forRadioGroup]` and `[forToggleGroup]` take the uniform
  `ariaLabel: input<string | null>` ([#2750](https://github.com/tutkli/forty-cdk/issues/2750)).
  `[ariaLabel]` used to compile against the native `Element.ariaLabel` reflection, so `''` wrote
  `aria-label=""`. It is now reflected as `aria-label` only when non-empty, a static `aria-label` on
  the host wins over it, and `FOR_RADIO_GROUP_HOST_DIRECTIVE_INPUTS` /
  `FOR_TOGGLE_GROUP_HOST_DIRECTIVE_INPUTS` list it, so a wrapper composing the root through
  `hostDirectives` forwards it. **Migration:** a group named with a bound `[attr.aria-label]` loses
  its name, because the new host binding removes it; name the group with `[ariaLabel]` or a static
  `aria-label` ([#2818](https://github.com/tutkli/forty-cdk/issues/2818)).

- **Calendar** — a range calendar announces its anchor and the range it commits
  ([#2741](https://github.com/tutkli/forty-cdk/issues/2741)). Both are polite, with the dates
  formatted as day, month and year in the calendar's `locale`:
  `"Start date June 20, 2026. Choose the end date."` and
  `"Selected June 20, 2026 to June 24, 2026."`. A click the length limits reject announces nothing.
  Localize them through the new `provideForCalendarDefaults` keys `rangeStartAnnouncement` and
  `rangeSelectedAnnouncement`.

- **Tree** — `[forTreeNodeDrag]` on a virtualized tree starts no drag and warns once in dev mode
  (`FORCDK-TREE-007`) ([#2735](https://github.com/tutkli/forty-cdk/issues/2735)). A pointer drop
  used to resolve its parent and index from the rendered window alone, so a two-row drag inside a
  folder whose own row was scrolled away emitted `newParent: null` with a window-relative index and
  moved the node to the wrong place in your data, while the keyboard lift never started and
  Shift+Enter selected the node. Now neither gesture lifts, Shift+Enter keeps its tree meaning, and
  `[forTreeNodeDragHandle]` no longer sets `touch-action: none` there. **Remove
  `[forTreeNodeDrag]`**, or render the tree without `[forTreeVirtualized]`; the README lists drag
  among the virtualized tree's limitations.

- **Virtual reorder** — an idle PageUp / PageDown moves focus by one rendered window
  ([#2736](https://github.com/tutkli/forty-cdk/issues/2736)), as an idle Home / End already moves it
  to the dataset ends. While a row is lifted they still step the drop target.

### Changed

- **Slider — BREAKING.** `ForSliderContext` no longer declares `trackElement()`, and declares a new
  `invalid: Signal<boolean>` ([#2743](https://github.com/tutkli/forty-cdk/issues/2743)). No piece
  read `trackElement()` through the context. **Call it on the root instead** (`#slider="forSlider"`,
  then `slider.trackElement()`); an object written by hand as a `ForSliderContext` must add
  `invalid`.

- **Scroll area — BREAKING.** `setDragging`, `registerThumb` and `unregisterThumb` are no longer
  public on `ForScrollAreaScrollbar`, and `ForScrollAreaThumb.scrollbar` is no longer public
  ([#2746](https://github.com/tutkli/forty-cdk/issues/2746)). They were the wiring between the thumb
  and its track: calling `setDragging(true)` through `#bar="forScrollAreaScrollbar"` pinned the
  track visible until something reset it. The geometry signals and the `scrollToTrackPoint` /
  `pageBy` / `scrollToPosition` commands a hand-rolled track gesture uses stay public. **Migrate**
  by reaching the scrollbar through its own template reference instead of the thumb's.

- **Drawer, Toast** — under `prefers-reduced-motion: reduce` a swipe keeps its gesture and drops
  only the motion, as the carousel's already did
  ([#2751](https://github.com/tutkli/forty-cdk/issues/2751)). A drawer used to arm no swipe at all
  under reduced motion; it now dismisses or snaps on release, while the surface does not follow the
  finger and `swipeProgress`, `--for-drawer-swipe-progress` and `--for-drawer-swipe-movement-x` /
  `-y` stay `0`. A toast used to publish its live `--for-toast-swipe-movement-x` / `-y`; they now
  stay `0px`, and a swipe past the threshold still dismisses.

- **Table** — in `mode="treegrid"`, ArrowLeft / ArrowRight expand or collapse a parent row only from
  its first cell ([#2744](https://github.com/tutkli/forty-cdk/issues/2744)). They used to act on
  every cell, so moving left from the Modified cell of an expanded folder collapsed it, unmounted
  its children and left focus where it was. Every other cell now navigates. **Render the expand
  toggle in the first column** so the key and the pointer act in the same place.

### Fixed

- **Date field, Time field, Date range field, Time range field, Date picker, Time picker** — a
  pending control is announced as busy ([#2734](https://github.com/tutkli/forty-cdk/issues/2734)).
  The four field roots reflected `pending` as `data-pending` only, and a picker with
  `anatomy="field"` left its trigger without `aria-busy` too, so nothing in the composite told a
  screen reader that an async validator was running. Each field root now carries `aria-busy="true"`
  while `pending`, and a field-anatomy picker passes its own `pending` to the field it adopts.

- **Checkbox, Switch, Toggle, Toggle group, Radio group, Listbox, Select, Combobox, Slider, Date
  field, Date picker, Time field, Time picker** — a required control no longer gives the page a
  phantom outer scrollbar ([#2785](https://github.com/tutkli/forty-cdk/issues/2785)). Since 0.42.0
  the validation input it mounts was `position: absolute`, so inside an `overflow: auto` container
  with no positioned ancestor (an app shell whose content scrolls inside `<main>`) it stretched
  `<html>` down to the lowest required control, and scrolling the document moved the whole shell,
  header included. The input is now `position: fixed`, which never adds to a scrollable overflow.
  Reporting the form still focuses the control and scrolls it into view.

- **Dialog, Alert dialog, Drawer, Date picker, Toast** — announcements made while a modal is open
  are no longer outside it in the accessibility tree
  ([#2749](https://github.com/tutkli/forty-cdk/issues/2749)). The `LiveAnnouncer` regions and the
  toast viewport sit in `<body>`, outside every `aria-modal="true"` surface, so a screen reader that
  hides everything outside the modal could drop a drag-and-drop reorder, a calendar month change or
  a toast shown over a dialog. The topmost open modal surface now lists them in its `aria-owns`,
  merged with any `aria-owns` you set, hands them to a modal stacked above it and takes them back,
  and removes them when it closes. A toast viewport set to `overModal: 'inert'` is left out.

- **Combobox** — a Signal Forms reset (`form().reset()`, or `reset()` on the bound field) no longer
  leaves the picked label or typed text in the input
  ([#2742](https://github.com/tutkli/forty-cdk/issues/2742)). The reset reached `value` only, so a
  pristine, untouched field could read "Spain" while holding nothing. `[forCombobox]` now implements
  `FormUiControl.reset`: the editable single-select input shows the label of the selection the reset
  leaves, and is empty when there is none, in multi mode, in the picker anatomy and without
  `commitOnSelect`.

- **Slider** — a surrounding `[forField]` labels the thumb, and every thumb reflects `aria-invalid`
  ([#2743](https://github.com/tutkli/forty-cdk/issues/2743)). The field wrote its id,
  `aria-labelledby`, `aria-describedby` and `aria-errormessage` onto the root, which is not the
  `role="slider"` element, and only the root carried `data-invalid`. A single-thumb slider now hands
  the field its thumb; with two or more thumbs the field keeps labelling the `role="group"` root.
  The Slider and Field READMEs describe both labellings.

- **Calendar** — a consumer write to `[(view)]` no longer moves focus into the grid, a click on a
  cell outside `[min, max]` no longer moves anything, and a pending range anchor no longer clears
  the selection for assistive technology ([#2741](https://github.com/tutkli/forty-cdk/issues/2741)).
  Only `cycleView()`, `selectMonth()` and `selectYear()` move focus now. The refused click used to
  move the focused date, the visible month and the tab stop. While an anchor is pending, the
  committed range keeps `aria-selected="true"`, matching `range`, which still holds it, and the
  anchor cell is selected too; both used to read `"false"`.

- **Stepper** — `[forStepperNext]` and `[forStepperPrevious]` follow the rules the triggers follow
  ([#2739](https://github.com/tutkli/forty-cdk/issues/2739)). They skip a `[disabled]` step, and
  with `[linear]` Next checks every step before the target rather than only the current one, so a
  `selectedIndex` restored past an incomplete step no longer walks on and fires `(complete)`. Both
  buttons reflect `data-disabled` beside `aria-disabled`. Any selection change, including Next,
  Previous and a `[(selectedIndex)]` write, now hands the tab stop back to the selected step's
  trigger, so Shift+Tab back into the list no longer lands on a step that is not selected.

- **Tree** — with `selectionMode="checkbox"` and `cascade`, a press on a parent, Shift+Arrow,
  Shift+Space and Ctrl/Cmd+A no longer check or uncheck a disabled descendant
  ([#2745](https://github.com/tutkli/forty-cdk/issues/2745)). The cascade wrote the whole subtree,
  so a locked child was granted or revoked through its parent, and pressing Ctrl/Cmd+A twice removed
  a preselected disabled node. A mounted disabled node now keeps its state, still counts toward its
  ancestors (a parent whose locked child is unchecked reads `mixed` and stays out of `[(value)]`),
  and a parent still toggles in both directions. A disabled ancestor's own entry no longer follows
  its children either. A disabled node in a collapsed subtree is unknown to the tree and is still
  written; leave it out of `descendantsOf` to protect it there.

- **Virtualization** — a focused row stays mounted when a scroll or a keyed reorder takes it out of
  the rendered window ([#2736](https://github.com/tutkli/forty-cdk/issues/2736)). `*forVirtualFor`
  removed it and focus fell to `<body>`, against its own documentation. The row is recycled once
  focus leaves it; a keyed row follows its item through a reorder, and an index-keyed row stays at
  its index.

- **Table** — `[(columnWidths)]` on `<for-table-body>` sizes every displayed column it holds a width
  for, `resizable` or not ([#2744](https://github.com/tutkli/forty-cdk/issues/2744)). Only a stamped
  resize handle published `--for-table-col-<name>-width`, so a non-resizable column ignored the map,
  against the declarative-columns guide, and turning `resizable` off snapped every column back to
  its fallback track while the map still held its width. The body now owns the var, and a handle
  only reports changes into the map.

- **Table** — Escape in an entered cell leaves an overlay above the grid to close first, and the
  row-lift chord on a row that cannot lift does nothing
  ([#2744](https://github.com/tutkli/forty-cdk/issues/2744)). Escape used to leave the cell and move
  focus out of the widget, so a tooltip on the widget closed only as a side effect and a
  hover-opened one stayed open. An overlay that contains the grid, such as a dialog around it, still
  lets the first Escape leave the cell. Shift+Enter / Ctrl+Space on a `[dragDisabled]` row, or one
  with no `[forDraggable]`, emitted `cellActivate` or toggled the row's selection.

- **Table, Table virtualization** — a keyboard row drop under `[forTableVirtualized]` made after
  scrolling away from the target moves focus to the dropped row
  ([#2737](https://github.com/tutkli/forty-cdk/issues/2737)). It waited for the window to cover the
  target, so focus stayed on the row that slid into the lifted slot. Only a cancel, which scrolls
  back to the origin, waits now.

- **Tooltip, Popover, Hover card, Menu, Select** — the arrow and an item-aligned select's
  `data-position` hold through the exit animation
  ([#2738](https://github.com/tutkli/forty-cdk/issues/2738)). The reset run as soon as `open` turned
  `false` stripped the arrow's inline position and its `data-side` / `data-placement`, so during
  `animate.leave` it dropped into the content's text flow, and a selector scoped to
  `[data-position='item-aligned']` stopped matching.

- **Drawer** — with `scaleBackground`, the `[forDrawerWrapper]` animates back on close instead of
  snapping ([#2751](https://github.com/tutkli/forty-cdk/issues/2751)). Its transform reverts through
  the wrapper's own transition, and its other inline styles and the body colour are restored once
  that transition settles. Reduced motion still reverts at once.

- **Date range field, Time range field** — an endpoint entered outside `[min, max]` shows its
  clamped value once focus leaves it ([#2750](https://github.com/tutkli/forty-cdk/issues/2750)).
  While the other endpoint was incomplete it kept the unclamped entry after blur, then jumped to the
  clamped value while the user typed in the other group.

- **OTP input** — a paste with no accepted character leaves the code alone
  ([#2750](https://github.com/tutkli/forty-cdk/issues/2750)). A paste whose filtered text was empty
  (every character rejected, an empty clipboard, or a `pasteTransformer` returning `''`) cleared the
  code and moved the caret to the start. It now leaves the value, the input and the selection
  untouched, and fires `(reject)` only when it held a rejected character.

- **Progress, Meter** — a non-finite number no longer reaches `aria-value*`, `data-*` or the
  indicator's percentage ([#2755](https://github.com/tutkli/forty-cdk/issues/2755)). As on
  `<progress>`, a non-finite `value` makes `[forProgress]` indeterminate, so
  `loaded() / total() * 100` read while `total()` is `0` shows a busy bar instead of `NaN`. As on
  `<meter>`, `[forMeter]` reads a non-finite `value` as `0`, a non-finite `min` / `max` as `0` /
  `100`, and a non-finite `low` / `high` / `optimum` as unset.

- **Toast** — `[forToastClose]` on a toast shown with `dismissible: false` now carries
  `aria-disabled="true"` and `data-disabled`
  ([#2747](https://github.com/tutkli/forty-cdk/issues/2747)). In a custom template that renders it
  unconditionally, the button was enabled and announced while pressing it did nothing. It stays
  focusable and still does nothing. The README's custom-template examples now leave it out of such a
  toast with `@if (toast.config.dismissible !== false)`, as the built-in shape does.

- **Toast docs** — the hero and the other toast examples no longer close every toast in the app when
  they are destroyed ([#2747](https://github.com/tutkli/forty-cdk/issues/2747)). Their teardown
  called `ForToastManager.dismissAll()`, so pasting one into a routed page dismissed the app's other
  toasts, an Undo toast among them, on every navigation away. Each example now keeps the refs
  `show()` returns and dismisses only those.

- **Scroll area** — `[forScrollAreaCorner]` now reflects `data-state` (`visible` / `hidden`) and
  reads `visible` only while both scrollbars do
  ([#2746](https://github.com/tutkli/forty-cdk/issues/2746)). Under `type="hover"` and
  `type="scroll"` the corner stayed painted while both bars faded and carried no attribute to fade
  it with, although the README said it showed only with both scrollbars. A fade keyed off
  `[data-state='hidden']` now covers the corner too; it is still mounted whenever both axes
  overflow.

- **Drag and drop** — with `[animateReorder]`, `data-drag-animating` and the settling preview now
  last exactly as long as the item's or the preview's own `transform` transition
  ([#2748](https://github.com/tutkli/forty-cdk/issues/2748)). The first `transitionend` of any
  property, or one bubbling up from a descendant, used to end the wait or use it up, so a row with a
  second transition (a hover background, a fade, an animated child icon) lost the hook mid-flight or
  kept it past its transition, and `data-drag-animating` was removed after a fixed 500 ms whatever
  the CSS said. The fallback for a `transitionend` that never arrives is now timed from the computed
  transition, and with no transition configured `data-drag-animating` clears at once.

- **Carousel docs** — the "Multiple slides per view" section no longer promises that `loop` wraps
  once the last visible set is reached ([#2740](https://github.com/tutkli/forty-cdk/issues/2740)).
  Navigation steps one slide at a time and `containScroll` is off under `loop`, so a looping
  multi-slide carousel pages into partly empty views and wraps only after the last slide. The README
  says so and points to `containScroll` for a flush last page.

- **Combobox, Listbox, Drag and drop, form-control docs** — README snippets and API rows match the
  code ([#2734](https://github.com/tutkli/forty-cdk/issues/2734)). Both picker-anatomy combobox
  examples name their `role="combobox"` trigger through `aria-labelledby`, the listbox wrapper
  example puts its options directly in the host, the drag-and-drop README describes the
  window-to-absolute index mapping instead of an internal helper, and every form-control API table
  types `errors` as `input<readonly FieldValidationError[]>`.

### Performance

- **Select, Combobox, Listbox, Dropdown menu, Context menu, Menu, Popover, Tooltip, Hover card, Date
  picker, Time picker** — mounting or unmounting N triggers costs O(N) instead of O(N²)
  ([#2753](https://github.com/tutkli/forty-cdk/issues/2753)). The registry behind them copied its
  handle array on every add and remove.

- **Time picker** — picking a time on an open picker formats no label and keeps every option's value
  object ([#2753](https://github.com/tutkli/forty-cdk/issues/2753)). The slot list used to be
  rebuilt from the value, so every pick reformatted every slot.

- **Calendar** — a key move inside the visible month no longer rebuilds the grid, reformats its
  labels or re-runs `isDateUnavailable` ([#2741](https://github.com/tutkli/forty-cdk/issues/2741)).

- **Table virtualization** — inside an ancestor scroller, `[forTableVirtualized]` measures its
  scroll margin only after something that can move the table changed, in the read phase, instead of
  reading two bounding boxes on every render
  ([#2737](https://github.com/tutkli/forty-cdk/issues/2737)).

## [0.42.0] - 2026-11-08

### Added

- **Drag and drop, Virtual reorder, Table** — `[forDraggable]` takes a `textValue` input that names
  the item in the live announcements, and `announceLift`, `announceMove` and `announceDrop` in
  `ForDragDropDefaults` receive a fourth argument, `ForDragDropAnnouncementContext`
  (`{ list, transfer }`, exported from `forty-cdk/defaults` and `forty-cdk/drag-drop`)
  ([#2717](https://github.com/tutkli/forty-cdk/issues/2717)). `list` is the target list's
  `aria-labelledby` / `aria-label` name, never its items' text, and `transfer` says whether the item
  changed lists, so a localized override can name the destination. A three-parameter override still
  compiles. `[forDropList]`, `[forVirtualReorder]` and `[forTableRowReorder]` read `textValue`; the
  drag-drop README's `### Item names` section gives the full name order.

- **Listbox, Select, Menu** — `[forListboxOption]`, `[forSelectOption]` and `[forMenuSubTrigger]`
  take a `textValue` input that overrides the text typeahead matches, as `[forMenuItem]` already did
  ([#2754](https://github.com/tutkli/forty-cdk/issues/2754)). An empty value falls back to the
  accessible text, and the displayed label is unchanged. On Select, typeahead now resolves the
  option's `textValue`, then `[itemToLabel]` of its value, then its accessible text, on the open
  listbox, the closed trigger and the virtualized path alike. Before, `[itemToLabel]` was ignored,
  so an option whose text opened with an icon or a flag could not be reached by its first letter.

- **Time picker** — a printable key on the closed `[forTimePickerTrigger]` selects the next matching
  slot in place and leaves the picker closed, as a closed Select does
  ([#2754](https://github.com/tutkli/forty-cdk/issues/2754)). It matches the slot's typeahead text
  (`6` reaches `06:00`), skips disabled slots and starts after the selected one. A disabled or
  read-only picker ignores the key. Both anatomies.

- **Listbox** — `[forListboxVirtualized]` takes a `[selectedIndex]` hint, as Select's virtualized
  path already did, so focus entering a virtualized listbox can land on a committed option that was
  never rendered ([#2718](https://github.com/tutkli/forty-cdk/issues/2718)). It places the option
  only: `value` / `[(value)]` stay authoritative.

- **Tree** — a drop position that `[canDrop]` refuses is now visible and announced
  ([#2714](https://github.com/tutkli/forty-cdk/issues/2714)). The anchor row carries
  `data-drop-invalid` beside `data-drop-position`, the `ForTreeDropIndicator` gains `valid`, and a
  keyboard move onto a refused position announces `dragAnnounceInvalid` instead of the move. The
  tree README's drop-indicator recipe styles the invalid line.

### Changed

- **Input, Textarea, Search, Number input, OTP input — BREAKING.** These controls no longer emit
  `aria-required` ([#2731](https://github.com/tutkli/forty-cdk/issues/2731)). The native `required`
  attribute they now carry (see Fixed) already exposes the field as required to assistive
  technology, the same single channel `disabled` uses. Styles keyed on `[aria-required]` on these
  hosts move to `:required` or `[required]`. On the OTP input the attribute lands on the injected
  `<input>`.

- **Select, Time picker, Date picker, Date range picker — BREAKING.** Escape no longer marks the
  control touched ([#2732](https://github.com/tutkli/forty-cdk/issues/2732)). It leaves focus in the
  control, so it now matches the Combobox: an outside press, outside focus, a pick and focus leaving
  the control touch it, Escape does not. On the date pickers `close()` no longer marks the control
  touched, and `ForDatePickerContext.requestClose` takes the dismissal channel
  (`'escape' | 'pointerDownOutside' | 'focusOutside'`). **Code that calls `requestClose()` through
  `FOR_DATE_PICKER_CONTEXT` must pass the channel.**

- **Every primitive with a `dir` input — BREAKING.** The root host carries a `dir` attribute only
  when a direction is set through `[dir]` or declared by an ancestor or `<html dir>`
  ([#2725](https://github.com/tutkli/forty-cdk/issues/2725)). Before, a root with nothing declared
  above it wrote `dir="ltr"` on itself, which overrode a CSS `direction: rtl` inside the root.
  Keyboard semantics are unchanged: with nothing declared they still resolve left to right. Styles
  keyed on `[dir="ltr"]` on a root host move to `:dir(ltr)`. The range-field endpoint groups follow
  the same rule.

- **Button, Toolbar — a `(click)` bound on a disabled item no longer runs**
  ([#2733](https://github.com/tutkli/forty-cdk/issues/2733)). Before, a disabled `[forButton]`,
  `[forToolbarButton]` or `[forToolbarLink]` suppressed `(activate)` and its own handling, but a
  template `(click)` on the element still fired for a press on the host or on a child such as an
  icon. While disabled, the click's default is now prevented and its propagation stopped before any
  listener on the element or its descendants runs, so it no longer reaches listeners on ancestors
  either. On the link a middle-click `(auxclick)` is blocked too; other buttons' `auxclick` pass
  through.

- **Menu, Dropdown menu, Context menu, Menubar — a sub-trigger takes focus when the pointer rests on
  it**, like every other menu item ([#2727](https://github.com/tutkli/forty-cdk/issues/2727)).
  Before, it showed the highlight while focus stayed on the item focused earlier, so Enter or
  ArrowDown acted on that item. A hover-open still never moves focus into the submenu.

- **Menubar — BREAKING.** A vertical bar opens its menus beside the trigger
  ([#2728](https://github.com/tutkli/forty-cdk/issues/2728)). Before, every menu opened below its
  trigger. `ForMenubarDefaults.side` is now `FloatingSide | null` with a `null` fallback that
  follows the bar's layout: `'bottom'` on a horizontal bar, `'right'` on a vertical one in LTR and
  `'left'` in RTL. A scope or trigger `side` still wins, so **set `side: 'bottom'`** to keep the old
  placement. Inside a menu of a vertical bar, the arrow pointing back at the bar closes the menu and
  returns focus to its trigger, from a top-level item and from a sub-trigger's close-parent key;
  before, it opened the neighbouring menu, wrapping with `loop`. The away arrow does nothing on a
  plain item and still opens a sub-trigger's submenu. `MenuSiblingNavigator` (`forty-cdk/shared`)
  gains `orientation`. **Code that reads the resolved `side` from `FOR_MENUBAR_DEFAULTS` must handle
  `null`, and an implementation of `MenuSiblingNavigator` must add `orientation`.**

- **Dialog, Drawer — a managed dialog or drawer stops being modal at `close()`**
  ([#2722](https://github.com/tutkli/forty-cdk/issues/2722)). With `animateLeave`,
  `ForDialogManager` and `ForDrawerManager` now release the scroll lock, the inert siblings and the
  dismissible layer and return focus when the close is requested; only removing the host waits for
  the exit animation. Before, all of it waited for the animation, so an Escape during it reached
  nothing and `closeAll()` with exits of different lengths could leave focus on `<body>`. A dialog
  or drawer opened from a toast action now returns focus to the next toast, the element focus left
  when F6 entered the viewport, or the viewport itself, instead of `<body>`.

- **Drag and drop, Virtual reorder, Table, Listbox — the default move and drop announcements name
  the target list on a transfer** ([#2717](https://github.com/tutkli/forty-cdk/issues/2717)): "Buy
  milk, moved to Done, position 1 of 3." and "Buy milk, dropped in Done, position 1 of 3.", with
  "another list" when the target has no name. Before, they read "moved to position 1 of 3."
  whichever list the item landed in. A move within one list reads as before.

- **Virtual reorder — Tab cancels a keyboard lift** and keeps focus on the row, as in the other
  reorders ([#2714](https://github.com/tutkli/forty-cdk/issues/2714)). Before, Tab was unmapped and
  left the viewport mid-lift.

### Fixed

- **Field, Input, Textarea, Search, Number input, OTP input** — a bound `[required]`, or a
  `[formField]` whose schema marks the field required, now reaches the native element as `required`
  ([#2731](https://github.com/tutkli/forty-cdk/issues/2731)). Before, the directive's own `required`
  input claimed the binding and nothing wrote it back, so `:required` / `:invalid` never matched and
  a native `<form>` submitted the empty field. A static `required` written in the template survives
  a bound `false`.

- **Checkbox, Switch, Toggle, Toggle group, Radio group, Listbox, Select, Combobox, Slider, Date
  field, Date picker, Time field, Time picker** — a required control whose value reaches a native
  `<form>` only through hidden inputs now blocks submission while it is empty
  ([#2761](https://github.com/tutkli/forty-cdk/issues/2761)). Before, nothing in it took part in
  constraint validation, so `form.checkValidity()` read `true` with nothing selected. While
  `required`, the control mounts one unnamed, visually hidden
  `<input required tabindex="-1" aria-hidden="true">` after its host, filled while the control has a
  value. It submits nothing, follows the control's disabled state and a native reset, and hands the
  focus the browser gives it when reporting the error on to the control, so `form:invalid` matches
  and the user lands on the control. The range fields and the date range picker do the same. A style
  that relies on the host being its parent's last child now sees that sibling.

- **Checkbox, Switch, Toggle, Date picker, Time picker** — touch is marked at the right moment
  ([#2732](https://github.com/tutkli/forty-cdk/issues/2732)). Checkbox, Switch and Toggle mark
  touched on activation as well as on blur, so a pointer toggle in WebKit, or in Firefox on macOS,
  where a pressed `<button>` takes no focus, now touches the control. A Date picker or Time picker
  in the field anatomy no longer marks touched when focus moves between its segments and its
  trigger; leaving the picker still does.

- **Select, Combobox, Dropdown menu, Context menu, Menubar, Menu, Date picker, Date range picker,
  Time picker, Drag and drop** — in an app that sets `direction: rtl` in CSS and no `dir` attribute,
  the portaled listbox, menu, calendar or slot list, and a drag preview lifted from a
  `[forDropList]`, are no longer stamped `dir="ltr"`
  ([#2725](https://github.com/tutkli/forty-cdk/issues/2725)). They inherit the page's direction
  where they land, as the 0.34.0 entry already said they did. A `dir` declared on an ancestor or on
  `<html>` is still stamped on them.

- **Listbox, Select, Time picker, Menubar, Tree, Combobox, Tabs, Toolbar, Toggle group, Radio group,
  Stepper, Carousel, Drag and drop** — an item disabled or removed while it holds focus no longer
  strands the keyboard ([#2719](https://github.com/tutkli/forty-cdk/issues/2719)). Arrow keys, Home
  / End and typeahead on a focused disabled Select, Time picker or Listbox option, Menubar trigger
  or Tree item move on as they do from an enabled one; activation stays blocked. A read-only
  Combobox chip blocks only Backspace and Delete, so its arrows and Escape work again. Removing the
  focused item of a Listbox, Tabs, Toolbar, Toggle group, Stepper, drop list, Menubar, Radio group
  or Carousel moves focus to the nearest remaining item instead of dropping it on `<body>`; a
  pointer drop in a drop list still never moves focus. While a disabled item holds focus, Tab and
  Shift+Tab leave the group.

- **Popover, Select, Time picker, Date picker, Combobox, Dropdown menu, Context menu, Menu** — a
  surface closed by an outside press or a Tab out and reopened while still mounted returns focus to
  its trigger on its next close ([#2721](https://github.com/tutkli/forty-cdk/issues/2721)). Before,
  the skip that first close applied lasted for the whole mount, so focus stayed where it was. In a
  Combobox with a `[forComboboxTrigger]`, Tab from the input inside the panel now leaves past the
  trigger and Shift+Tab lands on it, as from the other pickers; with `dismissible` off, that Tab
  still moves focus to the trigger but no longer closes the panel. The `returnFocus` JSDoc and the
  README rows of these roots name the outside-press and Tab exceptions.

- **Date field, Time field, Calendar, Date picker, Time picker, Menu, Menubar, Navigation menu,
  Combobox, Slider, Pane resizer, Table, Listbox, Tree** — browser chords pass through the library's
  key handlers ([#2720](https://github.com/tutkli/forty-cdk/issues/2720)). A date or time segment no
  longer types under a Ctrl, Meta or Alt shortcut (Ctrl+P no longer flips the day period, Ctrl+1 no
  longer types an hour), and Alt or Meta with an arrow, Home or End no longer moves a segment or a
  calendar cell; Ctrl+Enter no longer selects a cell. Alt or Meta with a horizontal arrow is left to
  the browser's history navigation on a submenu trigger, a menubar or navigation menu trigger, a
  combobox chip, a slider thumb, a pane or table column resizer, and a lifted listbox, table row or
  tree node reorder. AltGraph still types, Ctrl+Backspace / Delete and Ctrl+arrows on a segment
  behave as before, and Alt+ArrowDown still opens a menubar menu.

- **Dialog, Drawer, Popover, Table, and every overlay** — focus management agrees with the browser
  on what can take focus ([#2726](https://github.com/tutkli/forty-cdk/issues/2726)). The focus
  trap's initial focus and Tab wrap, a non-modal dialog's first-focusable fallback, a popover's Tab
  out and a grid table's F2 entry and Tab cycle skip controls disabled by a `<fieldset disabled>` (a
  `[forFieldset] [disabled]="true"` included, with the first-`<legend>` exception), the content of a
  closed `<details>` outside its `<summary>`, and anything under `content-visibility: hidden`. Focus
  moving into an `<iframe>` rendered in an open shadow root outside the surface, such as an embedded
  video or payment field, now dismisses a surface on the focus-outside channel, as a frame in the
  light DOM already did.

- **Drag and drop, Virtual reorder, Table** — a row or header that receives its directives through
  `hostDirectives` or a subclass drags and sorts like a template one
  ([#2716](https://github.com/tutkli/forty-cdk/issues/2716)). Before, `[forTableRowReorder]`,
  `[forVirtualReorder]` and the table header pieces found the pressed item by its selector
  attribute, which such a host does not render: a pointer drag never pinned the row, so auto-scroll
  recycled it and cancelled the drag, a press on another row did not cancel a keyboard lift, and a
  header composing `ForTableHeaderCell`, `ForTableSortHeader` and `ForDraggable` both lifted and
  sorted on Space. A press outside a row's `[forDragHandle]` no longer pins the row, cancels a
  running scroll or swallows Escape.

- **Popover, Tooltip, Hover card, Select, Time picker, Date picker, Combobox** — on a root with
  several triggers, each trigger owns the surface it opened
  ([#2723](https://github.com/tutkli/forty-cdk/issues/2723)). Anchoring, labelling and return focus
  follow the trigger that opened or last claimed the surface, with the newest one as the fallback,
  and every trigger is exempt from outside dismissal, so a press on an older trigger no longer
  closes the surface and reopens it. Each trigger renders its own id instead of all of them sharing
  the root's, and that id no longer changes when the trigger's explicit root input changes. With no
  trigger registered, `triggerId()` is `''` and the content carries no `aria-labelledby`, where it
  used to name an id no element carried. A Tooltip adds `aria-describedby` only to the trigger it is
  open on.

- **Date adapter, Calendar, Date field, Time field, Date picker, Time picker** — dates format in the
  Gregorian calendar and in the locale's digits
  ([#2730](https://github.com/tutkli/forty-cdk/issues/2730)). `createFormatterCache` now builds
  every formatter with `calendar: 'gregory'`, so the three shipped adapters, and any adapter on the
  factory, name Gregorian months and years under locales such as `th-TH` or `fa-IR`; a `calendar` in
  the options still opts out. Segment text, the calendar's day labels, view headings and year range,
  and the year picker render in the locale's digits beside localized siblings, while
  `aria-valuenow`, the value and the hidden input stay Latin. Each `CalendarYearOption` gains a
  `label` with the year in those digits, and `[forCalendarYearSelect]` renders it: **render
  `y.label` instead of `y.value`** in a year cell to match. See
  [docs/date-adapters.md](docs/date-adapters.md).

- **Hover card, Tooltip** — a hover surface stays in step with what happens around it
  ([#2724](https://github.com/tutkli/forty-cdk/issues/2724)). A menu or popover opened from inside
  the content keeps the surface open past `closeDelay` and lets it close once that overlay closes
  with the pointer elsewhere. Escape while an open is pending cancels it, unless it belongs to an
  IME composition. A trigger removed from the DOM is no longer kept referenced by its root.

- **Listbox, Tree, Table, Virtual reorder, Drag and drop** — a keyboard reorder lift owns its list
  until it ends ([#2714](https://github.com/tutkli/forty-cdk/issues/2714)). In `[forListboxReorder]`
  and `[forTreeNodeDrag]`, a press on another item cancels the lift through its announced cancel
  path, and a press on the lifted item is refused, as the table and virtual reorders already did. In
  all four, a key the lifted drag maps to no action no longer reaches the collection, so Ctrl/Cmd+A
  cannot select mid-lift; browser chords, function keys and IME keys keep their default.

- **Menu, Dropdown menu, Context menu, Menubar** — an open submenu closes with its parent
  ([#2727](https://github.com/tutkli/forty-cdk/issues/2727)). Closing the root by any path,
  including a consumer write of `false` and, on a menubar, switching to another menu, now closes
  every open submenu, deepest first, and a `[forMenuSub]` bound with `[(open)]` reports `false`.
  Before, the submenu's model stayed `true` and it remounted with the next open. A submenu opened
  through `[(open)]` now takes part in this too. Crossing a sibling sub-trigger on the way to an
  open submenu's content no longer opens the sibling while the grace corridor is armed; resting on
  it once the corridor ends still does.

- **Drag and drop, Tree, Listbox, Virtual reorder, Drawer, Toast** — touch and native drag no longer
  fight the gesture ([#2715](https://github.com/tutkli/forty-cdk/issues/2715)). A press on an image
  or a link inside a tree node or a listbox option no longer starts the browser's native drag and
  aborts the reorder; every pointer drag now suppresses it while its press is tracked. A top or
  bottom drawer, or a toast, whose own surface scrolls can be scrolled by touch, and
  `[forDrawerHandle]` sets `touch-action: none` only while the swipe is armed.
  `[forTreeNodeDragHandle]` sets `touch-action: none` unless the drag, the tree or the node is
  disabled. Handle-less draggable items keep `touch-action: none`, so **add a `[forDragHandle]`**
  for a list that must also pan by touch, as the drag-drop and virtual-reorder READMEs now show.

- **Date picker** — a date-time picker handles a time set before any day
  ([#2729](https://github.com/tutkli/forty-cdk/issues/2729)). The time lands on today clamped into
  `[minDate, maxDate]`, the day the calendar focuses, and is then clamped as a full instant. Before,
  with `minDate` tomorrow, typing 14:30 produced tomorrow at 00:00. `reset()`, and with it a Signal
  Forms `form().reset()`, now also resets a projected `[forTimeField]` or `[forTimePicker]`, so a
  partly typed time is dropped.

- **Drag and drop, Virtual reorder, Table, Listbox** — the item a drag announcement names is the one
  a screen reader would name ([#2717](https://github.com/tutkli/forty-cdk/issues/2717)): a non-empty
  override, then the `aria-labelledby` text, then `aria-label`, then the text content with a space
  between elements. Before, `<strong>Write report</strong><span>Friday</span>` read "Write
  reportFriday" and an icon-only item named by `aria-label` read as empty. A keyboard step that
  cannot move, such as ArrowUp, Home or PageUp on the first row, no longer announces or scrolls.

- **Listbox, Select, Tree** — a virtualized root follows the same rules as its DOM-focus path
  ([#2718](https://github.com/tutkli/forty-cdk/issues/2718)). Focus entering a virtualized Listbox
  or Tree resumes on the option it left, else on the committed selection, and only then on the
  rendered window, scrolling to it when needed. A forward Tab that commits a virtualized Select
  moves on past the trigger instead of dropping focus on `<body>`. A press on a read-only
  virtualized option focuses it without selecting. A `selectionFollowsFocus: true` scope default no
  longer throws `FORCDK-CORE-009` on a virtualized root, which does not inherit it; a `true` bound
  on a single-select virtualized root still throws.

- **Tree** — a virtualized tree moves like the roving one
  ([#2713](https://github.com/tutkli/forty-cdk/issues/2713)). ArrowLeft goes to the node's real
  parent and ArrowRight into an open parent goes to its first enabled child, scrolling to a row that
  was never rendered. `aria-activedescendant` names the row that shows the active node, so a
  recycled row is never active and the id follows the node when the list shifts, and focus
  re-entering the tree resumes on that node at its new position.

- **Drawer** — an application destroyed with a scaled drawer open restores the wrapper's scale and
  the `<body>` styles ([#2712](https://github.com/tutkli/forty-cdk/pull/2712)).

## [0.41.1] - 2026-10-22

### Fixed

- **Combobox** — an open combobox with a `[forComboboxList]` mounted and no `[forComboboxContent]`
  no longer warns `FORCDK-CORE-014` ([#2702](https://github.com/tutkli/forty-cdk/issues/2702)). That
  is the shape for a combobox embedded in a panel it does not own, such as a popover's: the input's
  `aria-controls` names the list and Escape on the input closes it, so nothing the warning describes
  happens. It still warns when neither piece is mounted. The combobox README's overlay section now
  describes this shape.

### Performance

- **Dropdown menu, Context menu, Menubar, Popover, Tooltip, Hover card, Combobox, Date picker, Time
  picker** — no longer retain Select's item-aligned positioner
  ([#2701](https://github.com/tutkli/forty-cdk/issues/2701)). The overlay shell these surfaces share
  referenced it statically, so a production build kept it whether or not the application used a
  Select. A dropdown menu or combobox example drops about 2.4 kB minified, 0.7 to 0.8 kB gzip. An
  application with a Select on any route still loads it once in the shared chunk.

## [0.41.0] - 2026-10-22

### Added

- **Dialog, Drawer** — a component opened by `ForDialogManager` / `ForDrawerManager` can declare the
  data it reads and the result it closes with, once, as
  `declare readonly [FOR_DIALOG_CONTRACT]: ForDialogContract<D, R>` (`FOR_DRAWER_CONTRACT` /
  `ForDrawerContract` for a drawer) ([#2694](https://github.com/tutkli/forty-cdk/issues/2694)).
  `open(component, { data })` then infers both from the component: a `data` that is not a `D` fails
  to compile and the returned ref is a `ForDialogRef<R>`. `injectDialogData<C>()` /
  `injectDrawerData<C>()` called with such a component returns `D | null`. Explicit type arguments
  still win, and passing `open<C, R>` no longer silently resets `D` to `unknown` for a component
  with a contract. A component that declares nothing, and `injectDialogData<T>()` with a plain data
  type, keep their previous types. `ForDialogDataOf<C>` / `ForDialogResultOf<C>` and the drawer pair
  read the two types off a component.
- **Popover, Tooltip, Hover card, Select, Combobox, Date picker, Time picker, Dropdown menu, Menu,
  Menubar, Navigation menu** — a surface that is still open after a render with no content piece
  mounted warns `FORCDK-CORE-014` in dev mode
  ([#2622](https://github.com/tutkli/forty-cdk/issues/2622)). The trigger already reads open and
  points at a content id no element carries, and Escape and outside presses only reach a mounted
  surface, so the surface stayed stuck until the next trigger press with nothing reported. The
  warning names the missing piece and the `@if` from the primitive's README, fires once per entry
  into the state, and stays silent while the surface is closed, on the server and in a production
  build. The context menu keeps its own `FORCDK-CONTEXT-MENU-002`, since its trigger closes such an
  open itself.

### Changed

- **Popover, Tooltip, Hover card, Date picker — BREAKING.** `registerTrigger` and
  `unregisterTrigger` leave `ForPopoverContext`, `ForTooltipContext`, `ForHoverCardContext`,
  `ForDatePickerContext` and the `ForPopover`, `ForTooltip`, `ForHoverCard`, `ForDatePicker` and
  `ForDateRangePicker` roots ([#2399](https://github.com/tutkli/forty-cdk/issues/2399)), and
  `triggerId` on those roots is a read-only `Signal<string>`. The trigger directive registers itself
  and the root derives its trigger, so code that called the methods through an injected context no
  longer compiles. A provider of `FOR_TOOLTIP_CONTEXT` must now alias it to the root
  (`useExisting`); any other value fails in dev mode with `FORCDK-CORE-007`, as it already did for
  the other three tokens. **Migrate** by rendering the primitive's trigger directive, or composing
  it through `hostDirectives`, instead of registering an element by hand.

- **Shared, Select, Time picker, Combobox — BREAKING.** `ListboxOverlayContext` (`forty-cdk/shared`)
  and `ForTimePickerContext.overlay` no longer declare `registerTrigger` / `unregisterTrigger`
  ([#2399](https://github.com/tutkli/forty-cdk/issues/2399)). The `[forSelectTrigger]`,
  `[forTimePickerTrigger]` and `[forComboboxTrigger]` directives register themselves and the root
  derives its trigger, so **drop any call** made through an injected context. A provider of
  `FOR_TIME_PICKER_CONTEXT` that is not the root now also fails in dev mode with `FORCDK-CORE-007`
  when it reaches `[forTimePickerTrigger]`.

- **Menu, Dropdown menu, Context menu — BREAKING.** `ForMenuContext` (`forty-cdk/shared`),
  `ForContextMenuContext` and the `ForDropdownMenu`, `ForContextMenu`, `ForMenu` and `ForMenuSub`
  roots no longer declare `registerTrigger` / `unregisterTrigger`
  ([#2399](https://github.com/tutkli/forty-cdk/issues/2399)). `[forDropdownMenuTrigger]`,
  `[forContextMenuTrigger]` and `[forMenuSubTrigger]` register themselves as openers and the menu
  resolves the one that opened it, so **drop any call** made through an injected context or a root
  reference.

- **Listbox** — `[forListboxController]`'s `forListboxController` is no longer `input.required`
  ([#2399](https://github.com/tutkli/forty-cdk/issues/2399)). A binding written in a template is
  still checked against `ForListboxContext<T>`, but a controller composed through `hostDirectives`
  without one no longer fails to compile with NG8008 and throws `FORCDK-CORE-010` in dev mode
  instead, as an unbound `[forListboxOption]` value already does. Rebinding the input to another
  listbox moves the controller there.

- **Calendar — BREAKING.** `headingId` names the grids only through `[forCalendarHeading]`
  ([#2681](https://github.com/tutkli/forty-cdk/issues/2681)). A heading of your own that took its
  `id` from `ForCalendarContext.headingId`, such as `<h2 [id]="cal.headingId()">`, used to name the
  day, month and year grids, which pointed at that id unconditionally. They now point at it only
  while a `[forCalendarHeading]` is mounted, so such a heading leaves them unnamed. **Put
  `[forCalendarHeading]` on that heading, or write a static `aria-labelledby` pointing at it on each
  grid.**

### Fixed

- **Popover, Tooltip, Hover card, Date picker** — a root with two triggers keeps the one still
  mounted when the newer one unmounts ([#2399](https://github.com/tutkli/forty-cdk/issues/2399)).
  The root forgot both, so a popover closed afterwards returned focus to the body instead of the
  remaining trigger.

- **Select, Time picker, Combobox** — the same fallback for the triggers these roots register
  ([#2399](https://github.com/tutkli/forty-cdk/issues/2399)): closing returns focus to the trigger
  still mounted instead of to the body, and an open combobox keeps its picker anatomy, named by that
  trigger.

- **Calendar** — a calendar with no `[forCalendarHeading]` no longer ships a dangling
  `aria-labelledby` on its grids ([#2681](https://github.com/tutkli/forty-cdk/issues/2681)). The
  day, month and year grids pointed at a heading id `[forCalendar]` mints whether or not a heading
  exists, so on the server and in the browser they referenced a missing element and stayed unnamed.
  They now emit `aria-labelledby` only while a `[forCalendarHeading]` is mounted, the only piece
  that registers a heading, and pair with one declared after the grid or mounted later. **Without a
  heading, name each grid yourself** with a static `aria-labelledby` pointing at your own title or
  an `aria-label`, as the README now says.

### Performance

- **Dialog, Drawer, Navigation menu** — a root service that injects `ForDialogManager` or
  `ForDrawerManager` no longer puts the positioning engine and `@floating-ui/dom` in the initial
  chunk ([#2693](https://github.com/tutkli/forty-cdk/issues/2693)). Everything only a
  trigger-anchored overlay composes moved out of the internal `forty-cdk/core-overlay` entry point
  into a new internal `forty-cdk/core-anchored` one, so the `core-overlay` FESM these three
  primitives load drops from 102,514 to 46,387 bytes.

- **Input** — `[forTextarea]` runs its autosize and overflow measurement after render, writing the
  height and reading `scrollHeight` / `clientHeight` in separate phases, so it no longer forces a
  layout in the middle of change detection ([#2698](https://github.com/tutkli/forty-cdk/pull/2698)).

## [0.40.0] - 2026-10-20

### Added

- **Id salt** — `FOR_ID_SALT` and `provideForIdSalt` are published from a new `forty-cdk/id-salt`
  entry point that imports nothing but `@angular/core`
  ([#2384](https://github.com/tutkli/forty-cdk/issues/2384)). Imported from `forty-cdk/shared`, the
  provider the multi-app recipe puts at the application root pulled the shared core and core-overlay
  chunks and `@floating-ui/dom` into `main`: 283,812 B against 223,655 B on a four-lazy-route
  production build. `forty-cdk/shared` still re-exports the same objects, so existing imports keep
  compiling; **import from `forty-cdk/id-salt`** to keep those chunks lazy. A salt containing
  whitespace still throws `FORCDK-CORE-012` in dev mode.

- **Toast** — `ForToastConfig.action` takes an `altText` that the default toast shape binds to its
  `[forToastAction]` ([#2364](https://github.com/tutkli/forty-cdk/issues/2364)), so a time-limited
  toast opened through `ForToastManager` can voice its recovery hint (`'Undo (Cmd+Z)'`). It is
  appended to the announcement (`title. description. altText`), as `[altText]` already was on a
  hand-written action.

- **Testing** — `provideForDialogTesting()` and `provideForDrawerTesting()` take `dismissible`,
  `modal` and `alert`, plus `side` for a drawer, as the `open()` config does
  ([#2382](https://github.com/tutkli/forty-cdk/issues/2382)). How the options you leave out now
  resolve is under Changed.

### Changed

- **Shared, Time picker — BREAKING.** `ListboxOverlayContext` (`forty-cdk/shared`) and
  `ForTimePickerContext.overlay` no longer declare `handleTypeahead`
  ([#2355](https://github.com/tutkli/forty-cdk/issues/2355)). Only `[forSelectOption]` and
  `[forTimePickerOption]` call it, and it now sits on the internal tier with no semver guarantee.
  **Drop any call** made through an injected `FOR_TIME_PICKER_CONTEXT`; printable keys on a focused
  option still run the typeahead.

- **Menu — BREAKING.** `[forMenuItemIndicator]` no longer accepts `[forceMount]`
  ([#2387](https://github.com/tutkli/forty-cdk/issues/2387)). Like `[forSelectIndicator]`,
  `[forComboboxIndicator]` and `[forListboxOptionIndicator]`, it is hidden while its item is
  unchecked; the input only toggled `display`, so an `animate.leave` on the indicator never ran.
  **Delete the binding**, and wrap the indicator in a fixed-width element of your own to keep a
  checkmark column aligned
  ([docs/selected-indicator-pattern.md](docs/selected-indicator-pattern.md)).

- **Scroll Area — BREAKING.** The viewport / content registration protocol leaves the public
  `ForScrollAreaContext` and `ForScrollArea`
  ([#2366](https://github.com/tutkli/forty-cdk/issues/2366)): `registerViewport`,
  `unregisterViewport`, `registerContent`, `unregisterContent`, `reportScroll`, `reportSize` and
  `noteUserScroll` are now called only by the pieces, so code that injected
  `FOR_SCROLL_AREA_CONTEXT` or held the root to call them no longer compiles. A provider of that
  token must alias it to the root (`useExisting`); any other value fails in dev mode with
  `FORCDK-CORE-007`. **Migrate** by rendering `[forScrollAreaViewport]` / `[forScrollAreaContent]`
  instead of registering elements by hand.

- **Scroll Area.** The injected stylesheet selects a `data-for-scroll-area-viewport` attribute the
  viewport now stamps on its host ([#2366](https://github.com/tutkli/forty-cdk/issues/2366)), so a
  viewport applied through `hostDirectives` or a subclass with its own selector hides its native
  scrollbars too. Its `overflow: scroll` is now written inside `:where()`, so a consumer's global,
  layered or utility `overflow-x` / `overflow-y` rule wins instead of being overridden.

- **Select, Combobox — BREAKING.** `[forSelectSeparator]` and `[forComboboxSeparator]` are always
  presentational: `role="none"` and no `aria-orientation`, with `data-orientation` still stamped for
  styling ([#2393](https://github.com/tutkli/forty-cdk/issues/2393)). Both sit inside a
  `role="listbox"`, which may own only `option` and `group` children, so the former default
  `role="separator"` failed axe's `aria-required-children` on every select and combobox built from
  the documented anatomy. The `decorative` input is removed. **Migrate** by deleting any
  `[decorative]` binding, and wrap the options on each side in a `[forSelectGroup]` /
  `[forComboboxGroup]` with a group label where the split must be announced.

- **Dialog, Drawer — BREAKING.** Every key the `ForDialogDefaults` and `ForDrawerDefaults` fallbacks
  fill is now required in the interface ([#2382](https://github.com/tutkli/forty-cdk/issues/2382)):
  `modal`, `dismissible`, `returnFocus` and `initialFocus` on both, plus `side`, `swipeToDismiss`,
  `closeThreshold`, `handleOnly`, `scaleBackground`, `setBackgroundColorOnScale` and the `scale*` /
  `nested*` tunables on the drawer. A hand-written `FOR_DIALOG_DEFAULTS` / `FOR_DRAWER_DEFAULTS`
  provider that omits one no longer compiles. **Build it with `provideForDialogDefaults` /
  `provideForDrawerDefaults`**, which still take a `Partial`.

- **Testing — the dialog and drawer testing providers follow the scope's defaults**
  ([#2382](https://github.com/tutkli/forty-cdk/issues/2382)). The context they provide reported a
  dismissible, modal, non-alert surface on the `bottom` side whatever the scope said. Each option
  you leave out now resolves the way `open()` resolves it: `dismissible`, `modal` and `side` from
  the `provideForDialogDefaults` / `provideForDrawerDefaults` in scope, `alert` to `false`. A
  surface that is not dismissible now ignores a backdrop click and closes only from
  `[forDialogClose]` / `[forDrawerClose]` or programmatically. **Pass the option explicitly** in a
  spec that relied on the fixed values under a scope that changes them.

- **Date field, Time field — BREAKING.** The range-field endpoint names move to `startAriaLabel` /
  `endAriaLabel` defaults keys ([#2374](https://github.com/tutkli/forty-cdk/issues/2374)):
  `ForDateRangeFieldDefaults` and `ForTimeRangeFieldDefaults` rename `startLabel` / `endLabel` with
  no alias, and `ForDateRangeFieldContext.endpointLabel` / `ForTimeRangeFieldContext.endpointLabel`
  are removed. The four endpoint groups resolve an unbound `[ariaLabel]` against the key, so
  `[ariaLabel]="null"` now drops the attribute instead of falling back to `'Start date'` /
  `'End date'`. **Rename the keys** in `provideForDateRangeFieldDefaults` /
  `provideForTimeRangeFieldDefaults`.

- **Internationalized Date — BREAKING.** Formatting ignores the runtime time zone
  ([#2375](https://github.com/tutkli/forty-cdk/issues/2375)). `InternationalizedDateAdapter` and
  `InternationalizedDateTimeAdapter` format the wall-clock fields the value holds, so a `timeZone`
  passed in `format()`'s `options` is now ignored. **Convert the value with
  `@internationalized/date`** before formatting if you relied on it to shift the displayed time.

### Fixed

- **Drag and drop, Virtual Reorder.** Disabling an item or a list stops a lift from starting and
  nothing else ([#2369](https://github.com/tutkli/forty-cdk/issues/2369)). In a
  `[forVirtualReorder]` list, Home / End from a focused `[dragDisabled]` row now reach the first /
  last item of the dataset instead of the edge of the rendered window. A `[forDraggable]` that was
  keyboard-lifted when it or its `[forDropList]` became disabled now still answers Escape, Space /
  Enter and the arrows, so the gesture no longer stays lifted until focus leaves.

- **Drag and drop** — auto-scroll reaches the container that can still scroll
  ([#2370](https://github.com/tutkli/forty-cdk/issues/2370)). A pointer held at an edge scrolled
  only the nearest scrollable container, so a list that could not scroll any further that way never
  handed the scroll to the ancestor or page around it. It now tries the list, each scrollable
  ancestor (through open shadow roots) and then the viewport, and scrolls the first one that has the
  pointer in its edge band and room left in that direction, on both axes and reading an RTL
  container's negative `scrollLeft`. An SVG element under the pointer in a connected list no longer
  hands auto-scroll back to the source list.

- **Tree** — a pointer drag of an expanded parent shows only its own row
  ([#2402](https://github.com/tutkli/forty-cdk/issues/2402)). The preview was cloned before the
  collapse rendered, so the ghost carried the whole open subtree; it now drops the item's nested
  groups and takes the collapsed row's size. A `[forTreeNodeDragHandle]` belongs to its nearest tree
  item, so a handle inside an expanded child no longer stops a handle-less parent from being grabbed
  by its label.

- **Tree** — the Tab stop, the checkbox and the arrows follow the APG tree focus model
  ([#2403](https://github.com/tutkli/forty-cdk/issues/2403)). A tree whose root nodes were all
  disabled had no Tab stop; the fallback is now the first enabled visible node, where Home lands.
  `[forTreeItemCheckbox]` takes no focus from Tab or a mouse press and is `type="button"` on a
  `<button>` host, so clicking it inside a form no longer submits the form. A node disabled in place
  keeps ArrowLeft / ArrowRight as focus moves (never expanding or collapsing it) and typeahead. In a
  virtualized tree, ArrowRight on an open parent whose children are not in the list yet keeps the
  active descendant instead of moving it to the next row.

- **Tree** — `*` expands only the enabled sibling parents, on both focus models
  ([#2404](https://github.com/tutkli/forty-cdk/issues/2404)). A disabled sibling stays closed, and
  on a focused disabled node the key now expands its enabled siblings. In a virtualized tree, where
  `*` expands nothing, the key is consumed instead of entering the typeahead buffer.

- **Menu** — `[forMenuSubTrigger]` reflects `data-highlighted` like every other menu item
  ([#2292](https://github.com/tutkli/forty-cdk/issues/2292)): on keyboard focus and on hover,
  without moving focus on hover, and it exposes the same `highlighted()` signal. An arrow-focused
  sub-trigger showed no highlight, so `[data-highlighted]` was not the only hook a menu row needs,
  as the README says it is. A row taking the highlight clears every other one, so a hovered
  sub-trigger never leaves two rows painted, and a `:hover` rule kept only for sub-triggers can go.

- **Toast** — an action's `(click)` handler runs while the toast is still open
  ([#2364](https://github.com/tutkli/forty-cdk/issues/2364)). `[forToastAction]` requested the
  `'action'` close before the consumer's handler on the same element, so the handler could not
  attach a result. The close is now requested after every `(click)` handler bound on the element has
  run, so `ref.dismiss('action', result)` or `ref.update()` from the handler, or from
  `ForToastConfig.action.activate`, takes effect. `FORCDK-TOAST-002` now states a readable cause
  instead of the bare browser message.

- **Drawer** — changing `setBackgroundColorOnScale` while a `scaleBackground` drawer is open paints
  or restores `<body>` at once ([#2372](https://github.com/tutkli/forty-cdk/issues/2372)). The
  drawer handed the scale coordinator a snapshot of its config when it registered, so the change
  waited for the next open.

- **Progress** — a positive `max` below 1 is kept
  ([#2367](https://github.com/tutkli/forty-cdk/issues/2367)). `[forProgress]` floored every `max` to
  1, so a `max` of 0.5 with a `value` of 0.5 reported `aria-valuemax="1"`, stayed in
  `data-state="loading"` and never announced completion. A non-finite `max` now falls back to 1 too,
  instead of reaching `aria-valuemax` as `NaN`.

- **Internationalized Date** — a day or wall-clock time the runtime time zone skips reads back as
  held ([#2375](https://github.com/tutkli/forty-cdk/issues/2375)). Both adapters formatted the
  value, and derived its day of week, through an instant in the runtime zone, so a time inside a
  daylight-saving gap was displayed shifted.

- **Time field, Table** — `ForTimeRangeField.allowOvernight` and `ForTableBody.loading` take
  `booleanAttribute` ([#2374](https://github.com/tutkli/forty-cdk/issues/2374)), so a bare
  `allowOvernight` / `loading` attribute compiles and reads as `true`.

### Performance

- **Tree** — lifting a node for drag and drop does linear work in the visible nodes
  ([#2402](https://github.com/tutkli/forty-cdk/issues/2402)). Resolving the lift position and every
  drop target scanned back from each sibling, which grew quadratically in a large expanded tree.

## [0.39.0] - 2026-10-18

### Added

- **Date field**, **Time field** — `ForDateRangeField` and `ForTimeRangeField` expose
  `disordered()`, `true` while both endpoints are complete but the start falls after the end
  ([#2244](https://github.com/tutkli/forty-cdk/issues/2244)). While it holds, `value` stays `null`
  and the root reflects `aria-invalid="true"` + `data-range-error`; read it through the
  `forDateRangeField` / `forTimeRangeField` template reference to say the range is out of order in
  words instead of by border colour alone. `ForTimeRangeField` never reports it while
  `[allowOvernight]` is set.

### Changed

- **Listbox, Select, Combobox, Tree — BREAKING.** Virtualization is now an opt-in piece placed on
  the root element: `[forListboxVirtualized]`, `[forSelectVirtualized]`, `[forComboboxVirtualized]`
  and `[forTreeVirtualized]` ([#2585](https://github.com/tutkli/forty-cdk/issues/2585)).
  `[totalCount]`, `[visibleRange]`, `[dataVersion]`, `(scrollToIndex)` and `invalidateSnapshot()`
  move from the root to the piece, and so does Select's `[selectedIndex]`. A root without the piece
  no longer bundles the virtualized navigation engine: a single-select five-option `ForListbox` is
  1.4 kB gzip smaller, `ForCombobox` 1.7 kB, `ForSelect` 1.4 kB and `ForTree` 2.2 kB. **Migrate** by
  adding the attribute next to the root (`<div forListbox forListboxVirtualized [totalCount]="n">`)
  and the class to your component's `imports`; a binding left on the root alone fails to compile.
  Wrappers re-exposing the root through `hostDirectives` add a second entry spreading the new
  `FOR_<PRIMITIVE>_VIRTUALIZED_HOST_DIRECTIVE_INPUTS` / `_OUTPUTS` tuples (Listbox, Select,
  Combobox). `ForTreeContext` no longer publishes `visibleRange`.

- **Combobox — BREAKING.** `[forComboboxTrigger]` carries `role="combobox"` and reflects
  `aria-required`, `aria-invalid`, `aria-busy` and `aria-readonly`, plus the `data-readonly` hook
  ([#2602](https://github.com/tutkli/forty-cdk/issues/2602)). In the picker anatomy the input that
  carries that state is mounted inside the panel, so a closed picker announced a required, invalid
  or validating field exactly like a valid optional one. A combobox is not named by its text:
  **label the trigger** (`aria-labelledby`, `aria-label` or a surrounding `[forField]`) if it relied
  on its content for its accessible name.

- **Navigation menu — BREAKING.** Indicator geometry follows scroll and survives the close
  ([#2388](https://github.com/tutkli/forty-cdk/issues/2388)). The
  `--for-navigation-menu-indicator-x|y|width|height` properties were measured from the border box of
  `[forNavigationMenuList]` without its scroll, so the indicator drifted off its trigger while an
  overflowing trigger row scrolled, and they reset to `0` when the menu closed, so a transition on
  them swept the indicator back to the start of the list. They are now offsets in the list's
  scrolled content coordinates from its padding box, and they keep the last geometry while only
  `data-state` turns `hidden`. **Drop any hand-written compensation** for the list's border or
  scroll offset.

### Fixed

- **Bundle size** — every dev-only assertion and warning now drops out of a production build
  ([#2584](https://github.com/tutkli/forty-cdk/issues/2584)). They were gated on `isDevMode()`, a
  runtime call a bundler cannot evaluate, so the checks and their `FORCDK-*` messages shipped and
  never ran. They now gate on `ngDevMode`, which the Angular CLI defines as `false` in production: a
  single-select `ForListbox` app is 1.4 kB gzip smaller, and its bundle keeps only the unconditional
  `FORCDK-LISTBOX-001`. Dev builds, SSR and specs that stub `ngDevMode` behave as before.

- **Overlays** — focus moving into an `<iframe>` outside an open overlay now dismisses it
  ([#2354](https://github.com/tutkli/forty-cdk/issues/2354)). A press inside a frame outside an open
  popover, menu, select or picker reached none of the library's document listeners, so the overlay
  stayed painted over the page while the user worked inside the embedded content. It now closes as
  it does for any other focus move outside it.

- **Popover**, **Date picker**, **Hover card** — a forward Tab past the last control of an open
  surface no longer re-enters it ([#2353](https://github.com/tutkli/forty-cdk/issues/2353)). With
  nothing tabbable after the trigger, the browser advanced from the trigger into the still-mounted
  surface at the end of `<body>`, and focus fell to `<body>` when it unmounted. The surface is now
  `inert` for that one default action, which also covers a non-dismissible surface that stays open.

- **File upload** — a drag carrying no files is left to its default behaviour
  ([#2377](https://github.com/tutkli/forty-cdk/issues/2377)). Before, a text or link drag over
  `[forFileUpload]` set `data-dragging`, advertised a copy drop, and had its drop swallowed; now
  `dragenter`, `dragover` and `drop` act only when `dataTransfer.types` includes `'Files'`.

- **Virtualization** — `(endReached)` on `[forVirtualViewport]` fires within `[overscan]` rows of
  the end instead of a fixed 5, and `injectInfiniteScroll` runs `onLoadMore` untracked, so a signal
  the callback reads no longer re-runs the load-more check
  ([#2406](https://github.com/tutkli/forty-cdk/issues/2406)). Both defaults are 5, so an unbound
  `[overscan]` behaves as before.

- **Drag & drop**, **Listbox**, **Tree** — a pointer drag is measured from the press point, not from
  the move that armed it ([#2607](https://github.com/tutkli/forty-cdk/issues/2607)). `[forFreeDrag]`
  trailed the pointer by the distance travelled before arming, and the previews of `[forDraggable]`,
  `[forListboxReorder]` and `[forTreeNodeDrag]` were grabbed off by the same distance; the grabbed
  point now stays under the pointer.

## [0.38.0] - 2026-10-17

### Added

- **Pagination** — every `PaginationItem` carries a stable `key`
  ([#2320](https://github.com/tutkli/forty-cdk/issues/2320)). It is `'page-<n>'` for a page and
  `'ellipsis-start'` / `'ellipsis-end'` for each gap, so a gap keeps its identity as the window
  moves. Items rendered with `track $index` reused the focused button for another page when a
  keyboard activation shifted the window: focus landed on a button without `aria-current`, and a
  second `Enter` walked further away. **Track the items by `item.key`**, as every recipe in the
  README now does, and the activated page keeps its element and focus. A `PaginationItem` built by
  hand needs the field too.

- **Virtualization** — `[forVirtualViewport]` takes a `dir` input and `injectVirtualizer` a `dir`
  option (`'ltr' | 'rtl'`, or a signal of one for the option)
  ([#2344](https://github.com/tutkli/forty-cdk/issues/2344)). On a horizontal list it is the writing
  direction the window is read and scrolled in; left unset, it follows the direction in effect at
  the scroll element, including a change at runtime. The viewport reflects it to its host `dir`
  attribute and publishes it on `ForVirtualViewportContext`. A vertical list ignores it. The README
  shows RTL positioning for the headless core (`[style.right.px]="item.start"`).

### Changed

- **Navigation menu — BREAKING.** `[forNavigationMenuContent]` no longer names the panel, and
  `ForNavigationMenuContext.triggerIdFor` is removed
  ([#2319](https://github.com/tutkli/forty-cdk/issues/2319)). The panel carries no role, so the
  `aria-labelledby` it pointed at its trigger fell on a `generic` element, where ARIA prohibits a
  name and assistive technology ignores it; the APG disclosure navigation names its dropdowns
  neither. A static `aria-labelledby` of your own is kept, so **use a
  `<section forNavigationMenuContent aria-labelledby="…">` host where the panel should be a named
  region**. The README now states the shipped `data-motion` mapping (the side the panel slides in
  from or out to, opposite the previous or next trigger), that the viewport's `data-state` follows
  `value`, and that `openDelay` applies to hover only.

- **Field, Stepper — BREAKING.** Entry points outside the form controls no longer need
  `@angular/forms` to type-check ([#2322](https://github.com/tutkli/forty-cdk/issues/2322)). The
  declarations of `forty-cdk/field`, `forty-cdk/stepper` and the shared internal tier imported
  `@angular/forms/signals`, so a project without the optional peer failed with `TS2307`; only the 16
  entry points the package README lists import it now. `ForFieldError.errors()` and
  `FieldControlHandle.errors` are typed `readonly FieldValidationError[]` (a `kind` and an optional
  `message`), published from `forty-cdk/field`, as is the `errors` input every form control
  inherits, and `[field]` on `[forStepperItem]` takes `StepperField | null`, published from
  `forty-cdk/stepper`, which every `FieldTree` satisfies. The error objects are unchanged at
  runtime, but `fieldTree` is no longer in their declared type: **read it from the Signal Forms
  field's own `errors()` where you need it**.

- **Number input — BREAKING.** The increment and decrement buttons stay focusable when they cannot
  step ([#2311](https://github.com/tutkli/forty-cdk/issues/2311)). `[forNumberInputIncrement]` /
  `[forNumberInputDecrement]` set native `disabled` at `max` / `min` and while the spinbutton was
  disabled or read-only, so a click or `Enter` that reached the bound dropped focus to `<body>`.
  They now reflect `aria-disabled="true"` and `data-disabled` and ignore activation, as the
  pagination buttons do. **Style a disabled stepper button with `[data-disabled]` instead of
  `:disabled`.**

- **Drag & drop** — a press a draggable turns into a pointer drag no longer starts the browser's
  native drag, and a nested draggable owns its presses
  ([#2299](https://github.com/tutkli/forty-cdk/issues/2299)). An image, a link or selected text
  inside a `[forDraggable]` or `[forFreeDrag]` started a native HTML5 drag that preempted the
  reorder; the item now cancels that `dragstart`, so pressing a thumbnail reorders the item. Content
  outside the item's handles, and every press while the item or its list is disabled, keeps its
  native drag. A `[forDraggable]` / `[forFreeDrag]` inside another one now owns every press on it,
  even while it is disabled, and needs no `preventDefault()`. The outer item takes its
  `[forDragPreview]` / `[forDragPlaceholder]` only from templates outside its nested items, where it
  used to pick up a card's preview when the column had none. The README's new "Native drag" section
  and the board example under "Nested controls" state the contract.

- **Drawer** — `(swipeEnd)` fires once the release has applied its snap point, and before
  `(dismiss)` ([#2303](https://github.com/tutkli/forty-cdk/issues/2303)). A handler reading
  `[(activeSnapPoint)]` in `(swipeEnd)` saw the previous snap. A release now writes
  `activeSnapPoint`, so `(activeSnapPointChange)` and a two-way binding have already updated, then
  emits `swipeEnd`, then requests the close, so a `(dismiss)` handler that unmounts the drawer
  cannot destroy the output before it emits. The same order holds for `swipeEnd` in
  `ForDrawerOpenConfig`. The docs now say that `activeSnapPoint` changes on a release that changes
  the snap, not on every release.

### Fixed

- **Navigation menu** — the arrow keys move off a disabled trigger, and the vertical open key
  follows `dir` ([#2318](https://github.com/tutkli/forty-cdk/issues/2318)). A focused trigger that
  was disabled, or became disabled while focused, swallowed the arrow keys, `Home` and `End`; they
  now move focus as from any other trigger, while `Enter`, `Space`, the open key and `Escape` stay
  blocked and a disabled root still leaves every key alone. In vertical orientation the open key is
  the inline-end arrow: `ArrowLeft` under `dir="rtl"`, where `ArrowRight` used to open the item, as
  on the menubar.

- **Virtualization** — a keyed reorder keeps focus on the focused row
  ([#2343](https://github.com/tutkli/forty-cdk/issues/2343)). `*forVirtualFor` moved a view to an
  earlier slot by detaching it, which blurred whatever it held, so moving the focused row up sent
  focus, and an input's caret, to `<body>`. The views in between are now moved past it instead. The
  README now states what its snippets did not: rows carrying `aria-setsize` / `aria-posinset` need a
  role that supports them, so **give the rows `role="listitem"` inside a labelled `role="list"`**,
  and a scroller whose rows hold nothing focusable needs `tabindex="0"`, without which WebKit cannot
  scroll it from the keyboard.

- **Virtualization** — a horizontal list windows and scrolls under RTL
  ([#2344](https://github.com/tutkli/forty-cdk/issues/2344)). The direction never reached the
  virtualizer, so the negative `scrollLeft` of an RTL scroller was misread: rows past the first
  window never mounted, and `scrollToIndex` / `scrollToOffset` landed at the wrong edge. Both layers
  now resolve the direction (see Added), negate the offset they read and write, and re-read it when
  the direction flips; `*forVirtualFor` positions an RTL row from the right edge.

- **Drag & drop**, **Virtual reorder**, **Table** — one gesture per list, and a pointer drop
  resolves where the pointer rests at release
  ([#2298](https://github.com/tutkli/forty-cdk/issues/2298)). In `[forVirtualReorder]` and
  `[forTableRowReorder]`, a row's pointer lift could run beside a keyboard lift; a press on another
  row now cancels the keyboard lift, so the drag that follows is the only gesture, and a press on
  the lifted row arms nothing. Moving focus by keyboard still keeps the lift. A drop after the list
  scrolled or recycled its window under a still pointer resolved against the old rows; it now lands
  on the row under the pointer.

- **Drag & drop** — `touch-action` follows the handles
  ([#2299](https://github.com/tutkli/forty-cdk/issues/2299)). A `[forDraggable]` or `[forFreeDrag]`
  host kept the `touch-action` of the handles it had at first render, so a `[forDragHandle]` mounted
  or removed later did not change it; it now follows them. A handle whose item or list is disabled
  no longer blocks touch scrolling.

- **Drag & drop** — `[forFreeDrag]` keeps the element's own `translate` and follows scrolling
  ([#2300](https://github.com/tutkli/forty-cdk/issues/2300)). Its offset replaced any `translate`
  the element had, so a `translate: -50% -50%` centring jumped on the first move; the offset is now
  composed with the element's inline or stylesheet `translate`, and the inline value comes back at
  rest and on destroy. A scroll during a drag left the element off the pointer; it now follows the
  pointer, `lockAxis` and `boundary` work on the scrolled geometry, and `(moveMove)` fires on such a
  scroll too.

- **Drag & drop** — the drop target is resolved against each list's visible region
  ([#2279](https://github.com/tutkli/forty-cdk/issues/2279)). A `[forDropList]` inside a scrolling
  panel claimed its full, unclipped rect, so with two connected lists in stacked `overflow: auto`
  panels every point over the lower list resolved into the upper one and nothing could be
  transferred. Each list is now clipped by its scrolling ancestors, read on every move so a scroll
  mid-drag is followed, and a list scrolled fully out of view is never picked.

- **Drag & drop**, **Listbox**, **Tree**, **Table** — the floating drag preview is clamped by its
  own box, no longer disturbs the source, and settles on its `transform` transition
  ([#2280](https://github.com/tutkli/forty-cdk/issues/2280)). A `[forDragPreview]` of a different
  size than the item was clamped to `[boundary]` with the item's box, so a wider one overflowed and
  a narrower one stopped short of the edge. The default clone joined the document as it was, so a
  cloned checked radio unchecked the source, `autoplay` media played and iframes reloaded; `name`,
  `form`, `autofocus` and `autoplay` are now stripped from it, and each `iframe`, `object` and
  `embed` becomes an empty box of the same size. The settle timeout read only the first
  `transition-duration`, so `transition: opacity 120ms, transform 300ms` removed the preview
  mid-transform; it now waits for the `transform` transition's delay and duration, or for the
  longest transition when none animates `transform`.

- **Virtual reorder**, **Table** — a Shift-scrub drop at the viewport's end edge lands on the last
  row ([#2278](https://github.com/tutkli/forty-cdk/issues/2278)). Every scrub target past the lifted
  row came out one short, so no pointer position reached the last index; the end edge now commits
  `count - 1`, as `End` does.

- **Carousel**, **Toast**, **Drawer**, **Drag & drop**, **Listbox**, **Tree**, **Table**, **Virtual
  reorder**, **Pane resizer**, **Slider** — the click a drag release suppresses is the last one
  ([#2277](https://github.com/tutkli/forty-cdk/issues/2277)). After two releases with no click in
  between, the click at the second release point reached the page, and the first release's trap
  outlived the directive and swallowed a later click at its point. A gesture now keeps one pending
  trap, and destroying it removes every listener it installed.

- **Number input**, **Slider** — a value finer than a fractional step is off the grid
  ([#2275](https://github.com/tutkli/forty-cdk/issues/2275)). `0.36` with step `0.1` was rounded
  onto the grid, so the up key gave `0.5`; it now gives `0.4` and the down key `0.3`, as native
  `stepUp()` / `stepDown()` do.

- **Number input** — text in non-Latin digits parses
  ([#2311](https://github.com/tutkli/forty-cdk/issues/2311)). A field in `ar-EG` or `fa-IR` could
  not read back its own display, and digits typed on such a keyboard left the value `null`. Every
  Unicode decimal digit (Arabic-Indic, Persian, Bengali, Devanagari, fullwidth) now reads as its
  value. The README's naming note now says that a static `aria-label` on a stepper button wins over
  its `ariaLabel` input.

- **Drawer** — a snap flick resolves from the release position, and swipe progress reaches `1` from
  any snap ([#2302](https://github.com/tutkli/forty-cdk/issues/2302)). A flick stepped one snap from
  where the drag started, wherever it was let go; it now targets the nearest snap past the release
  position in the flick's direction, and a flick toward the edge from below the lowest snap
  dismisses short of `closeThreshold`. `--for-drawer-swipe-progress` and `(swipeMove)`'s `progress`
  were measured against the full dimension, so from a peek snap they never reached `1` at the edge;
  they are now measured against the active snap's extent. Snap points spelled `'.5%'`, `'+50%'`,
  `'50.%'` or `'1e1px'`, which the type admits, threw `FORCDK-DRAWER-008`; they parse now. A snap
  point is identified by its value as written, so `'50%'` and `0.5` are different snap points, and
  the README's snap CSS now keys `data-active-snap-point` accordingly.

- **Drawer** — a drawer opened with `open({ injector })` takes the scale and nested keys of the
  scoped defaults ([#2303](https://github.com/tutkli/forty-cdk/issues/2303)). The `scale*` and
  `nested*` keys of a `provideForDrawerDefaults` under that injector were ignored, so the
  manager-opened sheet scaled the wrapper and its parent with the root tuning; they now apply, as
  the other keys already did.

- **Button** — a bound `type` is kept ([#2309](https://github.com/tutkli/forty-cdk/issues/2309)).
  `[forButton]` overwrote an `[attr.type]` or `[type]` binding with `type="button"`, so a button
  bound to `submit` never submitted its form. It now writes `type="button"` once, only on a native
  button with no `type` attribute, and a binding wins and is followed. The README notes that a
  native `<fieldset disabled>` takes its native buttons out of the Tab order, and shows the fieldset
  example on a `<div forFieldset>` host.

- **Pane resizer** — a disabled `<button forPaneResizer>` leaves the Tab order
  ([#2297](https://github.com/tutkli/forty-cdk/issues/2297)). Disabling removed the `tabindex`
  attribute, which does nothing on a natively focusable button; it now binds `tabindex="-1"`. The
  README's snippet set a static `aria-controls`, which the directive's binding erases: **pass the
  pane ids through the `controls` input**.

- **Select**, **Time picker** — `Tab` follows the mode the open listbox mounted in
  ([#2533](https://github.com/tutkli/forty-cdk/issues/2533)). After `[modal]` was rebound while
  open, `Tab` read the new value: from non-modal to modal it skipped the commit-on-`Tab`, and from
  modal to non-modal it committed and closed instead of leaving `Tab` to the mounted focus trap. The
  rebind now applies on the next open, as the rest of the shell already did.

- **Dialog**, **Drawer** — closing a managed surface and opening the next in the same task works
  without an exit animation ([#2524](https://github.com/tutkli/forty-cdk/issues/2524)).
  `ref.close(); dialogs.open(Next)` threw `NG05106` and left the outgoing surface on screen; the
  incoming one now renders alone, and closing it returns focus to the original trigger.

### Performance

- **Drag & drop** — importing part of `forty-cdk/drag-drop` no longer keeps `ForDropList` in the
  bundle ([#2301](https://github.com/tutkli/forty-cdk/issues/2301)). A self-reference in
  `ForDropList` was emitted as a module-scope assignment a bundler must keep, so every application
  importing anything from the entry point retained the class. In a production build, a route
  importing only `moveItemInArray` drops from 70.47 kB to 256 B, and one importing `ForFreeDrag` and
  `ForDragHandle` from 149.47 kB to 123.12 kB.

## [0.37.0] - 2026-10-17

### Added

- **Table** — `[forTableColumnDef]` takes `resizeLargeStep` and `resizeDisabled` for the resize
  handle `<for-table-body>` stamps in its header
  ([#2336](https://github.com/tutkli/forty-cdk/issues/2336)). They are forwarded to the stamped
  `[forTableColumnResizer]`'s `largeStep` (default `100`) and `disabled`, so a declarative column
  can tune or switch off its handle without dropping to the raw pieces.
  [docs/table-declarative-columns.md](docs/table-declarative-columns.md) lists them with the other
  per-column handle tunables.

- **Virtualization** — `injectVirtualizer`'s `scrollMargin` accepts a `Signal<number>` as well as a
  `number` ([#2334](https://github.com/tutkli/forty-cdk/issues/2334)). The option is the list's
  offset from the start of its scroll container's content; a signal lets a list whose offset moves
  keep it current, and every change re-lays out the items and retargets `scrollToIndex`.

### Changed

- **Table — BREAKING.** `[widthRevert]` on `[forTableColumnResizer]` receives the new
  `TableResizeRevertDescriptor`, whose `width` is `number | undefined`
  ([#2336](https://github.com/tutkli/forty-cdk/issues/2336)). A cancelled resize (`Escape`,
  `pointercancel`, or a teardown mid-drag) of a column that had no width now reports `undefined` and
  restores it, instead of pinning the width measured at drag start. `TableResizeDescriptor` and
  `(resizeCommit)` are unchanged. **A revert handler typed with `TableResizeDescriptor` must take
  `TableResizeRevertDescriptor`, and drop the column's stored width when `width` is `undefined`**,
  as the README's snippet does.

- **Listbox — BREAKING.** `[forListbox]` carries a generated `id` only while a
  `[forListboxController]` drives it, and `ForListbox.id` is removed
  ([#2326](https://github.com/tutkli/forty-cdk/issues/2326)). Every listbox host used to be bound to
  a generated id, which also overwrote an `[id]` the consumer bound. A static or bound id is now
  kept, and the controller's `aria-controls` follows it; a listbox with no controller and no id of
  its own carries none. **Give the host its own `id` if anything references it, and read the host
  element's `id` instead of `ForListbox.id`.**

- **Tooltip** — keyboard focus opens the tooltip at once, and a keyboard activation dismisses it
  ([#2307](https://github.com/tutkli/forty-cdk/issues/2307)). Focus used to wait out `openDelay`
  (700 ms by default) like a hover, so a screen reader announced the trigger before it carried
  `aria-describedby`; `openDelay` now applies to hover only, and `scheduleOpen('focus')` opens
  immediately too. `[forTooltipTrigger]` also closes on the `click` that `Enter` or `Space` fires on
  a button. `disabled`, `showOnOverflow` and `canOpen()` still gate the focus open. The
  `ForTooltipContent` and `hoverableContent` JSDoc and the README now state the shipped default: the
  content is hoverable, and `pointer-events: none` applies only when `hoverableContent` is `false`.

- **Date field**, **Time field** — segments are editing hosts, so a touch device opens its on-screen
  keyboard ([#2276](https://github.com/tutkli/forty-cdk/issues/2276)). A segment of a field that is
  neither disabled nor read-only is now `contenteditable="plaintext-only"` with
  `inputmode="numeric"` (none on the AM/PM segment), `autocorrect="off"` and `spellcheck="false"`.
  Typed text, deletions and IME compositions go through the same keyboard map as a key press and
  never reach the segment's text. This covers the range fields and the date / time picker field
  anatomy. The browser now paints a text caret in the focused segment: **add
  `caret-color: transparent` to your segment styles when your highlight already marks it**, as the
  Styling sections of both READMEs show.

- **Context menu** — each open gesture opens one menu, and a gesture a handler already cancelled
  opens none ([#2316](https://github.com/tutkli/forty-cdk/issues/2316)). In nested
  `[forContextMenuTrigger]` regions a right-click, `Shift+F10`, the `ContextMenu` key or a touch
  long-press opened both menus; the innermost enabled region now wins, and a disabled inner region
  leaves the gesture to the outer one. A `contextmenu` or key press a descendant handler already
  cancelled with `preventDefault()` no longer opens the menu, so **a handler beneath the region that
  cancels the event for its own reasons now keeps the context menu closed there**. The README's new
  "Nested regions" note states both.

- **Time picker** — typeahead matches an hour by its digit without the leading zero
  ([#2305](https://github.com/tutkli/forty-cdk/issues/2305)). Typing `6` reaches `06:30 PM` or
  `06:00`, where only `0`, `6` did. On a 24-hour list, `1` from `00:00` therefore lands on `01:00`
  instead of `10:00`; `1`, `0` still reaches `10:00`.

### Fixed

- **Calendar** — the month and year views follow the day grid's keyboard, announcement and naming
  rules ([#2266](https://github.com/tutkli/forty-cdk/issues/2266)). `Home` / `End` stay in the
  focused row instead of jumping to the grid's first or last cell. A month- or year-grid move that
  changes the period is announced with the active view's label (the year in month view, the block in
  year view), and `[forCalendarHeading]`, which names the grids, reads "2026" or "2016 – 2027" there
  instead of the day view's month. A drill-down (`selectMonth` / `selectYear`) no longer announces
  the new month, since focus moves into a grid named after it. A read-only calendar can drill down,
  since that changes no value, and a disabled calendar marks its month and year cells disabled.

- **Calendar** — in range mode the keyboard takes the preview back from a resting pointer, and the
  range grid is `aria-multiselectable` ([#2267](https://github.com/tutkli/forty-cdk/issues/2267)).
  After a click, the pointer still resting on a cell held the preview's end there, so an arrow, a
  paging key or `Enter` previewed and committed a band other than the one the focused date showed.
  Every move of the focused date (keys, a selection, prev / next, `goTo`, the month and year grids)
  now drops the pointer hover until the pointer enters another cell. `[forCalendarGrid]` sets
  `aria-multiselectable="true"` while `selectionMode` is `range`.

- **Calendar** — a new `[min]` / `[max]` keeps the focused date, and a refused click still takes the
  tab stop ([#2268](https://github.com/tutkli/forty-cdk/issues/2268)). Binding a new bound object,
  even an equal date, sent an empty calendar's cursor back to today and lost the month the user had
  browsed to; it now stays unless the new bounds exclude it, in which case it is clamped in. A click
  on a cell whose selection is refused (read-only, unavailable date, rejected range length) moved
  DOM focus but left `tabindex="0"` and `data-highlighted` on the previous cell; the clicked cell
  now owns both. A disabled calendar still ignores the click.

- **Combobox** — the editable anatomy's own buttons keep focus where the input needs it
  ([#2272](https://github.com/tutkli/forty-cdk/issues/2272)). Closing the popup from a
  `[forComboboxAction]`'s `(activate)` dropped focus to `<body>`; when a close unmounts the surface
  while focus was inside it, focus now returns to the input, still gated by `[returnFocus]` and
  firing no `(autoFocusOnClose)`. A press on `[forComboboxClear]` counted as an outside press and
  closed an open listbox; it now keeps the listbox open and focus on the input, as the toggle does.
  A disabled `<button forComboboxAction>` stays out of the Tab order (`tabindex="-1"`).

- **Combobox**, **Select** — a consumer close through `[(open)]` runs the same reset as a library
  close ([#2273](https://github.com/tutkli/forty-cdk/issues/2273)). Writing `false` to `open`
  skipped the close side effects: the picker anatomy's query stayed filtered on the next open, and a
  pending off-window move in a virtualized Combobox or Select (`End`, `scrollToIndex`) resolved on
  the next open. Submenus and menubar menus record a close reason for that close too. Combobox
  string values are labelled through `[itemToStringLabel]` in `selected()` and in the chips' label
  and remove-button name; the default `String(item)` leaves a string unchanged.

- **Dialog**, **Drawer**, **Context menu** — a recorded return-focus origin lasts as long as the
  open that recorded it ([#2283](https://github.com/tutkli/forty-cdk/issues/2283)). Opening the next
  dialog or drawer before closing the current one (`dialogs.open(B); ref.close()`) returned focus to
  `<body>`; the overlay left open now inherits the closing one's origin, so focus returns to the
  trigger that opened the first, in either order. Once the last overlay had closed, that origin was
  kept, so an unrelated later open from `<body>` returned focus to an old trigger, possibly on a
  destroyed route; it now expires with the chain. An explicit `returnFocusTarget` starts a chain
  too. A context menu's keyboard-recorded origin is dropped when the next open is driven by the
  model (`[(open)]`, `open.set(true)`), so that close returns focus to the region.

- **Dialog**, **Drawer**, **Select**, **Date picker**, **Time picker** — a modal open no longer
  shifts the page by the scrollbar's width, and a page whose `<html>` scrolls is locked too
  ([#2284](https://github.com/tutkli/forty-cdk/issues/2284)). The scroll lock measured the scrollbar
  after hiding it, so with classic scrollbars (Windows, Linux, macOS set to always show them) it
  compensated nothing and the content jumped by 15 px, and a contained drawer compensated the
  container's borders. It now pads by exactly the width the scrollbar gave back. With
  `html { overflow-y: scroll }`, or any `auto` / `scroll` overflow on `<html>`, the page kept
  scrolling behind the modal; the lock now also hides `<html>` overflow and clears it on the last
  unlock. `scrollbar-gutter: stable` still gets no compensation.

- **Dialog**, **Drawer**, **Date picker**, **Select**, **Time picker** — `aria-modal` and
  `data-modal` reflect the mode the surface mounted in
  ([#2286](https://github.com/tutkli/forty-cdk/issues/2286)). `modal` is read once at mount: the
  focus trap, inert siblings, scroll lock and dismissal keep that mode for the whole open.
  `[forDialog]`, `[forDrawer]` and `[forDatePickerContent]` bound `aria-modal`, and
  `[forSelectContent]` and `[forTimePickerContent]` bound `data-modal`, to the live input, so
  rebinding `modal` while open announced or styled a mode the surface was not in. They now follow
  the mounted mode, and a rebind applies on the next open.

- **Popover**, **Dropdown menu**, **Combobox**, **Select**, **Date picker**, **Time picker**,
  **Tooltip**, **Hover card** — `--for-floating-content-transform-origin` mirrors under RTL
  ([#2285](https://github.com/tutkli/forty-cdk/issues/2285)). For a top or bottom placement the
  content is aligned from its RTL edge, but the origin kept the LTR one, so an open animation grew
  from the wrong corner; the origin now follows the content's computed `direction`. Combobox's RTL
  `align: 'start'` default pivots from the trigger edge again.

- **Select** — the item-aligned listbox is clamped and mirrored on the inline axis
  ([#2285](https://github.com/tutkli/forty-cdk/issues/2285)). It sat at the trigger's left edge with
  no clamp, so a wide listbox under a trigger near the right edge ran past the viewport, and under
  `dir="rtl"` it did not line up with the trigger. Its inline-start edge now aligns with the
  trigger's and is clamped inside `collisionPadding`, whose per-side `left` / `right` now apply; a
  listbox wider than the space pins to its inline-start padding.

- **Listbox** — a listbox driven by `[forListboxController]` keeps the command-palette contract
  ([#2326](https://github.com/tutkli/forty-cdk/issues/2326)). A press on a group label, the padding
  or anything else in the listbox that is not focusable no longer blurs the input. The listbox is
  marked touched when focus leaves the input for somewhere other than the listbox, so `[(touched)]`
  and `[formField]` see it. `Home`, `End`, `ArrowLeft`, `ArrowRight` and every `input` event clear
  `aria-activedescendant` without `preventDefault()`, so the caret moves and the next `Enter` is
  left to the input, as in the APG editable combobox. `Enter` after the active option has scrolled
  out of a virtualized window activates it. A second controller on the same listbox is inert, as
  `FORCDK-CORE-005` and the README say: it reflects no combobox ARIA and handles no keys.

- **Search** — `[clearOnEscape]="false"` keeps the query on a `type="search"` host
  ([#2274](https://github.com/tutkli/forty-cdk/issues/2274)). `ForSearch` left the key alone as
  documented, but Chromium then ran its own search-field clear and the `input` event it fires wrote
  `''` into the value, so the command palette the search and listbox READMEs describe lost its query
  on the first `Escape`. The directive now undoes that native clear, and the enclosing dialog still
  receives the key.

- **Context menu** — keyboard opens, focus and a reopened surface behave as on a single region
  ([#2316](https://github.com/tutkli/forty-cdk/issues/2316)). After a `Shift+F10` / `ContextMenu`
  open, the `contextmenu` the platform raises on key release was cancelled only on the region, so
  once focus had moved into the menu the browser painted its own menu over it; it is now cancelled
  wherever focus is. An ordinary left-click or a cancelled touch press left the next `contextmenu`
  read as a pointer open; only a press that can raise one (a secondary button, Ctrl+primary, touch
  or pen) counts now. Focus inside an open shadow root is recorded as the deep control, so the menu
  anchors there and focus returns to it. A menu reopened in the same task as its close moves focus
  back into the reused surface, honouring `(autoFocusOnOpen)`.

- **Table** — `<for-table-body>`'s declarative columns stay in step with the pieces they stamp
  ([#2336](https://github.com/tutkli/forty-cdk/issues/2336)). A cancelled resize of a column with no
  width now removes its key from `[(columnWidths)]`, so the column keeps following `fallbackWidth`
  and nothing is persisted. A body sort header stayed on the direction it cycled to even when the
  consumer ignored `(sortChange)`; it now follows `[sort]`, so `aria-sort` moves only once the
  consumer adopts the change. A `[forTableColumnDef]` missing its header or cell `<ng-template>`
  failed with Angular's `NG0951`; it now throws the new `FORCDK-TABLE-013`, naming the column and
  the missing template, and renders an empty cell in production.

- **Table**, **Virtual reorder** — keyboard row reorder in a virtualized table is bounded by the
  placeable rows, and its placeholder is laid out
  ([#2335](https://github.com/tutkli/forty-cdk/issues/2335)). With only `[virtualRowCount]` set,
  `[forTableRowReorder]` counted the rendered rows, so `End` dropped inside the window and the lift
  announced "301 of 15"; with `[rowCount]` set too it used `[rowCount]`. Moves and announcements are
  now bounded by `[virtualRowCount]`, else `[rowCount]`. Under `[forTableVirtualized]` a
  `[forDragPlaceholder]` now takes the lifted row's `position`, insets and `transform` and keeps its
  own height; `[forVirtualReorder]`'s placeholder now copies `right`, `bottom`, the logical insets
  and `translate` too. `[liveSort]` moves nothing in a virtualized table, since rows are positioned
  by transform, and the placeholder keeps marking the source slot, as
  [docs/table-reordering.md](docs/table-reordering.md) now says.

- **Table virtualization** — a virtualized table inside an ancestor scroller mounts the rows on
  screen when content sits above it ([#2334](https://github.com/tutkli/forty-cdk/issues/2334)). Rows
  were placed as if the table started at the top of its `[scrollElement]`, so content above it left
  a blank band of unmounted rows and sent `scrollToRow(n, { align: 'start' })` off screen.
  `[forTableVirtualized]` now measures the table's offset inside the scroll element after each
  render and passes it as `scrollMargin`, so it also follows content above that changes size.
  Nothing changes when the table is its own scroller, and the row template needs no change.

- **Time picker** — at `granularity="hour"` exactly one slot is selected
  ([#2305](https://github.com/tutkli/forty-cdk/issues/2305)). With the default 30-minute step both
  slots of the hour carried `aria-selected="true"`; the slot the value falls in is now selected when
  it shares the hour, otherwise the hour's first slot, and focus lands on it when the list opens.

- **Toast** — the live regions exist before the first toast is announced
  ([#2281](https://github.com/tutkli/forty-cdk/issues/2281)). `LiveAnnouncer` created its polite and
  assertive regions when first injected, which for toasts was by the first `[forToast]`, so the
  first toast of a session wrote into regions created in the same pass, before they could reach the
  accessibility tree. `<for-toast-viewport>` now creates them when it mounts, as does any earlier
  `inject(ForToastManager)`. A declarative `<div forToast>` on a page with no viewport still creates
  them on its first render; the README recommends injecting `LiveAnnouncer` from
  `forty-cdk/visually-hidden` in a component that renders earlier.

- **Tree** — a pointer drag picks its drop depth from where the press started, across the whole band
  the gap allows, in the writing direction
  ([#2342](https://github.com/tutkli/forty-cdk/issues/2342)). The depth was read from the pointer's
  absolute x against the visible rows, so it could not reach a depth no visible row occupied
  (nesting into a collapsed root when every row is a root, or into a collapsed parent), and under
  `dir="rtl"` moving left did not deepen. The depth now starts at the lifted node's own level and
  changes by one per indent step the pointer moves toward inline-end (deeper) or inline-start,
  clamped to the band, as the keyboard depth keys do. The step is measured from the rows, with a 24
  px fallback, and the README's drag section states the contract.

## [0.36.0] - 2026-10-16

### Added

- **Tooltip**, **Hover card** — a trigger subclass can veto hover and focus opens
  ([#2517](https://github.com/tutkli/forty-cdk/issues/2517)). `ForTooltipTrigger` and
  `ForHoverCardTrigger` gain a `protected canOpen()` hook, `true` by default, read before a hover or
  a keyboard focus asks the root to open, so it may depend on signals. 0.35.0 made the triggers'
  event handlers `private`, which left a wrapper extending the trigger with no way to stay closed
  while it has nothing to show. The hook gates opens only: it does not close an open overlay, and
  the root's `open` model and `show()` do not consult it. The "Wrapping in a design system" sections
  of the Tooltip and Hover card READMEs show a wrapper overriding it.

### Fixed

- **Dialog**, **Drawer** — a component opened through `ForDialogManager` / `ForDrawerManager` with
  an `injector` stays inside the overlay's field boundary, and its per-open injector is destroyed
  ([#2282](https://github.com/tutkli/forty-cdk/issues/2282)). On the `open({ injector })` path the
  opened component's injector skipped the `[forDialog]` / `[forDrawer]` host, so a control inside it
  registered with a `[forField]` the caller sat in, taking that field's label, description and error
  wiring. That injector was also never destroyed, so the services passed in `providers` never ran
  their `ngOnDestroy` or `DestroyRef` teardown. Both managers now keep the boundary, and destroy
  each injector they create once the closed overlay unmounts.

- **Menu** — sibling submenus are mutually exclusive, and a hover close no longer strands focus
  ([#2315](https://github.com/tutkli/forty-cdk/issues/2315)). A hover, tap, click or keyboard open
  of a `[forMenuSub]` could leave its open sibling open too; opening one now closes the other first.
  A close on pointer leave, or from a sibling opening, dropped focus to `<body>` when it was inside
  the closing submenu, so the menu stopped answering the keyboard; focus now returns to that
  submenu's `[forMenuSubTrigger]`, and stays where it is when it was outside the submenu chain.

- **Toast** — `duration`, `maxVisible` and `hotkey` follow a scoped `provideForToastDefaults`, and
  the hotkey reports only the focus it moved
  ([#2295](https://github.com/tutkli/forty-cdk/issues/2295)). The viewport read those three keys
  from the root-provided `ForToastManager`, so a feature shell providing its own defaults kept the
  root's duration, cap and hotkey, and a declarative `<div forToast>` with no `[duration]` ignored
  the defaults token entirely. Both now read the scope they render in. Pressing the hotkey while the
  viewport is inerted behind a modal (`overModal: 'inert'`) no longer swallows the key, and it no
  longer focuses a toast that is still playing its leave animation.

- **Toast** — a swipe dismissal leaves `data-swipe="end"` on the node it unmounts
  ([#2296](https://github.com/tutkli/forty-cdk/issues/2296)). A toast kept in the DOM by
  `animate.leave` or the viewport's `animateLeave` still carried the last painted
  `data-swipe="move"` and movement variables, so an exit animation keyed on `"end"` never ran. The
  terminal state and the released `--for-toast-swipe-movement-x` / `-y` are now written before
  `(dismiss)` fires, and follow `provideCssVarNamespacing()`. The README's hero caption no longer
  says a drag swipes the toast away, since the hero leaves swipe off; the "Swipe right to dismiss"
  example shows it.

## [0.35.0] - 2026-10-16

### Added

- **Virtualization** — `injectVirtualizer` takes an `estimateVersion` signal
  ([#2225](https://github.com/tutkli/forty-cdk/issues/2225)). Each new value after the first render
  re-estimates every item not yet measured, so an estimate that changes at runtime (a density
  toggle) moves the total size and the item offsets with it, while an item already measured keeps
  its size.

- **Virtualization**, **Table virtualization** — `cancelScroll()` stops a scroll still in flight
  ([#2492](https://github.com/tutkli/forty-cdk/issues/2492)). `ForVirtualizer`, `ForVirtualViewport`
  and `ForTableVirtualized` gain `cancelScroll()`, which stops a `scrollToIndex` / `scrollToOffset`
  (`scrollToRow` on the table) that is still correcting its position while the rows around its
  target are measured, and leaves the container where it is. `[forVirtualReorder]` and
  `[forTableRowReorder]` call it when a pointer drag lifts a row, so a scroll still landing no
  longer moves the rows under the pointer. A new scroll already replaces the running one, so call it
  only to stop without starting another, for instance when your own pointer gesture takes over the
  container, as the Virtualization README's "Jumping to an item" section shows.

### Changed

- **Slider — BREAKING.** `[forSlider]`'s `[min]` / `[max]` inputs are renamed `[rangeMin]` /
  `[rangeMax]` ([#2218](https://github.com/tutkli/forty-cdk/issues/2218)). Angular reserves `min`
  and `max` on every node carrying `[formField]`, so a form-bound slider failed to compile with
  NG8022 when given bounds, and no Signal Forms rule can supply them to an array-valued field: it
  was stuck at 0..100. `[forSlider] [formField]="f.price" [rangeMin]="0" [rangeMax]="1000"` compiles
  and reports those bounds. `FOR_SLIDER_HOST_DIRECTIVE_INPUTS` swaps `'min'` / `'max'` for
  `'rangeMin'` / `'rangeMax'`, and the inputs drop their `number | undefined` write type.
  `ForSliderContext.minValue` / `maxValue` are unchanged, and `FORCDK-SLIDER-002` names the new
  inputs.

- **Peer dependencies — BREAKING.** `@angular/core`, `@angular/common` and `@angular/forms` now peer
  from `^22.1.0`, and `@angular/platform-browser` `^22.1.0` is a new required peer
  ([#2480](https://github.com/tutkli/forty-cdk/issues/2480)). The library resolves its custom
  property names through `CssVarNamespacer`, which Angular made public in 22.1. Every browser app
  and `@angular/platform-server` already depend on `@angular/platform-browser`.

- **Every primitive — BREAKING.** Members a class declared `protected` only so its own template or
  host bindings could read them are now `private`
  ([#2487](https://github.com/tutkli/forty-cdk/issues/2487)): 784 of the library's 912 `protected`
  members, which the `.d.ts` files now list as untyped `private` placeholders. A subclass that read
  or overrode one of them no longer compiles, and neither does one that declares its own member
  under the same name. A member a subclass is meant to read or override, or one that implements an
  abstract base member, stays `protected`. **Read the public input, signal or context member
  instead, and rename a subclass member that collides.**

- **Calendar, Combobox, Listbox, Menubar, Navigation menu, Radio group, Select, Slider, Tabs, Time
  picker, Toggle group, Tree, Virtualization — BREAKING.** Item handles and contexts type an unbound
  value as `T | Unset` ([#2505](https://github.com/tutkli/forty-cdk/issues/2505)). An item piece
  registers with its root before Angular writes its `[value]` binding, so for one change-detection
  pass its value is a sentinel, which the handles and contexts these primitives publish typed as
  plain `T`. Members such as `ForListboxOptionHandle.value`, `ForTreeItemContext.value` and the
  navigation menu context's `isOpen(value)` now say `T | Unset`, and `forty-cdk/shared` exports
  `Unset` and the `isUnset` type guard. **Code that implements or reads these contexts through their
  tokens narrows the value with `isUnset` before it reaches anything that expects a `T`**, as the
  Shared README's "Narrowing an item's unbound value" section shows.

- **Tree — BREAKING.** `ForTreeDefaults.dragAnnounceMove` and `dragAnnounceDrop` receive
  `total: number | null` ([#2401](https://github.com/tutkli/forty-cdk/issues/2401)). A drop into a
  collapsed parent has no rendered children to count, so the builders receive `null` there, and the
  English default leaves the total out. **A custom builder passed to `provideForTreeDefaults` must
  handle `null`.**

### Fixed

- **Floating overlays**, **Select**, **Drawer**, **Table** — every `--for-*` custom property follows
  `provideCssVarNamespacing()` ([#2480](https://github.com/tutkli/forty-cdk/issues/2480)). The
  host-bound properties were namespaced by the consumer's compiler, but the ones written from code
  kept their raw names, so with namespacing on no stylesheet could read all of them: popovers, menus
  and selects lost their `--for-floating-anchor-*` / `--for-floating-available-*` sizing and
  transform origin, a drawer stopped following the finger, and resized table columns snapped back to
  their declared width. A `--for-floating-arrow-offset` set in component styles never reached the
  arrow. The positioners, the drawer's swipe displacement, the table's column widths and the `var()`
  strings the arrow and `ForTableBody.track` build now all use the namespaced name; with namespacing
  off every name is unchanged.

- **Virtualization**, **Table virtualization** — a data shrink no longer throws, and a changed
  estimate or key function reaches the windowing core
  ([#2225](https://github.com/tutkli/forty-cdk/issues/2225)). `injectVirtualizer` passed the count
  to `@tanstack/virtual-core` only from an effect, so a read in the same pass still computed the old
  window. Deleting or filtering rows in a `[forVirtualViewport]` keyed with `[getItemKey]`, or
  calling `scrollToIndex` right after shrinking a keyed `injectVirtualizer` list, threw a
  `TypeError` from the key function, and the `[forTableVirtualized]` raw anatomy threw from its row
  template when a filter left fewer rows than the window held. Every read now hands the core the
  current count first. `[forVirtualViewport]`'s `[estimateSize]` and `[forTableVirtualized]`'s
  `[estimateRowSize]` apply after the first render to every row not yet measured,
  `[forVirtualViewport]`'s `[getItemKey]` re-keys every row when a different function is bound, and
  a host destroyed before its first render releases the core's observers and listeners. The
  table-virtualization README's infinite-scroll snippet reads its view query inside a `computed`
  instead of in a field initializer, where it threw NG0951.

- **Slider** — a touch drag started on the bare track survives finger drift across the page's scroll
  axis ([#2218](https://github.com/tutkli/forty-cdk/issues/2218)). Only `[forSliderThumb]` set
  `touch-action`, so on a scrollable page the browser took a pan that started on `[forSliderTrack]`,
  fired `pointercancel` and committed the mid-gesture value through `(valueCommit)`. The track now
  binds the same `pan-y` (horizontal) / `pan-x` (vertical) value, omitted while disabled or
  readonly. The README's API table now documents the `[0]` `value` default, the `null` `dir` default
  that resolves the ambient direction, and the `data-required` hook.

- **Number input** — a commit normalises only the text the user typed
  ([#2216](https://github.com/tutkli/forty-cdk/issues/2216)). Enter or blur rounded and clamped
  whatever value the field held, so tabbing through a field rewrote a bound value nobody typed,
  readonly fields included: `0.075` under `{ style: 'percent' }` became `0.08`, `15` above
  `[max]="10"` became `10`, `(valueChange)` fired and Signal Forms marked the field dirty. A stepped
  value off the format's precision was rounded back on blur too. Only a value parsed from typed text
  is rounded and clamped now; any other value keeps what it holds and only its text is reformatted.
  An Enter that commits and submits the form in one keystroke now submits the committed value, where
  the hidden input still carried the typed one.

- **Tree** — checkbox mode is multi-select
  ([#2224](https://github.com/tutkli/forty-cdk/issues/2224)). `selectionMode="checkbox"` without
  `multiple` left `aria-multiselectable` off, an inherited `selectionFollowsFocus` default from
  `provideForTreeDefaults` replaced the checked set on every arrow move, and a virtualized checkbox
  or `multiple` tree in that scope threw in dev mode on its first keyboard move. A checkbox tree now
  reports `aria-multiselectable="true"`, and `selectionFollowsFocus` is ignored under `multiple` or
  checkbox mode. With `cascade`, Shift+Arrow, Shift+Space and Ctrl/Cmd+A toggle each node together
  with its subtree and keep every visible ancestor in step, where they bypassed the cascade; in a
  virtualized tree an ancestor outside the rendered window is left as it is, as the README's
  "Intentional limitations" section documents.

- **Tree** — the drop feedback describes the drop that will happen
  ([#2401](https://github.com/tutkli/forty-cdk/issues/2401)). `data-drop-target` is now present only
  when a drop position resolves and `[canDrop]` accepts the event that drop would commit, checked on
  lift and on every move through the same event the drop commits, so a row no longer advertises a
  drop the veto will refuse. A drop into a collapsed parent no longer announces a sibling total it
  cannot see; the position is unchanged, since the node lands as the first child. The README's
  drop-indicator recipe puts a class on the row and offsets the label with `inset-inline-start` from
  the anchor's own level, so it neither double-indents nor ignores RTL.

- **Date field**, **Time field** — a range endpoint keeps what was typed when focus leaves it, and a
  cleared segment retypes onto the bound value
  ([#2208](https://github.com/tutkli/forty-cdk/issues/2208)). In `ForDateRangeField` and
  `ForTimeRangeField`, an endpoint edited into an out-of-order range, or with a segment cleared, was
  rewritten from its previous value on blur: the edit vanished with its `aria-invalid` and
  `data-range-error`, while `value()` stayed `null` under a range that looked complete. In a single
  `ForTimeField`, a segment cleared and retyped composed onto 2000-01-01 instead of the bound date,
  and a `ForDateField` at granularity `'day'` composed midnight instead of the bound time. Leaving a
  single field or a complete range still clamps its segments.

- **Table** — grid ArrowRight / ArrowLeft stop at the row edge
  ([#2222](https://github.com/tutkli/forty-cdk/issues/2222)). In grid and treegrid mode they wrapped
  into the next or previous row, and ArrowLeft from the first data cell climbed into the header;
  they now stop at the row's first or last cell, and with `loop` wrap to the other end of the same
  row. A treegrid row marked expandable without a `[value]` no longer swallows ArrowRight: the key
  moves to the next cell. The README states that every treegrid row emits `aria-level` /
  `aria-posinset` / `aria-setsize`.

- **Table** — grid header controls are reachable from the keyboard
  ([#2223](https://github.com/tutkli/forty-cdk/issues/2223)). A resizer, a `[forTableSelectAll]` or
  your own control in a header cell whose header row does not join the roving grid had neither a tab
  stop nor a cell entry; it is a tab stop now. The README, the declarative-columns guide and the
  demos put `[forTableSelectAll]` on a `<span>`, which nothing can focus, and left
  `[forTableRowSelector]` unnamed. **Put `[forTableSelectAll]` on a `<button>` and give every row
  selector an accessible name, as the README's Anatomy now does.**

- **Navigation menu** — a panel hosted by `[forNavigationMenuViewport]` follows its trigger in Tab
  and reading order ([#2219](https://github.com/tutkli/forty-cdk/issues/2219)). In a mega-menu
  layout the viewport sits after the whole list, so Tab from an open trigger skipped its own panel.
  While an item is open, Tab and Shift+Tab now move as if the panel sat right after its trigger, and
  `[forNavigationMenuItem]` sets `aria-owns` to the panel so assistive technology reads it there
  too.

- **Input**, **OTP input** — a native form reset no longer writes the first-render text into the
  `value` attribute ([#2465](https://github.com/tutkli/forty-cdk/issues/2465)). Every control that
  follows a native reset pinned its baseline to `defaultValue`, which is the `value` content
  attribute, so a field mounted with a value already in its model (any field under an `@if`, in a
  `@for` row or in a tab panel) wrote that text into the DOM: a remounted `type="password"`
  `[forInput]` or a masked `[forOtpInput]` exposed its secret to attribute selectors, `outerHTML`
  serialisers and `MutationObserver`s. The baseline is kept in memory now, and a reset still returns
  the field to it.

- **Carousel** — Start rotates while focus or the pointer is inside, and the dots' tab stop follows
  the current slide ([#2213](https://github.com/tutkli/forty-cdk/issues/2213)). Activating the
  rotation control, or calling `play()`, while focus or the pointer was inside the carousel left it
  paused for as long as either stayed inside, so a keyboard user's Start did nothing. A Start the
  user asks for now rotates at once, and only a hidden page still holds it; an autoplay that started
  on its own keeps pausing on hover and focus. The indicator tab stop moved off the current dot
  after prev / next, autoplay or a drag; it now follows the current slide.

- **Calendar**, **Combobox**, **Drag & drop**, **Menubar**, **Slider**, **Table**, **Time picker**,
  **Virtualization** — ten pieces no longer throw NG0950 before their binding is written
  ([#2442](https://github.com/tutkli/forty-cdk/issues/2442)). `<for-table-body>` inside a wrapper
  component threw on its first render, because the table root reads its `rows` for `aria-rowcount`
  before the wrapper binds them, and so did a `[forMenubar]` that mounts open with its triggers in
  an `@for`. `[forCalendarCell]`'s `date`, `[forCalendarMonthCell]`'s `month`,
  `[forCalendarYearCell]`'s `year`, `[forComboboxChip]`'s `value`, `[forDraggable]`'s `dragData`,
  `[forMenubarTrigger]`'s `value`, `[forSliderThumb]`'s `index`, `<for-table-body>`'s `rows`,
  `[forTimePickerOption]`'s `value` and `*forVirtualFor`'s `of` are no longer `input.required`, so a
  missing binding no longer fails to compile with NG8008 and throws `FORCDK-CORE-010` in dev mode
  instead. In a production build, a `[forTabsTrigger]`, a listbox or select option or a
  `[forTreeItem]` left without `[value]` no longer writes the library's internal sentinel into
  `[(value)]` or the selection, or hands it to your `compareWith`, and in dev mode an unbound
  `[forNavigationMenuContent]` mounted while closed no longer throws a `TypeError` from its own
  warning.

- **Toolbar** — a disabled `[forToolbarLink]` no longer opens on middle-click
  ([#2385](https://github.com/tutkli/forty-cdk/issues/2385)). It cancelled only `click`, and
  browsers dispatch a middle-click as `auxclick`, so its `href` still opened in a new tab. The
  `tabindex` JSDoc and the README now state the policy the toolbar applies: the arrow keys, Home and
  End skip a disabled item and it never holds the Tab stop, but it stays focusable so an item
  disabled while focused can be left.

## [0.34.0] - 2026-10-15

### Added

- **Toolbar**, **Table**, **Date picker**, **Time picker**, **Time field** — provider helpers for
  subclassed roots ([#2260](https://github.com/tutkli/forty-cdk/issues/2260)). `provideForToolbar`,
  `provideForTableRow`, `provideForDatePicker`, `provideForDateRangePicker`, `provideForTimePicker`
  and `provideForTimeField` return the whole provider set of their root, including the tokens a
  wrapper cannot import, and each root declares its own providers through its helper. A subclass
  that re-provided only `FOR_TOOLBAR_CONTEXT` gave the toolbar a second Tab stop on a nested toggle
  group, and a `ForTableRow` subclass could not be written at all. The wrapping guides no longer
  import from `forty-cdk/core`.

- **Listbox**, **Tree**, **Table** — a configurable keyboard reorder lift key
  ([#2234](https://github.com/tutkli/forty-cdk/issues/2234)). `[forListboxReorder]`,
  `[forTreeNodeDrag]` and grid-mode `[forTableRowReorder]` lifted only on Ctrl/Cmd+Space, which
  macOS and most IMEs take before the page sees it. They now ask the `liftKey` predicate of
  `provideForDragDropDefaults({ liftKey })`, whose default accepts Shift+Enter with no other
  modifier as well as Ctrl/Cmd+Space. A keydown that belongs to an IME composition never lifts, and
  a keyboard lift inside a shadow root no longer cancels on a window blur. The Listbox README's
  "Reordering" section, the Table README's keyboard table and the Tree README's "Keyboard
  interaction" list the keys.

- **Listbox**, **Select**, **Combobox**, **Time picker**, **Menu**, **Dropdown menu**, **Context
  menu**, **Menubar**, **Navigation menu** — `loop` is scope-configurable, and so is the select's
  `selectionFollowsFocus` ([#2262](https://github.com/tutkli/forty-cdk/issues/2262)). Each
  primitive's `provideFor<Primitive>Defaults` takes `loop` (default `true`), and
  `provideForSelectDefaults` takes `selectionFollowsFocus` (default `false`), the values they
  hard-coded before, so nothing changes without a provider. A submenu reads `loop` from
  `provideForMenuDefaults`, not from the dropdown or context menu's defaults.

- **Date field**, **Time field** — `clear()` empties a partly typed entry
  ([#2232](https://github.com/tutkli/forty-cdk/issues/2232)). `ForDateField`, `ForDateRangeField`,
  `ForTimeField` and `ForTimeRangeField` gain `clear()`, which sets the value to `null` and empties
  every segment, a draft or an out-of-order range included. A draft already reports `value()` as
  `null`, so writing `null` through `[(value)]` changed nothing and left the typed digits on screen.
  While a date or time picker adopts the field, `clear()` clears the picker's value and does nothing
  while it is read-only or disabled. **To clear a field from a button, call `clear()` through its
  template reference (`#field="forDateField"`) instead of writing `null`.** The Date field and Time
  field READMEs' API tables list it.

- **Shared** — two library pieces supplying `aria-labelledby` or `aria-errormessage` for one element
  warn `FORCDK-CORE-013` in dev mode ([#2440](https://github.com/tutkli/forty-cdk/issues/2440)).
  Each attribute holds one value, so when a `[forField]` targets a piece that already names itself
  (a content panel, a list, a fieldset, a dialog surface) or two such pieces share an element, only
  one is written and the other is never announced. Both attributes now have one owner per element:
  your static value replaces every library value, otherwise the earliest piece that resolves one is
  written, and the warning fires once while the contention lasts. **Move one of the pieces to
  another element, or write the attribute statically.**

### Changed

- **Date picker, Time picker, Time field — BREAKING.** A subclassed root moves to its provider
  helper ([#2260](https://github.com/tutkli/forty-cdk/issues/2260),
  [#2226](https://github.com/tutkli/forty-cdk/issues/2226)). `forty-cdk/core` no longer exports
  `FOR_CALENDAR_HOST` / `CalendarHost`, which the 0.32.0 and 0.33.0 wrapping guide told a
  date-picker wrapper to import, so that wrapper no longer compiles. A wrapper written before 0.32.0
  compiles but re-provides only `FOR_DATE_PICKER_CONTEXT` and `FOR_DATE_FIELD_HOST`, so a read-only
  or disabled picker leaves its calendar and its projected time source editable. **Replace the
  wrapper's `providers` with `provideForDatePicker(MyDatePicker)`, and do the same with the matching
  helper on a subclassed range picker, time picker or time field.**

- **Menubar — BREAKING.** Only one `@if` per trigger mounts a menu
  ([#2210](https://github.com/tutkli/forty-cdk/issues/2210)). A surface shared by one
  `@if (open() !== null)`, or a `[forMenuContent]` mounted unconditionally, outlived the open state:
  it took focus on load, never moved or returned focus on a switch, and swallowed Escape while the
  bar was closed. Both shapes are retired, together with `ForMenubar.sharedContentId`,
  `ForMenubarContext.sharedContentId` and the `allowsUnconditionalMount` member of `ForMenuContext`
  in `forty-cdk/shared`. A `[forMenuContent]` still mounted while the bar is closed now warns
  `FORCDK-CORE-006` in dev mode. **Wrap each trigger's `[forMenuContent]` in its own
  `@if (open() === '<value>')`, as the README's "Mounting the menus" section shows, and drop any
  read of `sharedContentId`.**

- **Field, Dialog, Drawer, Tooltip, Hover card, Menu — BREAKING.** Five context and directive
  members change shape ([#2217](https://github.com/tutkli/forty-cdk/issues/2217),
  [#2248](https://github.com/tutkli/forty-cdk/issues/2248),
  [#2428](https://github.com/tutkli/forty-cdk/issues/2428),
  [#2257](https://github.com/tutkli/forty-cdk/issues/2257)). `ForFieldContext.registerDescription`
  and `registerError` take the host element. `registerBackdrop` leaves `ForDialogContext` and
  `ForDrawerContext`, and `registerHandle` leaves `ForDrawerContext`: the pieces register
  themselves. `pointerLeaveTrigger` on `ForTooltipContext` and `ForHoverCardContext` accepts `null`,
  a leave with no destination. `ForMenuSub.disabled` is now a read-only signal of the effective
  state, its own `[disabled]` or a disabled parent menu. **Code that implements or calls these
  contexts through their tokens must follow the new members.**

- **Shared — BREAKING.** `RovingTabindex.hasActive` (`forty-cdk/shared`) is a method returning
  `boolean` instead of a `Signal<boolean>`
  ([#2239](https://github.com/tutkli/forty-cdk/issues/2239)). It discounts a stale active element at
  the time of each call, so a `computed` or host binding that calls `hasActive()` reads as before.
  Code typed against `Signal<boolean>` no longer compiles, and a reference stored or passed without
  the instance, such as `const gate = roving.hasActive`, throws when called. **Call it bound: pass
  `() => roving.hasActive()` where you passed the signal.**

- **Drawer, Carousel, Toast — BREAKING.** `SwipeEventDetail` (`forty-cdk/shared`) gains a required
  `target`, the pressed element ([#2233](https://github.com/tutkli/forty-cdk/issues/2233)), which
  the toast's swipe outputs carry. **A hand-built `SwipeEventDetail` must add `target`.**

- **Popover, Dialog, Drawer, Tooltip, Select, Drag and drop — BREAKING.** Direction follows a `dir`
  above a shadow host, and a portaled surface inherits when none is declared
  ([#2235](https://github.com/tutkli/forty-cdk/issues/2235)). A primitive inside a
  `ViewEncapsulation.ShadowDom` component resolved ltr whatever `dir` sat above its host; it now
  follows it. Every portaled surface, backdrop and toast viewport was stamped `dir="ltr"` when
  nothing declared a direction; it is now stamped only when an ancestor or `<html>` declares one, so
  the overlays of an app that sets `direction: rtl` in CSS inherit it again. Drag previews keep the
  dragged item's direction. **If your overlay CSS matches `[dir="ltr"]`, declare `dir` on
  `<html>`.**

- **Tree**, **Table** — `data-highlighted` follows the pointer
  ([#2264](https://github.com/tutkli/forty-cdk/issues/2264)). As in Listbox, Select and Time picker,
  the hovered enabled node, or grid / treegrid cell, now carries `data-highlighted`, and the focused
  one carries it only while nothing is hovered. Hover moves neither focus nor the tab stop, and the
  next arrow key or leaving the tree / table hands the highlight back. In a virtualized tree, hover
  also moves `aria-activedescendant`. **If you styled `[data-highlighted]` as the focus indicator of
  these two primitives, it now also shows on hover.**

- **Listbox**, **Tree**, **Table** — Shift+Enter lifts a reorderable item
  ([#2234](https://github.com/tutkli/forty-cdk/issues/2234)). With the new default `liftKey`,
  Shift+Enter on a focused `[forListboxReorder]` option, `[forTreeNodeDrag]` node or grid-mode
  reorderable row starts a keyboard reorder and no longer reaches your own handlers. **To keep
  Ctrl/Cmd+Space only, pass
  `provideForDragDropDefaults({ liftKey: (e) => e.key === ' ' && (e.ctrlKey || e.metaKey) })`.**

- **Input**, **Textarea**, **Search**, **Number input**, **OTP input**, **Checkbox**, **Switch**,
  **Toggle**, **Radio group**, **Select**, **Listbox**, **Combobox**, **Slider**, **Date field**,
  **Time field**, **Date picker**, **Time picker** — a native form reset returns every control to
  its first-render value ([#2432](https://github.com/tutkli/forty-cdk/issues/2432),
  [#2209](https://github.com/tutkli/forty-cdk/issues/2209)). The controls that submit through a
  hidden input kept their value through a `<form>` reset, and the date and time fields kept a partly
  typed draft. The text controls emptied the element but not `value()`, so the next blur brought the
  old text back. Every control now writes the value it held at first render back into its model, the
  date and time fields and field-anatomy pickers drop their draft, and a reset another listener
  cancels changes nothing. **A text control now resets to its first-render text instead of `''`; to
  reset to other values, `preventDefault()` the `reset` event and write them through the model.**

- **Testing** — the event helpers behave like a browser press in more cases
  ([#2256](https://github.com/tutkli/forty-cdk/issues/2256)). `pressKey`, `pointerEvent` and every
  event `pressWithMouse` sends are now composed, so a key or press inside a shadow root reaches the
  document listeners an overlay dismisses on. `pressWithMouse` focuses across open shadow roots,
  treats `contenteditable` and `<summary>` as focusable, and skips disabled controls and
  disabled-fieldset descendants; a `pointerdown` listener that prevents the default now suppresses
  `mousedown`, `mouseup` and the focus move. `withFlippableReducedMotion().set()` also notifies
  `addListener` listeners and `onchange`. **Pass `{ composed: false }` to `pressKey` /
  `pointerEvent` to keep a non-composed event.**

### Fixed

- **Dialog**, **Drawer**, **Popover**, **Select**, **Combobox**, **Dropdown menu**, **Context
  menu**, **Time picker**, **Date picker**, **Tabs**, **Stepper** — Tab at the edges of a modal or
  an overlay ([#2236](https://github.com/tutkli/forty-cdk/issues/2236),
  [#2237](https://github.com/tutkli/forty-cdk/issues/2237)). Inside a dialog or drawer, the modal's
  focus trap took Tab before an open overlay could: select, the menus and the time picker left focus
  on their trigger, and a popover or date picker sent it to the dialog's first control and closed
  with the wrong reason. Tab past the overlay's last control now moves to the element after its
  trigger (Shift+Tab to the trigger) and closes it with reason `'tab'`, while the trap still wraps
  at the dialog's own edges. A named native radio group now counts as one tab stop at those edges:
  Tab from a checked radio that ends a modal wraps instead of leaving it, Shift+Tab lands on the
  checked radio, and a popover or date picker ending in one tabs out to the trigger. A Tabs or
  Stepper panel re-measures its fallback `tabindex` when a descendant's `href` or `controls`
  changes.

- **Date picker**, **Time picker**, **Popover**, **Dropdown menu**, **Context menu**, **Menubar**,
  **Select**, **Combobox** — return focus goes where the close left it
  ([#2214](https://github.com/tutkli/forty-cdk/issues/2214),
  [#2250](https://github.com/tutkli/forty-cdk/issues/2250)). Closing a non-modal date or time picker
  by pressing or focusing outside it returned focus to the trigger, taking it from the control just
  clicked; focus now stays where the interaction put it and `(autoFocusOnClose)` is not emitted, as
  in Popover, Select and the menus. With `anatomy="field"`, pressing a segment closes the surface
  and leaves focus on that segment. A close reason also survived a reopen through `[(open)]`, so
  after a Tab close a model-driven open and close skipped the return and left focus on `<body>`, and
  `ForPopover.lastCloseReason()` reported the stale reason while open; it is now `null` on every
  open.

- **Dialog**, **Drawer** — nested modal stacks follow declared nesting, and peers belong to their
  own modal ([#2242](https://github.com/tutkli/forty-cdk/issues/2242)). A parent and child modal
  opened in one render pass left the child inert and unfocused, with Escape closing the parent; the
  child is now topmost, focused and the first one Escape closes, and a nested drawer's `data-depth`
  is correct. A non-modal dialog or drawer opened from inside a modal is no longer inert, and an
  overlay opened from a background modal is now inert and hidden from assistive technology while a
  nested modal sits on top.

- **Dialog**, **Drawer** — the trigger of an open non-modal surface closes it
  ([#2249](https://github.com/tutkli/forty-cdk/issues/2249)). Pressing it dismissed the surface on
  `pointerdown` as an outside press, and the click opened it again, so the trigger could never close
  it; the same hit a container-scoped modal surface whose trigger sits outside the container. The
  open controlling trigger now counts as inside the surface, as on Popover, so the press emits no
  `(dismiss)` or `(interactOutside)` and the click closes it through `[(open)]`.

- **Dialog**, **Drawer** — the backdrop sits directly under its own surface
  ([#2246](https://github.com/tutkli/forty-cdk/issues/2246)). The backdrop was appended after its
  surface, so the README styling, which sets no `z-index`, painted it over the dialog. It is now
  inserted immediately before its surface, and each backdrop of a stacked pair sits under its own.
  The docs now state that a template `animate.leave` inside a component opened by `ForDialogManager`
  / `ForDrawerManager` never runs (use `animateLeave` / `backdropAnimateLeave`) and that
  `returnFocus` applies in modal mode only.

- **Drawer**, **Dialog**, **Table**, **Date picker** — a handle, backdrop or wrapper survives a
  structural swap ([#2248](https://github.com/tutkli/forty-cdk/issues/2248)). Swapping a
  `[forDrawerHandle]`, a `[forDialogBackdrop]` / `[forDrawerBackdrop]` or a `[forDrawerWrapper]`
  with two sibling `@if` blocks threw in production and aborted the render. The newest registration
  now wins, a swapped-out wrapper gets its inline styles back, and a duplicate still mounted once
  the render settles warns `FORCDK-CORE-005` in dev mode. `FORCDK-CORE-001`, `FORCDK-DRAWER-005` and
  `FORCDK-DRAWER-006` are retired. `FORCDK-TABLE-005` is now dev-only: in production a row def with
  both a cell template and `placeholderCells` renders placeholder cells, and one with neither
  renders an empty cell spanning the row. The date picker's adapter and range-mode errors
  (`FORCDK-DATE-PICKER-001`, `-005`, `-006`) throw on a pick instead of at mount.

- **Tooltip**, **Hover card** — scroll suppression is scoped to the overlay's own trigger, and a pen
  or a mouse leaving the window closes the surface
  ([#2243](https://github.com/tutkli/forty-cdk/issues/2243),
  [#2428](https://github.com/tutkli/forty-cdk/issues/2428)). Any scroll on the page, an
  auto-scrolling log or a scroll inside the card included, suppressed hover opens of every tooltip
  and hover card, and returning to the trigger after scrolling the card let its pending close fire.
  Only a scroll of a container holding that overlay's trigger now suppresses its hover open, the
  same rule applies to `show()`, and a closed overlay no longer does work on scroll. A pen leaving
  the trigger, a pen lifted out of hover range over it or just past it, and a mouse leaving the
  window from it left the surface open until Escape, a scroll or a blur; each now closes it like a
  mouse leave.

- **Hover card**, **Tooltip** — Tab leaves the hover card from the trigger's place, and a swapped
  trigger no longer holds the surface open
  ([#2252](https://github.com/tutkli/forty-cdk/issues/2252)). Tab from the card's last control
  jumped to the end of the page and the card closed only after `closeDelay`; Tab now moves to the
  element after the trigger, Shift+Tab lands on the trigger, and both close the card at once. A
  trigger swapped by `@if` under the pointer left the root hovered, so a later focus-opened tooltip
  or card stayed open after blur.

- **Navigation menu** — Escape belongs to whatever holds focus
  ([#2258](https://github.com/tutkli/forty-cdk/issues/2258)). A hover-opened panel swallowed an
  Escape pressed in a popover that kept focus beneath it, so nothing closed; that Escape now closes
  the popover and the panel stays, never passing a modal layer. An Escape that cancels an IME
  composition inside the panel, or that an inner widget already claimed with `preventDefault()`, no
  longer closes the panel.

- **Field**, **Fieldset** — consumer ids survive, and `[forFieldControl]` disables the native
  control ([#2217](https://github.com/tutkli/forty-cdk/issues/2217)). A static `id` on `[forLabel]`,
  `[forFieldDescription]` or `[forFieldError]` inside a field was overwritten by a generated one; it
  is now kept, and the control's `aria-labelledby` / `aria-describedby` / `aria-errormessage`
  reference it. A standalone `[forLabel]` keeps its own `for` and `id`, and a standalone
  `[forFieldsetLegend]` its `id`. `[forFieldControl]` swallowed `[disabled]` and left the native
  control enabled; it now sets the native `disabled` from its own input or a surrounding disabled
  `[forFieldset]`.

- **Field**, **Tooltip** — a field control that is also a tooltip trigger keeps its description
  ([#2251](https://github.com/tutkli/forty-cdk/issues/2251)). `[forField]` and `[forTooltipTrigger]`
  each overwrote `aria-describedby` on the same control, so it lost its description and error ids on
  first render and after every tooltip toggle. The attribute now carries your own static ids, then
  each library piece's ids in registration order.

- **Date field**, **Time field**, **Date picker**, **Time picker** — a Signal Forms reset drops a
  partly typed entry ([#2232](https://github.com/tutkli/forty-cdk/issues/2232)). A partly typed
  date, a time with an empty AM/PM, or a half-entered or out-of-order range reports `value()` as
  `null`, so `form().reset()` never reached the segments: the digits stayed, and a later keystroke
  could commit a range built from them. The four fields and the field-anatomy pickers now implement
  `reset()`, which empties the segments.

- **Date field**, **Time field**, **Date picker**, **Time picker** — segment fields keep their tab
  stop and read AM/PM correctly ([#2239](https://github.com/tutkli/forty-cdk/issues/2239)). When the
  focused segment unmounted, on a granularity change or an `hourCycle` switch while AM/PM held the
  tab stop, every segment was left at `tabindex="-1"`; the first segment now takes the tab stop
  back. An empty AM/PM segment carries the empty-segment `aria-valuetext`, and ArrowUp / ArrowDown
  toggle a filled period instead of always setting PM / AM. In a locale whose 12-hour clock counts
  0–11 (`ja-JP`), the hour segment does too, matching the time picker's labels. Digits from
  consecutive Unicode digit blocks type their real value instead of 9.

- **Date picker**, **Time field**, **Time picker** — a date-time picker's time source follows its
  `readonly` and `disabled` ([#2226](https://github.com/tutkli/forty-cdk/issues/2226)). A time field
  or `[forTimePicker]` projected into a read-only or disabled `[forDatePicker]` stayed editable; it
  now takes both states without a binding, like the calendar, reflects them in its attributes, and a
  disabled time picker does not open. `ForTimePicker` and `ForTimePickerContext` gain
  `effectiveReadonly`. A typed time the picker clamps into `[minDate, maxDate]` keeps its typed
  segments until focus leaves, as in a standalone time field.

- **Date picker** — `FORCDK-CORE-003` under the date picker's scope
  ([#2260](https://github.com/tutkli/forty-cdk/issues/2260)). A named `[forDatePicker]` at a time
  granularity over a day-only adapter, with a value and no projected field, reported the error as
  `[forty-cdk/core]` from its hidden input. It now reports as `[forty-cdk/date-picker]`, and the
  date fields report under `[forty-cdk/date-field]` on the same path.

- **OTP input**, **Number input** — a value written while the input is focused reaches it
  ([#2209](https://github.com/tutkli/forty-cdk/issues/2209)). Clearing an OTP code after a rejected
  entry, or writing a Number input's value, while the field held focus stayed out of the DOM, and
  the next keystroke brought the old text back; it now lands at once. OTP input derives `inputmode`
  from `allowedPattern` (numeric only for a digits-only pattern) and no longer emits a native
  `pattern`, names its input from a static `aria-label` on the wrapper, and gives the input an `id`
  of its own for a field label, leaving a static `id` on the wrapper.

- **Listbox**, **Select**, **Combobox** — pressing an option or a combobox action focuses it in
  Safari and macOS Firefox too ([#2240](https://github.com/tutkli/forty-cdk/issues/2240)). Those
  browsers do not focus a `<button>` on press, so after clicking an option of a multi-select or an
  in-flow listbox, focus fell to the surface or `<body>` and the arrow keys and typeahead stopped
  working. Options, a read-only listbox's or select's included, and `[forComboboxAction]` now focus
  themselves on press. A `<button>` of your own inside the popup is still left to the browser, as
  the Select README's Accessibility section notes. Dialog and drawer triggers move focus with
  `preventScroll`.

- **Radio group**, **Tabs**, **Toolbar**, **Toggle group**, **Accordion**, **Carousel**,
  **Listbox**, **Select**, **Combobox**, **Menu**, **Menubar**, **Navigation menu**, **Stepper**,
  **Tree**, **Table**, **Drag and drop** — Alt- and Cmd-held arrows go to the browser
  ([#2241](https://github.com/tutkli/forty-cdk/issues/2241)). Alt+Arrow and Cmd+Arrow, the history
  Back / Forward shortcuts, were handled as plain arrows and cancelled, so they could check another
  radio or activate another tab. Arrows held with Alt or Meta are no longer handled or prevented,
  nor are Home, End and the Page keys in the lists, and tree / treegrid expand and collapse ignore
  them too.

- **Listbox**, **Select**, **Combobox**, **Tree** — a virtualized list keeps its place after the
  active row scrolls away ([#2238](https://github.com/tutkli/forty-cdk/issues/2238),
  [#2231](https://github.com/tutkli/forty-cdk/issues/2231)). Typeahead restarted from the top and
  emitted `(scrollToIndex)` to row 0 or the first match; it now continues after the remembered
  position, like the arrow keys. A virtualized combobox with `[autoHighlight]="false"` sent
  ArrowDown back to option 0, and Enter skipped the pick and submitted the enclosing form; both now
  resume from the remembered option, which a query change or a close clears.

- **Listbox**, **Select**, **Combobox**, **Tree**, **Table**, **Menu**, **Menubar**, **Time picker**
  — a scroll under a resting cursor no longer moves the highlight in Safari
  ([#2433](https://github.com/tutkli/forty-cdk/issues/2433)). WebKit fires a `pointermove` under a
  stationary cursor after content scrolls, so a wheel scroll handed the highlight, and with it the
  next Enter, to the row under the pointer, or moved focus in a menu. A move that did not change the
  pointer's position after a scroll is now ignored.

- **Table**, **Listbox**, **Select**, **Combobox**, **Tree** — selection labels follow
  `compareWith`, and table select-all no longer throws on a very large set
  ([#2263](https://github.com/tutkli/forty-cdk/issues/2263)). Select's trigger labels and open-time
  anchor, and Combobox's chip labels, matched a selected value by its `itemToFormValue` string; they
  now use `compareWith`, so they agree with `aria-selected`. Select-all over a very large
  `selectableValues` threw a call-stack error. A Shift+Arrow range move in Listbox and Select no
  longer lets a resting pointer take the highlight. **With object values that are not the option
  objects themselves, pass a `compareWith`.**

- **Select**, **Time picker** — the open lands where the key asked, and Tab leaves through the
  trigger ([#2261](https://github.com/tutkli/forty-cdk/issues/2261)). Once the listbox is
  positioned, the option that received focus is scrolled into view in both popper and item-aligned
  modes, so an End open on a long list shows its last option; the time picker did not scroll at all.
  A virtualized select honours Home, End and ArrowUp with no value, emitting `(scrollToIndex)` for
  an off-window target. A Tab from your own control inside the listbox, or from a listbox whose
  options are all disabled, closes it without committing and continues from the trigger instead of
  from the end of `<body>`. Typeahead on a closed select that matches the current value no longer
  emits `(valueChange)`.

- **Combobox** — the picker trigger opens on the selection, and its popup is the dialog it announces
  ([#2230](https://github.com/tutkli/forty-cdk/issues/2230)). ArrowDown / ArrowUp on
  `[forComboboxTrigger]` open on the committed selection, falling back to the first / last enabled
  option, as `[forSelectTrigger]` does. In the picker anatomy, the trigger reflects
  `aria-haspopup="dialog"` instead of `"listbox"` and carries an `id` (a static one is kept), and
  `[forComboboxContent]` becomes a `role="dialog"` named by the trigger, unless it carries its own
  `aria-label` or `aria-labelledby`.

- **Menu**, **Dropdown menu**, **Context menu**, **Menubar** — disabled items keep focus off on a
  press and still let focus leave, and a disabled menu disables its submenus
  ([#2257](https://github.com/tutkli/forty-cdk/issues/2257)). A mouse press on a disabled item, a
  disabled sub-trigger or a disabled menubar trigger focused it, and a press on the surface, a group
  label or a separator moved focus to the surface; both now leave focus where it was. An item that
  became disabled while focused ignored every key, trapping focus; it now answers the arrows, Home /
  End, typeahead and Tab, and only activation stays blocked. A disabled root now disables every
  sub-trigger and every item of its submenus.

- **Tree** — focus restore follows the node that held focus
  ([#2239](https://github.com/tutkli/forty-cdk/issues/2239)). A focused node disabled and then
  removed dropped focus to `<body>`; it now hands focus to its neighbour. Removing a node while
  focus was elsewhere pulled focus, and the scroll position, into the tree; it no longer does.

- **Tree** — a node drag owns the keyboard, Escape and the focus outcome
  ([#2265](https://github.com/tutkli/forty-cdk/issues/2265)). While a node was lifted, `*`,
  typeahead and item key handlers could re-expand its subtree, offer its descendants as drop rows or
  move focus; every unmapped key is now consumed while lifted (Ctrl/Cmd/Alt chords and function keys
  pass), Home / End move to the first / last row, and a lifted node's descendants are never drop
  targets. Escape did not cancel a pointer drag and closed an enclosing dialog; it now cancels it
  and is consumed, in table row reorder and virtual reorder too. A drop made while focus was on the
  node, by pointer or keyboard, moves focus with it.

- **Virtual reorder**, **Table**, **Drag and drop** — a keyboard cancel and a keyboard drop keep
  focus on the right item ([#2247](https://github.com/tutkli/forty-cdk/issues/2247)). Escape after
  moving a lifted row past the rendered window destroyed the origin row and dropped focus to
  `<body>`; the origin row now scrolls back into view and keeps focus, in `[forVirtualReorder]` and
  virtualized table row reorder. A keyboard drop in a `[forDropList]` whose `@for` tracks by
  `$index` focused the old slot's new occupant; it now focuses the moved item, matched by
  `[dragData]`. `ForVirtualViewport` exposes its rendered window as `range()`.

- **Drawer**, **Carousel**, **Toast** — swipes are measured from the press
  ([#2233](https://github.com/tutkli/forty-cdk/issues/2233)). The drawer's `handleOnly` check and
  the inner-scroll guard of the drawer and carousel tested the element under the pointer when the
  drag armed; they now test the element the press landed on, read a scroller's edge in its own
  writing direction with 1 px of tolerance, and cross open shadow roots. The surface or track
  follows the finger from the press instead of trailing it by the arming distance. A drawer release
  that ends behind the press point now resolves a snap and emits `(swipeEnd)` instead of
  `(swipeCancel)`. `SwipeEventDetail` gains `target`, as the Changed entry above records.

- **Stepper**, **Table** — button pieces never submit a form, and `(complete)` follows
  `selectedIndex` ([#2259](https://github.com/tutkli/forty-cdk/issues/2259)). `[forStepperTrigger]`,
  `[forTableColumnResizer]`, `[forTableSelectAll]` and `[forTableRowSelector]` on a `<button>` now
  force `type="button"`, so they no longer submit a surrounding `<form>`. A disabled stepper leaves
  Arrow, Home and End unconsumed instead of moving focus, an empty stepper no longer reads as
  completed, and `(complete)` fires only when `selectedIndex` moves into the completed state, never
  when the step list empties or shrinks.

- **Toggle group** — a preselected `@for` group renders its tab stop
  ([#2215](https://github.com/tutkli/forty-cdk/issues/2215)). With items in separate views and a
  preselected value off the first item, the first render threw `NG0950` and the group had no Tab
  stop; it now renders with the tab stop on the selected item, on the server too. A
  `[forToggleGroupItem]` without `[value]` fails in dev mode with `FORCDK-CORE-010` instead of at
  compile time.

### Performance

- **Table**, **Listbox**, **Select**, **Combobox**, **Tree** — selection membership is linear under
  the default comparator ([#2263](https://github.com/tutkli/forty-cdk/issues/2263)). Select-all,
  ranges and every option's `aria-selected` compared each value against the whole selection,
  quadratic in the list size; they now cost one pass over each.

- **Listbox**, **Select**, **Combobox**, **Tree** — scrolling a virtualized list no longer copies
  every position seen so far ([#2238](https://github.com/tutkli/forty-cdk/issues/2238)). Each change
  of the rendered window copied the accumulated position snapshot; it is now updated in place, so
  the cost scales with the window instead of `totalCount`.

- **Listbox**, **Select**, **Combobox**, **Time picker**, **Tree**, **Table**, **Menu** — moving the
  pointer over an item no longer runs change detection on every move
  ([#2264](https://github.com/tutkli/forty-cdk/issues/2264)).

## [0.33.0] - 2026-10-09

A release about primitives that broke a contract their siblings or their own README keep, mostly on
state written from outside and on keyboard and touch input. A table column resizer now takes Page Up
/ Page Down, Home / End and a `[disabled]` input, and an id salt containing whitespace throws in dev
mode. A navigation menu opened or closed through `[(value)]` arms and releases its dismiss layer, a
field keeps the consumer's own `aria-labelledby`, a file upload honours a disabled fieldset, a radio
group has a server-rendered tab stop and accepts `''` as a value, a date or time field keeps the
segments being edited, a carousel hides only the slides outside the viewport, nested date and time
field defaults merge their label records, the documented breakpoint augmentation compiles, the
scroll area's stylesheet ships in the server render with the CSP nonce, a free-dragged element keeps
its own transform, an avatar reports each load state once, and infinite scroll recovers after a slow
or failed load. `ForScrollAreaContext.registerViewport` no longer accepts `null`,
`ForFileUploadContext.disabled` is now `effectiveDisabled`, and `ForNavigationMenu.previousValue`
is read-only. Five changes arrive without binding
anything: pagination previous / next are no longer natively disabled at the bounds, so a `:disabled`
rule stops matching them; an inverted slider flips only the arrows on its visual axis; Tab out of a
popover or a non-modal date picker lands at the trigger's place and closes it with reason `'tab'`; a
swipeable toast and a draggable drawer surface carry an inline `touch-action`; and `[forFreeDrag]`
moves its element through the `translate` property instead of `transform`.

### Added

- **Table** — the column resizer takes the pane resizer's keymap and a `disabled` input
  ([#2149](https://github.com/tutkli/forty-cdk/issues/2149)). On a focused
  `[forTableColumnResizer]`, Page Up / Page Down shrink / grow the column by the new `[largeStep]`
  (default `100` pixels), and Home / End snap it to `[min]` / a finite `[max]` (End does nothing
  while `max` is unbounded), each press emitting one `resizeCommit`, as on `[forPaneResizer]`.
  `[disabled]` freezes one handle without removing it: it leaves the tab order and ignores keyboard,
  pointer drag and the `[autoFit]` double-click, reflects `aria-disabled="true"` and
  `data-disabled`, and still applies an imperative `fitToContent()`. `aria-valuenow` now reflects
  the width clamped to `[min]` / `[max]`, while `[(width)]` keeps whatever you bound. The table
  README's keyboard table lists the keys.

- **Shared** — an id salt containing whitespace throws `FORCDK-CORE-012` in dev mode
  ([#2150](https://github.com/tutkli/forty-cdk/issues/2150)). `aria-labelledby`, `aria-controls` and
  `aria-describedby` hold space-separated id lists, so a `provideForIdSalt('admin panel')` salt made
  every generated reference name two ids that do not exist. **Pass a salt without whitespace, such
  as `'admin-panel'`.**

### Changed

- **Scroll area**, **File upload** — two context members change shape
  ([#2148](https://github.com/tutkli/forty-cdk/issues/2148),
  [#2134](https://github.com/tutkli/forty-cdk/issues/2134)). `ForScrollAreaContext.registerViewport`
  no longer accepts `null`: a viewport leaving calls the new `unregisterViewport(el)`, which clears
  only the registration it owns, so a viewport swapped in before the old one's teardown is no longer
  erased and its thumb drag and track press keep working. `ForFileUploadContext.disabled` is now
  `effectiveDisabled`, the zone's own `disabled` OR'd with a surrounding disabled `[forFieldset]`.
  **Code that implements or reads either context through `FOR_SCROLL_AREA_CONTEXT` /
  `FOR_FILE_UPLOAD_CONTEXT` must follow the new members.**

- **Navigation menu** — `ForNavigationMenu.previousValue` is a read-only `Signal<string | null>`
  instead of a writable signal ([#2133](https://github.com/tutkli/forty-cdk/issues/2133)). The menu
  derives it from each `value` transition, so a `.set()` or `.update()` on it through a template
  reference or `viewChild` no longer compiles. **Drop the write and change `[(value)]` instead.**

- **Pagination** — previous / next reflect `aria-disabled` at the bounds instead of the native
  `disabled` attribute ([#2147](https://github.com/tutkli/forty-cdk/issues/2147)). At the first or
  last page, and while the root is disabled, `[forPaginationPrevious]` / `[forPaginationNext]` carry
  `aria-disabled="true"` and `data-disabled` and ignore activation but stay focusable, so pressing
  Next on the second-to-last page keeps focus on it instead of dropping it to `<body>`. A
  `:disabled` rule no longer matches them. **Style `[data-disabled]` instead, which page items
  reflect too.**

### Fixed

- **Navigation menu** — consumer value writes reach the dismiss layer
  ([#2133](https://github.com/tutkli/forty-cdk/issues/2133)). A panel opened through `[(value)]` now
  closes on an outside press and on Tab-out, and a panel closed through `[(value)]` releases its
  layer instead of keeping it on the dismissible stack, where it swallowed the Escape and outside
  press of a non-modal overlay beneath it. `previousValue` is `null` for an open that follows a
  close instead of reporting the panel open before it, so `data-motion` is absent when a panel opens
  from a closed menu. `previousValue` is now read-only, as the Changed entry above records.

- **Field**, **File upload** — the consumer's labelling wins, and a disabled fieldset reaches the
  upload zone ([#2134](https://github.com/tutkli/forty-cdk/issues/2134)). A static `aria-labelledby`
  or `aria-errormessage` on a control inside `[forField]` was removed on first wiring, leaving a
  control without `[forLabel]` unnamed, or replaced by the field's id. It now replaces the field's
  value and is restored verbatim on teardown. Inside a disabled `[forFieldset]`, `[forFileUpload]`
  accepted drops and opened the dialog; it now reflects `data-disabled`, ignores drops and disables
  its trigger and input.

- **Radio group** — server tab stop, non-button radios and the empty value
  ([#2135](https://github.com/tutkli/forty-cdk/issues/2135)). With nothing selected, the server
  render gave every radio `tabindex="-1"`, so the group was unreachable by Tab before hydration; the
  first enabled radio now carries `tabindex="0"` there. A `[forRadio]` on a host other than
  `<button>` gets Space / Enter selection synthesized and emits no `type` attribute. A radio whose
  `value` is `''` is a genuine selection, submitted to a native form as `name=`, distinct from the
  group's `null`. An unbound `[forRadio]` `value` now throws `FORCDK-CORE-010` in dev mode instead
  of failing to compile.

- **Date field**, **Time field** — editing keeps the entered parts, 12-hour entry waits for AM/PM,
  and stepping skips a DST gap ([#2136](https://github.com/tutkli/forty-cdk/issues/2136)). Editing
  one segment of a complete value clamped the intermediate value into `[minDate, maxDate]` /
  `[minTime, maxTime]` and rewrote the other segments, so typing month `01` over `2026-10-20` with
  `minDate` `2026-10-03` snapped back to `10` / `03`. The segments now keep what was entered while
  focus stays in the field and show the clamped value once it leaves. In 12-hour mode the value
  stays `null` until the AM/PM segment is filled. ArrowDown on the hour no longer gets stuck after a
  spring-forward DST gap with `NativeDateAdapter`: stepping skips the hour the day does not have.
  The range fields share the fix.

- **Date field**, **Time field** — nested defaults merge their per-part records
  ([#2150](https://github.com/tutkli/forty-cdk/issues/2150)). A nested `provideForDateFieldDefaults`
  / `provideForTimeFieldDefaults` (and their range variants) replaced `segmentLabels` and
  `placeholder` wholesale, so a feature scope overriding only `dayPeriod` dropped the labels the
  application root localized. Both records now merge entry by entry with the parent scope.

- **Carousel** — the in-view window follows the laid-out offset, and a removed slide no longer
  strands the index ([#2138](https://github.com/tutkli/forty-cdk/issues/2138)). With `slidesPerView`
  above 1 and `containScroll` or a `center` / `end` `align`, slides visible on screen got
  `aria-hidden="true"` and `inert` while off-screen ones stayed reachable; the visible set now
  follows `--for-carousel-offset`. An `activeIndex` past the registered slides, after slides are
  removed, left an empty viewport with previous and next both disabled; it now acts as the nearest
  valid slide, the next navigation writes that index back, and `--for-carousel-active-index`
  reflects the clamped index.

- **Slider** — `inverted` flips only the arrows on the visual axis
  ([#2145](https://github.com/tutkli/forty-cdk/issues/2145)). It used to swap every key, so on a
  horizontal inverted slider ArrowUp and Page Up decreased the value, against the APG and the
  README. Now ArrowLeft / ArrowRight flip when horizontal and ArrowUp / ArrowDown when vertical,
  while the off-axis arrows, Page Up / Page Down and Home / End keep their meaning: Page Up always
  increases the value.

- **Pane resizer**, **Meter** — valid ARIA and the HTML quality algorithm
  ([#2149](https://github.com/tutkli/forty-cdk/issues/2149)). `[forPaneResizer]` reflects
  `aria-valuenow` clamped to its range and an `aria-valuemax` no lower than `aria-valuemin`, so a
  value outside `[min, max]` or an inverted range no longer emits invalid ARIA; its README's Page Up
  / Page Down rows now state the shipped direction. `[forMeter]` normalizes `low`, `high` and
  `optimum` in the HTML `<meter>` order before resolving `data-quality`, so `[low]="60" [high]="40"`
  resolves to a single boundary at `60`.

- **Popover**, **Date picker** — Tab out of the portaled content lands at the trigger's place
  ([#2142](https://github.com/tutkli/forty-cdk/issues/2142)). Tab past the last control of a popover
  left the document for the browser chrome with the popover still open, and Shift+Tab before the
  first jumped to the page's last focusable. Tab now moves on to the element after the trigger and
  Shift+Tab lands on the trigger, closing the popover with the new `ForPopoverCloseReason` `'tab'`
  when `dismissible`, without returning focus. A non-modal date picker does the same; a modal one
  keeps focus trapped. **An exhaustive `switch` over `ForPopoverCloseReason` needs a `'tab'` case.**

- **Breakpoints** — the documented registry augmentation merges
  ([#2150](https://github.com/tutkli/forty-cdk/issues/2150)). The README and JSDoc augmented
  `'forty-cdk'`, which exports nothing, so the block declared an unrelated interface and
  `injectBreakpoints().up('desktop')` failed with TS2345. **Write the block as
  `declare module 'forty-cdk/breakpoints'`.**

- **Testing** — `withFlippableReducedMotion().set()` notifies only the listeners on the
  reduced-motion query ([#2150](https://github.com/tutkli/forty-cdk/issues/2150)). It called the
  listeners on every media query, flipping breakpoints in consumer specs.

- **Scroll area** — the native-scrollbar-hiding stylesheet ships in the server render and carries
  the CSP nonce ([#2148](https://github.com/tutkli/forty-cdk/issues/2148)). It was injected only on
  the client and without a nonce, so a server-rendered page showed native scrollbars until hydration
  and a nonce-based `style-src` policy blocked it outright. It now carries Angular's `CSP_NONCE`,
  set through the token or the `ngCspNonce` attribute. The README's gutter example keys off
  `data-orientation`; the `orientation` selector it showed before never matched.

- **Drag & drop** — `[forFreeDrag]`'s offset composes with the element's own transform
  ([#2152](https://github.com/tutkli/forty-cdk/issues/2152)). It wrote the offset to
  `style.transform`, so a dialog centred with `transform: translate(-50%, -50%)` jumped by half its
  size on the first drag, or on mount when the centring was inline. The offset now goes through the
  individual `translate` property. **Position the element with `transform` or layout properties, not
  an inline `translate` of your own, which the offset replaces.**

- **Avatar** — `(loadStatusChange)` emits each mount transition once
  ([#2153](https://github.com/tutkli/forty-cdk/issues/2153)). A network image used to report
  `loading, loading, loaded` and a cached one `loaded, loaded`.

- **Virtualization** — infinite scroll recovers after a slow or failed load
  ([#2154](https://github.com/tutkli/forty-cdk/issues/2154)). After a rejected `onLoadMore` promise,
  or a page appended before the promise settled, `injectInfiniteScroll` and `(endReached)` on
  `[forVirtualViewport]` never fired again until the loaded count changed. The detector now re-arms
  when the window scrolls out of the threshold and back in, and a page appended while the load is
  pending fires the next one as soon as it settles if the window is still near the end. A rejected
  promise clears `pending` without re-firing, so the user retries by scrolling back past the
  threshold.

- **Toast**, **Drawer** — swipe surfaces set their own `touch-action`
  ([#2271](https://github.com/tutkli/forty-cdk/issues/2271)). On touch the browser claimed a toast
  swipe as a page pan unless the consumer added a `touch-action` the README never asked for. While
  swipe is enabled, `[forToast]` now carries an inline `touch-action` that leaves the browser only
  the axis no direction uses: `pan-y` for `left` / `right`, `pan-x` for `up` / `down`, `none` when
  both are allowed. While the whole surface arms the drag (`handleOnly` off), `[forDrawer]` carries
  `pan-x` for a `top` / `bottom` drawer and `pan-y` for `left` / `right`. The inline value takes
  precedence over a stylesheet `touch-action` on the same host.

## [0.32.0] - 2026-10-06

A release about state a primitive reported but did not hold, across the overlay, picker, selection
and virtualized primitives. A listbox can now be driven from an external textbox to build a command
palette, and a drawer trigger opened without `[controls]` warns in dev mode. A read-only date picker
commits nothing and a range under selection keeps its committed value, a hover card stays open while
a control inside it holds focus and returns focus when it closes, a sub-trigger opens its submenu
instead of toggling it, a dismissed toast hands focus to its neighbour, select and time-picker
triggers open on Home / End, an inline completion reaches the combobox query, a cascade tree toggles
from the state it shows, and a virtualized table or list follows its dataset instead of its rendered
window. `[forVirtualReorder]` no longer accepts `animateReorder` or `liveSort`, and a stepper or
virtual viewport context provided by anything but the root fails in dev mode. Six changes arrive
without binding anything: select-all keeps the values it does not cover, a drawer with snap points
drags between them whatever `swipeToDismiss` and `dismissible` say and no longer throws on an
invalid snap config in production, a number input commits the value it displays, a masked OTP input
is a password field, `(rangeChange)` fires only on a committed range, and every listbox host carries
a generated `id`.

### Added

- **Listbox** — drive a listbox from an external textbox
  ([#2168](https://github.com/tutkli/forty-cdk/issues/2168)). `[forListboxController]="list"`
  (`ForListboxController`, exported as `forListboxController`, published from `forty-cdk/listbox`)
  on an input, with `#list="forListbox"` on the listbox, makes the input an APG editable combobox:
  `role="combobox"`, `aria-controls` pointing at the listbox host's `id` (a static `id` is adopted),
  `aria-expanded` while the listbox has options, `aria-activedescendant`, and default
  `aria-autocomplete="list"` / `autocomplete="off"`. DOM focus stays in the input: ArrowDown /
  ArrowUp move the active option across groups, skipping disabled options and wrapping per `loop`,
  Enter clicks the active option so its own `(click)` runs, and Home, End, Escape, printable keys
  and modified arrows stay with the input. The listbox gives up its tab stop, a press on an option
  keeps focus in the input, hover moves the active option, and `focus()` routes to the input. A
  second controller on one listbox warns with `FORCDK-CORE-005`. The listbox README's "Command
  palette" section has the recipe.

- **Drawer** — `[forDrawerTrigger]` warns in dev mode when it is open without `[controls]`
  ([#2127](https://github.com/tutkli/forty-cdk/issues/2127)), with `FORCDK-DRAWER-013`, once per
  opening, as `[forDialogTrigger]` already does with `FORCDK-DIALOG-002`: without the id the trigger
  omits `aria-controls`. **Set `[controls]` to the id on `[forDrawer]`.**

### Changed

- **Virtual reorder** — `[forVirtualReorder]` no longer re-exposes `animateReorder` or `liveSort`
  ([#2131](https://github.com/tutkli/forty-cdk/issues/2131)). Its rows are positioned out of flow
  and keep their nodes across a reorder, so `liveSort` had no sibling to part and a drop had no row
  to animate. **Binding either input on `[forVirtualReorder]` is now a template error: remove the
  binding.**

- **Drawer** — dragging is gated apart from dismissal
  ([#2127](https://github.com/tutkli/forty-cdk/issues/2127)). A drawer with `snapPoints` drags
  between them when `swipeToDismiss` or `dismissible` is `false`, stops at the lowest snap and
  reports `willClose: false` in `(swipeEnd)`. Before, `swipeToDismiss` set to `false` armed no drag
  at all, and `dismissible` set to `false` let `(swipeEnd)` report a close the drawer then dropped.
  A drawer without `snapPoints` and with `[dismissible]="false"` arms no drag. The snap-point and
  `closeThreshold` checks (`FORCDK-DRAWER-003`, `-004` and `-007` to `-010`) run only in dev mode,
  so in production a misordered or malformed config degrades instead of throwing from the pointer
  handler. The README's `ForDrawer` table drops the `animateEnter` / `animateLeave` rows, which were
  never inputs: put `animate.enter` / `animate.leave` on the host, or pass them to
  `ForDrawerManager.open()`.

- **Listbox**, **Select**, **Table**, **Tree** — select-all toggles only the values it covers
  ([#2137](https://github.com/tutkli/forty-cdk/issues/2137)). Ctrl/Cmd+A in a multiple listbox,
  select or tree, and `[forTableSelectAll]`, used to clear the whole bound value on the deselect
  half, dropping a selected disabled option or node, a value a filter hides, a collapsed tree node,
  or a table row outside `aggregateValues` (another page of a page-scoped `[selectableValues]`). The
  select half adds the enabled rendered values to the selection and the deselect half removes only
  those.

- **Stepper**, **Virtualization** — a `FOR_STEPPER_CONTEXT` or `FOR_VIRTUAL_VIEWPORT_CONTEXT`
  provider that is not the root fails in dev mode with `FORCDK-CORE-007`
  ([#2129](https://github.com/tutkli/forty-cdk/issues/2129),
  [#2188](https://github.com/tutkli/forty-cdk/issues/2188)). The pieces read each token at an
  internal type the public interface does not declare, so a value that merely satisfies
  `ForStepperContext` or `ForVirtualViewportContext` now throws from the first stepper piece or
  `*forVirtualFor` that reads it. **Alias the token to a subclass of the root:
  `{ provide: FOR_STEPPER_CONTEXT, useExisting: MyStepper }`, where `MyStepper` extends
  `ForStepper`, and the same with `ForVirtualViewport`.**

- **Listbox** — every `[forListbox]` host binds a generated `id`
  ([#2168](https://github.com/tutkli/forty-cdk/issues/2168)), so `[forListboxController]` has an id
  to point `aria-controls` at. The binding also replaces an `[id]` the consumer bound on the host.
  0.37.0 narrows it to a listbox a controller drives and keeps the consumer's id
  ([#2326](https://github.com/tutkli/forty-cdk/issues/2326)).

### Fixed

- **Table** — a virtualized grid tracks the dataset, not the rendered window
  ([#2115](https://github.com/tutkli/forty-cdk/issues/2115)). The documented raw anatomy
  (`rows()[vrow.index]`) no longer throws after a filter or a refetch shrinks the dataset under a
  retained focused or reordering row. `Ctrl+End`, `ArrowDown` and `PageDown` from a header cell
  reach the dataset's last row, row 0 and row `pageSize - 1`. Focusing a widget inside a cell, by
  click or otherwise, moves the roving tab stop to that cell. In `[forTableRowReorder]`, `Space` /
  `Enter` on a control inside the row and `Ctrl+Space` in an input stay that control's keys instead
  of lifting the row.

- **Date picker**, **Calendar** — read-only, range commit, trigger keys and bounds
  ([#2117](https://github.com/tutkli/forty-cdk/issues/2117)). A read-only or disabled
  `[forDatePicker]` / `[forDateRangePicker]` reaches its projected calendar, which commits nothing
  and paints no `aria-selected` cell, however the calendar's value is bound. Starting a new range no
  longer clears the committed one: it stays until the second click replaces it, Escape or an outside
  click after the anchor keeps it, and `(rangeChange)` fires only on a commit. The range picker
  reflects `data-readonly` and clamps both endpoints into `[minDate, maxDate]`, as the single picker
  does. `[forDatePickerTrigger]` opens on ArrowDown, Alt+ArrowDown and ArrowUp and moves focus to
  the active cell, as a click does. With no value and today outside `[min, max]`, the calendar opens
  on the nearest bound. A date picker over a day-only adapter no longer throws `FORCDK-CORE-003`
  from an effect on render; the code is still reported where a time is read.

- **Tooltip**, **Hover card** — scroll, press and focus handling
  ([#2120](https://github.com/tutkli/forty-cdk/issues/2120)). A scroll inside the overlay's own
  content, or of a container that does not hold its trigger, no longer dismisses it, and no scroll
  dismisses it while the trigger holds focus, so tabbing to an off-screen trigger keeps the overlay
  it opened. A press that never focuses the trigger (a button in macOS Safari or Firefox, a toolbar
  that prevents `mousedown`) no longer stops the next keyboard focus from opening it. A focused
  control inside a hover card keeps it open through a pointer leave or a scroll, and closing the
  card with focus inside returns focus to the trigger without reopening it. The tooltip README now
  lists `escapeKeyDown` and `openChange`, and the hover card's `escapeKeyDown` row is typed
  `OutputEmitterRef<VetoableNativeEvent<KeyboardEvent>>`.

- **Tooltip**, **Hover card** — content that unmounts under the pointer no longer keeps the next
  surface open ([#2174](https://github.com/tutkli/forty-cdk/issues/2174)). After Escape,
  `[(open)] = false`, `disabled` or `hide()` closed a surface the pointer was resting on, the next
  hover-opened surface ignored the pointer leaving and stayed open.

- **Menu**, **Menubar**, **Context menu** — submenu, menubar switching and context-menu focus
  ([#2125](https://github.com/tutkli/forty-cdk/issues/2125)). A click, Enter or Space on
  `[forMenuSubTrigger]` opens its submenu and moves focus into it instead of toggling it closed.
  Clicking the root trigger with a submenu open closes the chain once instead of closing and
  reopening it. A touch or pen tap on a sibling `[forMenubarTrigger]` switches menus through its
  click, and ArrowLeft / ArrowRight, Home / End and typeahead on the trigger row switch the open
  menu, so `aria-expanded` and Escape's return focus follow the focused trigger. A context menu
  opened with Shift+F10 or the ContextMenu key returns focus to the element that was focused inside
  the region, or to the region when a menu action removed it.

- **Toast** — variant flip, dismissal focus and swipe start
  ([#2126](https://github.com/tutkli/forty-cdk/issues/2126)). A toast updated into
  `variant: 'error'` after it mounts is announced assertively, with `role="alert"`, and a variant
  flip re-announces unchanged text. Dismissing the focused toast moves focus to the next toast, else
  the previous one, else the element focused before the viewport hotkey, else the viewport, instead
  of dropping it to `<body>`, on every close path that goes through the manager.
  `data-swipe="start"` now reaches the DOM and holds until the next move.

- **Select**, **Time picker** — closed-trigger Home / End, slot typeahead and paging
  ([#2128](https://github.com/tutkli/forty-cdk/issues/2128)). Home / End on a closed trigger open
  the list on the first / last enabled option. A time picker's slot list takes typeahead and PageUp
  / PageDown, and a Space typed mid-prefix extends the typeahead instead of selecting a slot.

- **Stepper**, **Tabs** — `aria-controls` parity and completed progress
  ([#2129](https://github.com/tutkli/forty-cdk/issues/2129)). A stepper trigger carries
  `aria-controls` whenever its panel is mounted, as a tab does, not only on the current step.
  `[forStepperProgress]` with `valueBy="completed"` counts every completed step, including the
  current one, one showing `error` and one with a custom `state`, so completing every step reports
  `100` from the last one. The Stepper and Tabs READMEs now state the arrow-key, Home / End,
  `data-disabled` and `data-state` contracts as they ship.

- **Combobox**, **Select** — inline completion, result count and open-time scroll
  ([#2146](https://github.com/tutkli/forty-cdk/issues/2146)). An inline autocomplete completion is
  accepted into `query()` on Tab, on Enter with no active option, on a caret move that keeps the
  completed text, on a click in the input and on blur, without reopening the listbox.
  `[forComboboxStatus]` and `[forComboboxEmpty]` count `totalCount` when it is set, so a virtualized
  combobox announces its full result count and no longer flashes the empty message before its window
  renders. The scroll that brings the active option into view, and a select's scroll to its value on
  open, no longer let a stationary cursor take the highlight in WebKit.

- **OTP input** — `mask` makes the input a password field
  ([#2143](https://github.com/tutkli/forty-cdk/issues/2143)). The injected input is
  `type="password"` while `mask` is on and returns to `type="text"` when it turns off, so a screen
  reader no longer reads a masked code digit by digit. **Keep `oneTimeCode` on**: password managers
  may offer to fill a password field, and several browsers ignore `autocomplete="off"` on one.

- **Tree** — a cascade toggle follows the derived state
  ([#2151](https://github.com/tutkli/forty-cdk/issues/2151)). Under `cascade`, a parent that reads
  `aria-checked="true"` because all its descendants are checked unchecks its subtree on one press,
  even when it is not in `[(value)]`, and every toggle adds or drops the mounted ancestors whose
  descendants are now all checked or no longer are, so a `mixed` parent never stays in the value.

- **Number input** — a commit rounds to the format's precision
  ([#2144](https://github.com/tutkli/forty-cdk/issues/2144)). Enter or blur rounds the typed value
  to the precision `formatOptions` displays before clamping, so `value()`, `aria-valuenow`, the
  hidden input and the displayed text agree: `1.239` in a USD field commits `1.24`, where it used to
  keep `1.239` behind `$1.24`. `min` / `max` win over the rounding, compact and scientific notation
  commit unrounded, and stepping does not round.

- **Virtual reorder**, **Drag & drop** — the drag placeholder stands in the lifted row's slot
  ([#2131](https://github.com/tutkli/forty-cdk/issues/2131)). A `[forDragPlaceholder]` under
  `[forVirtualReorder]` renders where the lifted row was instead of at the top of the sizer, and the
  reorder animation keeps a transform-positioned row's own `transform` instead of erasing it,
  `[forTableRowReorder]` over `[forTableVirtualized]` included. A coordinator of your own places the
  placeholder through the new optional `ForDropListCoordinator.layoutPlaceholder(nodes, lifted)`.

- **Virtualization** — keyed rows follow a same-length reorder
  ([#2188](https://github.com/tutkli/forty-cdk/issues/2188)). With `[getItemKey]`, `*forVirtualFor`
  recomputes every key when it receives a new array, so a sort that keeps the length moves each
  row's node and its measured size with its item instead of reusing the slot. **A headless
  `injectVirtualizer` with `getItemKey` passes the array signal as the new `dataVersion` option.**

## [0.31.0] - 2026-10-05

A release about where focus and keys land in the list, overlay and drag-and-drop primitives. A row
you render yourself in a grid table emits `(activate)` for both a click and `Enter`. Typeahead takes
a Space or an AltGr letter mid-word, a mouse press no longer moves focus onto a piece that must not
hold it, the modal focus trap wraps from any focused element and leaves a toast or a popover its own
Tab order, a write to a focused input or textarea reaches the field, a virtualized listbox or select
resumes from an option that scrolled away, a windowed reorder announces dataset positions, focus
follows an item after a keyboard drop and survives the departure of the active roving item, an
Escape that cancels an IME composition closes nothing, and a backdrop press closes only the topmost
layer. Four changes arrive without binding anything: a portaled overlay carries the `dir` of the
place it is declared, a mouse press never focuses a disabled option, a disabled tree node or a popup
surface, a list composed by `[forVirtualReorder]` or `[forTableRowReorder]` joins no other list, and
a drop that resolves no slot emits `dragEnd` with `dropped: false`.

### Added

- **Table** — one activation channel for a row you render yourself
  ([#2112](https://github.com/tutkli/forty-cdk/issues/2112)). `[forTableRow]` emits `(activate)` in
  `grid` / `treegrid` mode for a click anywhere on the row except an interactive descendant, and for
  the `Enter` the root emits as `cellActivate`, carrying the row's `[value]` and the event as a
  `TableRawRowActivateEvent`, published from `forty-cdk/table`. The row binds no `(click)`, so it
  passes `@angular-eslint/template/click-events-have-key-events`, and `Enter` that enters a widget,
  an `Enter` or a click from an inner control, and `mode="table"` never emit. **A hand-rendered row
  that paired a guarded `(click)` with the root's `(cellActivate)` can bind `(activate)` alone.**
  The table README's "Activating a cell" section has the recipe.

### Changed

- **Combobox** — `ForComboboxDefaults.align` is a plain `FloatingAlign` with the fallback `'start'`
  ([#2141](https://github.com/tutkli/forty-cdk/issues/2141)). It used to accept `null`, its
  fallback, which picked `'end'` under RTL to make up for a listbox laid out left to right. The
  portaled content now carries `dir="rtl"` itself, so `'start'` resolves to the input's leading edge
  in both directions, and an RTL combobox with no `[align]` reflects `data-align="start"` instead of
  `"end"`. Under a `dir="rtl"` subtree or root the listbox keeps its rendered position. Under
  `<html dir="rtl">` the portaled content already inherited RTL, so the old `'end'` anchored it to
  the input's left (trailing) edge: a listbox wider or narrower than the input now aligns to the
  right (leading) edge instead. **A scope that set `align: null` drops the key, and one that needs
  the old whole-document RTL position sets `align: 'end'`.**

- **Drag & drop**, **Virtual reorder**, **Table** — a list composed by a coordinator is closed
  ([#2124](https://github.com/tutkli/forty-cdk/issues/2124)). The `[forDropList]` that
  `[forVirtualReorder]` or `[forTableRowReorder]` composes connects to no other list, and no other
  list connects to it, through a `[forDropListGroup]` or `[connectedTo]`: `itemReorder` and
  `rowReorder` report a move within one dataset, so a transfer could never be reported truthfully. A
  coordinator of your own provides the new `FOR_DROP_LIST_COORDINATOR` (`ForDropListCoordinator`,
  with `count()` and `resolveReorder(previousIndex, currentIndex)`) from `forty-cdk/drag-drop`, and
  `ForDraggableHandle` gains `emitDragStart` / `emitDragEnd`. **A coordinator that called
  `ForDropList.setCoordinatorLift(el | null)` calls `beginCoordinatorLift(el, index)` and
  `endCoordinatorLift(dropped)` instead.**

- **Drag & drop** — a drop that resolves no slot emits `dragEnd` with `dropped: false`
  ([#2124](https://github.com/tutkli/forty-cdk/issues/2124)). It emitted `dropped: true`, so a
  `(dragEnd)` handler that committed on `dropped` committed a drop that moved nothing.

### Fixed

- **Listbox**, **Select**, **Tree**, **Menu**, **Menubar** — typeahead takes every key it should
  ([#2119](https://github.com/tutkli/forty-cdk/issues/2119)). A Space typed mid-typeahead extends
  the buffer instead of activating, so a native `<button>` option or trigger no longer clicks on
  `keyup` and commits a half-typed match. Letters composed with AltGr or Option (`ł` on a Polish
  layout, `ø` on macOS) reach their options, while Windows `Alt+letter` accelerators and `accesskey`
  still do not. A closed select's typeahead skips disabled options, like the open listbox and a
  native `<select>`. `selectionFollowsFocus` follows every keyboard focus move, including ArrowRight
  into a child, ArrowLeft to the parent and a typeahead match, not only arrow navigation.

- **Tree**, **Combobox**, **Listbox**, **Select**, **Time picker** — a mouse press no longer moves
  focus onto a piece that must not hold it
  ([#2116](https://github.com/tutkli/forty-cdk/issues/2116),
  [#2159](https://github.com/tutkli/forty-cdk/issues/2159)). `[forTreeItemToggle]` never takes
  focus, which left it on an `aria-hidden` element; its click moves roving focus to its `treeitem`,
  so the keyboard keeps working after a mouse expand. A press on a combobox option keeps focus on
  the input, or on the picker's search input, in single and multi mode. A press on a disabled
  listbox, select or time picker option or a disabled tree node leaves focus where it was. A press
  on a popup surface's padding, a group label or an empty or status row no longer focuses the
  combobox, select or time picker content, which in a non-virtualized select and in the time picker
  left focus where no handler reads the arrow keys; a press on an option, a `[forComboboxAction]` or
  a `<button>` of your own still focuses it. Mouse text selection inside the combobox popup is gone
  as a result.

- **Dialog**, **Drawer** — the modal focus trap handles two Tab edge cases
  ([#2121](https://github.com/tutkli/forty-cdk/issues/2121)). Inside a surface marked
  `data-for-modal-exempt` or `data-for-modal-peer` (the toast viewport, a popover opened from the
  modal), Tab moves between that surface's own tabbables and returns to the modal only past its
  ends. Shift+Tab from the focused container (`initialFocus="container"`), a `tabindex="-1"` heading
  or any element before the first tabbable wraps to the last one instead of leaving the modal, and
  Tab after the last wraps to the first, ordered across open shadow roots. The modal select, date
  picker and time picker share the same trap.

- **Input**, **Textarea** — a value written while the control is focused reaches the field;
  **Number input**, **OTP input**, **Combobox** — the focus check resolves through open shadow roots
  ([#2122](https://github.com/tutkli/forty-cdk/issues/2122)).
  `[forInput]` and `[forTextarea]` mirrored the model only while unfocused, so a submit-and-clear
  `draft.set('')`, a `[formField]` reset or a reformat was dropped and the next keystroke put the
  old text back; the write now lands at once, except during an IME composition. The focus check of
  the number and OTP inputs and of the combobox query resolves through open shadow roots, so a
  formatted number input inside a `ViewEncapsulation.ShadowDom` component can be typed into again.

- **Listbox**, **Select** — virtualized keys resume from an option that scrolled out of the window
  ([#2123](https://github.com/tutkli/forty-cdk/issues/2123)). ArrowUp / ArrowDown continue from it
  instead of restarting at the edge, Enter / Space activate it and scroll it back, and a select's
  Tab commits it before closing, as the tree already did.

- **Virtual reorder**, **Table**, **Drag & drop** — a windowed reorder announces and drops where the
  item lands ([#2124](https://github.com/tutkli/forty-cdk/issues/2124)). Pointer lifts, moves and
  drops announce dataset positions ("8 of 22" counted the rendered rows), and a Shift-scrub drop
  announces its landing position. A drop after auto-scroll lands on the row under the pointer, where
  a recycled window of the same size could shift it by one. `dragStart` / `dragEnd` fire for
  keyboard and coordinated lifts, including the non-virtualized grid-mode lift of
  `[forTableRowReorder]`, which emitted neither. No drag announcement reads an `aria-hidden` handle
  glyph any more.

- **Drag & drop**, **Virtual reorder**, **Table**, **Tree**, **Listbox** — focus follows the item
  after a keyboard drop ([#2118](https://github.com/tutkli/forty-cdk/issues/2118)). It used to stay
  on a displaced neighbour or fall to `<body>`, including when a grid row moved up under
  `[forTableRowReorder]` and when an option moved up under `[forListboxReorder]`. A virtualized
  table keeps focus on the same column cell, and a tree node dropped into a collapsed parent focuses
  that parent. Idle `Home` / `End` in `[forVirtualReorder]` reach the dataset ends, skipping a
  `dragDisabled` edge row.

- **Overlays**, **Table**, **Toast** — an Escape that cancels an IME composition closes nothing, and
  a backdrop press closes only the topmost layer
  ([#2132](https://github.com/tutkli/forty-cdk/issues/2132)). Escape during a composition no longer
  dismisses the topmost overlay, a toast or a table's entered cell. A press on the backdrop of a
  dialog or drawer with another layer stacked above it, such as a popover opened inside it, closes
  only that layer.

- **Tree**, **Toolbar**, **Toggle**, **Carousel**, **Listbox**, **Radio group**, **Menubar**, **Drag
  & drop** — roving focus survives the active item leaving
  ([#2140](https://github.com/tutkli/forty-cdk/issues/2140)). An item disabled while it holds focus
  keeps Arrow / Home / End; only a disabled group leaves them unconsumed. When a tree removes or
  collapses the focused node, through the toggle, the keyboard, an `[(expanded)]` write or a data
  change, the tab stop and DOM focus move to the nearest node before it (the collapsed ancestor, the
  previous node, the parent of a first child) instead of falling to `<body>`, and a node disabled in
  place hands the tab stop to the node before it instead of the first root.

- **Overlays** — a surface portaled out of a `dir="rtl"` subtree stays RTL
  ([#2141](https://github.com/tutkli/forty-cdk/issues/2141)). Every portaled host receives the `dir`
  resolved where it was declared, and follows a runtime change there; a host with its own `dir`
  attribute is left alone. Its text reads in the right base direction, and `align="start"` / `"end"`
  resolve against the trigger's inline-start edge instead of `<body>`'s.

## [0.30.0] - 2026-10-02

A release about what an application loads at startup and the hooks a consumer grid or tree used to
subclass for. Three new entry points: `forty-cdk/defaults` holds every defaults pair and
`forty-cdk/date-adapter` the date adapter contract, so configuring the library at the application
root no longer pulls primitives into `main`, and `forty-cdk/testing` publishes the spec helpers the
library drives its own primitives with. A grid table emits `cellActivate` when `Enter` lands on a
cell with no widget, `[forTableSelectAll]` takes a selection the table cannot enumerate, and a
control you add to a cell gets its `tabindex` from `injectTableCellTabIndex()`. A tree reports every
press on a node through a vetoable `(itemActivate)`, and its checkbox reflects `data-disabled`. A
file upload zone rejects files larger than `maxSize`. Four changes arrive without binding anything:
`Enter` on a widget-free grid cell is claimed, a provider of `FOR_TREE_CONTEXT` that is not the root
throws in dev mode, the time and date-time pickers format the hour with two digits and honour the
hour cycle over your own `formatOptions`, and a windowed grid with no known total reports
`aria-rowcount="-1"`.

### Added

- **Defaults** — every defaults pair from one entry point that loads no primitive
  ([#2037](https://github.com/tutkli/forty-cdk/issues/2037)). Each `provideFor<Primitive>Defaults`,
  its `FOR_<PRIMITIVE>_DEFAULTS` token and its `For<Primitive>Defaults` interface are now published
  from `forty-cdk/defaults`, which imports nothing but `@angular/core`. A provider imported from a
  primitive's own entry point put that primitive's directives in `main`, because a root `providers`
  array is in the startup graph and a published entry point is one module; imported from
  `forty-cdk/defaults`, the directives stay in the lazy chunks of the routes that render them. On an
  app with four lazy routes and the tooltip, calendar, combobox and menu pairs at the root, `main`
  went from 281,035 B to 209,552 B raw. Each primitive still re-exports its own pair, and both paths
  name the same token. **Import root providers from `forty-cdk/defaults`** to get the saving. The
  defaults README lists every pair.

- **Date adapter** — the adapter contract from an entry point that loads no date primitive
  ([#2109](https://github.com/tutkli/forty-cdk/issues/2109)). `DateAdapter`,
  `TimeCapableDateAdapter`, `FOR_DATE_ADAPTER`, `createFormatterCache`, `NativeDateAdapter` and
  `provideNativeDateAdapter` are published from `forty-cdk/date-adapter`, which imports nothing but
  `@angular/core`. A root date adapter imported from `forty-cdk/shared` or `forty-cdk/calendar`
  moved the code the date and time primitives share into `main`; on the same probe app a
  `NativeDateAdapter` subclass costs 246,013 B of `main` from `forty-cdk/shared` and 212,012 B from
  `forty-cdk/date-adapter`. `forty-cdk/shared` and `forty-cdk/calendar` keep re-exporting the same
  objects. **Import your adapter, or the token a hand-written one provides, from
  `forty-cdk/date-adapter`.** The `provideInternationalizedDate*Adapter()` pair already reads from
  it.

- **Testing** — the spec helpers as `forty-cdk/testing`
  ([#2042](https://github.com/tutkli/forty-cdk/issues/2042)). `pressKey` dispatches a cancelable
  `keydown`, so `defaultPrevented` tells whether a primitive claimed the key; `pressWithMouse` sends
  the `pointerdown` … `click` sequence and the focus move a dismissible overlay reacts to;
  `pointerEvent` builds a real `PointerEvent`. `installObserverPolyfills`, `withReducedMotion` and
  `withFlippableReducedMotion` stub the browser APIs jsdom lacks, and `createForDialogRef` /
  `provideForDialogTesting` and `createForDrawerRef` / `provideForDrawerTesting` give a component
  mounted outside its manager a working ref and context. The entry point imports no test runner, and
  the library's own suite uses the same helpers. The testing README has a recipe for each.

- **Table** — `cellActivate` and hooks for controls inside a cell
  ([#2070](https://github.com/tutkli/forty-cdk/issues/2070),
  [#2071](https://github.com/tutkli/forty-cdk/issues/2071),
  [#2072](https://github.com/tutkli/forty-cdk/issues/2072)). In `grid` / `treegrid`, `Enter` on a
  focused data cell that holds no widget emits the root's `(cellActivate)` with a
  `TableCellActivateEvent` carrying the row's `[value]`, the column `name` and the event, so a grid
  opens its record from the keyboard without a column of links; a `<for-table-body>` with
  `interactiveRows` forwards it as `rowActivate`. `[forTableSelectAll]` gains a controlled mode for
  a selection only its owner can count, such as "every row matching the filter": bind `[state]` and
  handle `(toggleAll)`, and the table's `[(value)]` is left alone. `injectTableCellTabIndex()`
  returns the `tabindex` a control you add to a cell carries (`0` in `mode="table"` or outside a
  table, `-1` in a grid), and `eventFromInteractiveDescendant(event)` tells a row listener of your
  own whether the event came from an inner control. All four are published from `forty-cdk/table`;
  the README's _Activating a cell_, _Controls inside a cell_ and _Selection the table cannot
  enumerate_ sections have the recipes.

- **Tree** — a vetoable `(itemActivate)` and `data-disabled` on the checkbox
  ([#2074](https://github.com/tutkli/forty-cdk/issues/2074),
  [#2077](https://github.com/tutkli/forty-cdk/issues/2077)). `[forTree]` emits `(itemActivate)` once
  per press on a node, a click on its label or checkbox or `Enter` / `Space`, on the roving and the
  virtualized paths alike, before the selection is applied. The `ForTreeItemActivateEvent` carries
  the node's `value` and the originating `click` / `keydown`, so modifier keys are readable, and
  `preventDefault()` skips the selection while focus still moves. `[forTreeItemCheckbox]` reflects
  `data-disabled` while its node is disabled by its own `[disabled]` or the root's, and
  `ForTreeItemContext` gains `effectiveDisabled`.

- **File upload** — `maxSize` rejects oversized files
  ([#2054](https://github.com/tutkli/forty-cdk/issues/2054)). `[forFileUpload]` takes a `maxSize` in
  bytes (default `null`, no limit); a larger file is emitted on `filesRejected` with the new reason
  `'size'` and never reaches `filesChange` or the native input's `files`, on the dialog and the drop
  path alike. A file of exactly `maxSize` bytes is accepted. **A `switch` over
  `ForFileUploadRejectionReason` that checks for exhaustiveness needs a `'size'` case.**

### Changed

- **Table** — `Enter` on a widget-free grid data cell is claimed
  ([#2070](https://github.com/tutkli/forty-cdk/issues/2070)). It used to do nothing and stay
  un-`preventDefault`ed. It now emits `cellActivate`, is `preventDefault`ed, and on a
  `<for-table-body>` with `interactiveRows` emits `rowActivate`, which before fired only for a
  pointer click in grid mode. **A row listener that opened the record by reading `defaultPrevented`
  on `Enter` now sees `true`**: move it to `(cellActivate)`, to `[forTableRow]`'s `(activate)` on a
  row you render yourself (0.31.0), or drop it when `rowActivate` already opens the record.

- **Tree** — a `FOR_TREE_CONTEXT` provider that is not the root throws in dev mode
  ([#2074](https://github.com/tutkli/forty-cdk/issues/2074)). `[forTreeItemLabel]` and
  `[forTreeItemCheckbox]` report presses to the root through that token, so a value that only
  satisfies `ForTreeContext` now throws `FORCDK-CORE-007` from the first of them to render. **A
  wrapper aliases both tokens to its `ForTree` subclass**:
  `{ provide: FOR_TREE_CONTEXT, useExisting: MyTree }` and
  `{ provide: FOR_TREE_CONTAINER_CONTEXT, useExisting: MyTree }`. The tree README's _Wrapping in a
  design system_ section and the 0.22.0 migration note now name both tokens and the
  `inject<ForTreeContext<string>>(FOR_TREE_CONTEXT)` form that compiles
  ([#2075](https://github.com/tutkli/forty-cdk/issues/2075)).

### Fixed

- **Time picker**, **Date picker** — the hour reads the same in the field and the panel
  ([#2103](https://github.com/tutkli/forty-cdk/issues/2103)). With no time unit in `formatOptions`,
  the time picker's slots and `[forTimePickerValue]`, and a date-time picker's
  `[forDatePickerValue]`, formatted the hour as `'numeric'` while `[forTimeField]` pads it, so one
  value read `1:30` beside `01 30`. They now fill in a two-digit hour. A `formatOptions` naming
  `hour`, `minute` or `second` also gets the resolved `hourCycle` now, unless it sets `hour12` or
  `hourCycle` itself; before, the input and the scope default were ignored as soon as you passed
  your own options.

- **Date picker** — a projected time field follows the scope's hour cycle
  ([#2092](https://github.com/tutkli/forty-cdk/issues/2092)). The documented composition bound
  `[hourCycle]="picker.hourCycle()"`, the raw input, which is `null` under
  `provideForDatePickerDefaults({ hourCycle: 24 })`, so a 12-hour browser showed `14:30` on the
  trigger and `2:30 PM` in the panel. The README and the JSDoc example now bind
  `picker.resolvedHourCycle()`. **Change `picker.hourCycle()` to `picker.resolvedHourCycle()`** on a
  projected `[forTimeField]` or `[forTimePicker]`.

- **Table**, **Table virtualization** — a windowed grid reports an unknown total and raw rows can be
  measured ([#2068](https://github.com/tutkli/forty-cdk/issues/2068),
  [#2069](https://github.com/tutkli/forty-cdk/issues/2069)). A windowed grid with no `[rowCount]`
  reported the number of mounted rows as `aria-rowcount` while each row's `aria-rowindex` was
  absolute; it now reports `-1` while rows are mounted, and cross-window navigation is bounded by
  the count the virtualizer can place. `[forTableRow]` now reflects its `[virtualIndex]` as
  `data-index`, which `measureRow` needs to know which row it measures, so the raw-row snippet in
  the table-virtualization README's _Measured row heights_ section replaces the estimate instead of
  logging a missing-attribute warning.

## [0.29.0] - 2026-10-01

A release about form fields that hold an overlay control and date and time fields that follow the
app's language. A design-system field can mark the box its panel aligns to with `[forFieldAnchor]`,
and the date and time pickers gain a field anatomy where a typed `[forDateField]` / `[forTimeField]`
is the control and the trigger only opens the panel. A `DateAdapter` can now report its locale,
which sets the segment order, separators, hour cycle and AM/PM names of every field with no
`[locale]` of its own, and the six date and time defaults take an `hourCycle` key. The editable
combobox gains a toggle button, a selected-option highlight on open and a query restore on close,
`ForToggleGroup` can keep its pressed item pressed, `ForTextarea` reports when its content
overflows, and `ForOtpInput` gets a class hook for the input it injects. Three changes arrive
without binding anything: the OTP slots leave the accessibility tree, a second positioning anchor on
a select, combobox, date picker or time picker warns instead of throwing, and a textarea without
`autosize` keeps the inline height you or its resize handle set.

### Added

- **Field**, **Select**, **Combobox**, **Date picker**, **Time picker** — `[forFieldAnchor]`
  positions an overlay control against the field box
  ([#2045](https://github.com/tutkli/forty-cdk/issues/2045)). A form field that renders a decorated
  box around a projected control marks that box with `[forFieldAnchor]`, and a `[forSelect]`,
  `[forCombobox]`, `[forDatePicker]` or `[forTimePicker]` inside the field positions its panel
  against it, without a subclass per root. A control's own anchor still wins, then the field anchor,
  then the trigger or input. The seven overlay surfaces that are field boundaries also hide the
  anchor from what they contain, so a time picker inside a date picker's panel does not align to the
  field box outside it. `FOR_FIELD_ANCHOR_CONTEXT` and `ForFieldAnchorContext` are published from
  `forty-cdk/field`, and an anchor outside a `[forField]` throws `FORCDK-FIELD-003`. The field
  README's _Positioning anchor_ section has the recipe.

- **Date picker**, **Time picker** — a field anatomy
  ([#2041](https://github.com/tutkli/forty-cdk/issues/2041)). `anatomy="field"` on `[forDatePicker]`
  or `[forTimePicker]` makes a projected `[forDateField]` / `[forTimeField]` the control. The picker
  stays the one `FormValueControl`, so `[formField]` binds once, and the adopted field takes the
  picker's value, bounds, `granularity`, `hourCycle`, `locale` and its disabled, read-only, required
  and invalid states, so `aria-invalid` and `aria-errormessage` land on the field's group. The
  `[forField]` around it registers the field's group as its only control. In this anatomy the
  trigger is a plain button that opens the panel: it drops `role="combobox"` and the form-control
  `aria-*` state, keeps `aria-haspopup`, `aria-expanded` and `aria-controls`, and needs an
  accessible name of its own. A day pick keeps the field's time and closes the calendar at any
  granularity. With no projected field, `focus()` and opening the panel throw
  `FORCDK-DATE-PICKER-007` / `FORCDK-TIME-PICKER-004` in dev mode. The default `'trigger'` anatomy
  renders the same attributes as before.

- **Date field**, **Time field**, **Date picker**, **Time picker** — the adapter's locale lays out
  every field ([#2039](https://github.com/tutkli/forty-cdk/issues/2039)). `DateAdapter` gains an
  optional `locale(): string | null`. A segmented field with no `[locale]` of its own takes its
  segment order, separators, hour cycle, AM/PM names and month `aria-valuetext` from it before
  falling back to the runtime locale, so they match what the adapter's `format` produces. An adapter
  that reads a signal in `locale()` re-renders mounted fields and formatted values on a language
  switch. `NativeDateAdapter` and the two `forty-cdk/internationalized-date` adapters return `null`
  and fall back to it in `format`, so a subclass that overrides only `locale()` gets consistent
  names and layout. [docs/date-adapters.md](docs/date-adapters.md) has the signal-backed example.

- **Date field**, **Time field**, **Date picker**, **Time picker** — an `hourCycle` defaults key
  ([#2038](https://github.com/tutkli/forty-cdk/issues/2038)). `ForDateFieldDefaults`,
  `ForDateRangeFieldDefaults`, `ForTimeFieldDefaults`, `ForTimeRangeFieldDefaults`,
  `ForDatePickerDefaults` and `ForTimePickerDefaults` take `hourCycle: 12 | 24 | null`, with a
  `null` fallback, so a 24-hour app sets it once per scope instead of binding `[hourCycle]` on every
  field and picker. A per-instance `[hourCycle]` still wins, and the locale decides when both are
  `null`.

- **Combobox** — a toggle button for the editable anatomy
  ([#2048](https://github.com/tutkli/forty-cdk/issues/2048)). `[forComboboxToggle]`
  (`ForComboboxToggle`) is a chevron beside the input: `tabindex="-1"`, `aria-expanded`,
  `aria-controls` while open, native `disabled`, `data-state` / `data-disabled`, and an `aria-label`
  from the new `toggleAriaLabel` defaults key, `'Show options'` by default. A press keeps focus in
  the input, closes an open listbox, or opens a closed one on the committed selection. It does not
  count as an outside press, and leaving the input for it does not mark the control touched.

- **Combobox** — `openHighlight` chooses the option highlighted on open
  ([#2047](https://github.com/tutkli/forty-cdk/issues/2047)). With `openHighlight="selected"` (type
  `ForComboboxOpenHighlight`, defaults key `openHighlight`), opening the editable anatomy by focus,
  click, `ArrowDown` / `ArrowUp` or `openOverlay()` highlights the committed selection. With nothing
  selected, `ArrowDown` still lands on the first option and `ArrowUp` on the last. Opening from a
  typed query always highlights the first match, and the default `'first'` keeps the old behaviour.

- **Combobox** — `restoreQueryOnClose` puts the selected label back
  ([#2049](https://github.com/tutkli/forty-cdk/issues/2049)). With `restoreQueryOnClose` (also a
  defaults key, `false` by default) on a single-select editable combobox, every close other than a
  pick sets `query` to the selected option's label, or `''` with nothing selected, and syncs the
  input, including while it has focus. Multiple mode and the picker anatomy ignore it.

- **Toggle** — `deselectable` keeps a single-mode group's item pressed
  ([#2050](https://github.com/tutkli/forty-cdk/issues/2050)). With `deselectable="false"` on a
  single-mode `[forToggleGroup]`, pressing the pressed item again does nothing: `value` and
  `aria-pressed` stay, and no `valueChange` is emitted. Pressing another item still replaces the
  selection, and multiple mode ignores the input. This is the segmented-button case, where
  `[forRadioGroup]` does not fit because its arrows move the selection. The default `true` keeps the
  old behaviour, and `provideForToggleDefaults` takes the key.

- **Input** — `ForTextarea` reports whether its content overflows
  ([#2051](https://github.com/tutkli/forty-cdk/issues/2051)). `overflowing: Signal<boolean>`,
  reflected as `data-overflowing`, is `true` while the content is taller than the visible box by
  more than 1px, with or without `autosize`, and follows every value change and resize, so a
  `max-height`-capped textarea can offer a "Read more" toggle without its own `ResizeObserver`. It
  is always `false` under SSR.

- **OTP input** — `inputClass` styles the injected input
  ([#2053](https://github.com/tutkli/forty-cdk/issues/2053)). The string is reflected as the `class`
  of the `<input>` that `[forOtpInput]` creates, and `null` or `''` renders none. The input is
  created at runtime and never carries the component's encapsulation attribute, so the class is for
  global or utility styles.

### Changed

- **Select**, **Combobox**, **Date picker**, **Time picker** — a second positioning anchor warns
  instead of throwing ([#2045](https://github.com/tutkli/forty-cdk/issues/2045)). A structural swap,
  such as two sibling `@if` blocks, creates the incoming `[forSelectAnchor]`, `[forComboboxAnchor]`,
  `[forDatePickerAnchor]` or `[forTimePickerAnchor]` before it destroys the outgoing one, and the
  root threw for a layout that was valid once the swap settled. A second anchor now uses the newest
  one and warns once in dev mode with `FORCDK-CORE-005`, read from the settled count.
  `FORCDK-SELECT-005`, `FORCDK-COMBOBOX-007`, `FORCDK-DATE-PICKER-002` and `FORCDK-TIME-PICKER-003`
  are retired.

### Fixed

- **OTP input** — the slots leave the accessibility tree
  ([#2052](https://github.com/tutkli/forty-cdk/issues/2052)). Each `[forOtpInputSlot]` exposed its
  character, or a row of `•` under `mask`, so browse mode read the code once per slot and again from
  the input. The slots now carry `aria-hidden="true"`, and the injected input is the only element
  that exposes the code. **A slot you render without the directive needs `aria-hidden="true"` too.**

- **Input** — a textarea without `autosize` keeps its inline height
  ([#2051](https://github.com/tutkli/forty-cdk/issues/2051)). `[forTextarea]` cleared `style.height`
  on every value change while `autosize` was off, so a height you set inline, or the one a native
  resize handle writes, was wiped as soon as the user typed. It now removes only a height it wrote
  itself, when `autosize` turns off.

- **Date picker** — a subclassed calendar is found
  ([#2040](https://github.com/tutkli/forty-cdk/issues/2040)). `[forDatePicker]` and
  `[forDateRangePicker]` queried their calendar by the `ForCalendar` class, so a `ForCalendar`
  subclass that re-provides `FOR_CALENDAR_CONTEXT`, the wrapping guide's default pattern, and a
  `hostDirectives` wrapper were not found and their selections were ignored. Both pickers now query
  the token.

### Performance

- **Breakpoints**, **Tooltip**, **Popover**, **Hover card** — one `MediaQueryList` per query for the
  whole application ([#2043](https://github.com/tutkli/forty-cdk/issues/2043)). Every
  `[forTooltip]`, `[forPopover]` and `[forHoverCard]` opened its own
  `(prefers-reduced-motion: reduce)` query, and every `injectBreakpoints()` call opened one per
  breakpoint before any read. Each distinct query is now opened once, with one `change` listener
  shared by every caller for the lifetime of the application, so N instances cost one listener
  instead of N.

## [0.28.0] - 2026-09-30

A release about overlays that stack and default text that follows the language. Content opened
through `ForDialogManager` / `ForDrawerManager` is in the document from its first render, both
managers gain `closeAll()`, and the modal surfaces publish a stacking depth, take an initial-focus
marker and warn in dev mode when they have no accessible name. A popover can opt into closing
together with the menu stacked above it, and a context menu with nothing to show closes instead of
staying open. Every text key of a `provideFor<X>Defaults` accepts a function, and every provider
accepts a factory that can `inject()`, so the library's default labels can follow a runtime language
change. Three changes arrive without binding anything: `<for-toast-viewport>` moves itself to
`document.body`, a control inside an open overlay panel or a modal surface no longer registers with
the `[forField]` around it, and a scoped tooltip or hover-card defaults call that sets no delay now
shares its parent's skip-delay window.

### Added

- **Dialog**, **Drawer** — `closeAll()` closes every managed overlay
  ([#2062](https://github.com/tutkli/forty-cdk/issues/2062)). `ForDialogManager` and
  `ForDrawerManager` gain `closeAll(result?)`, which closes every open entry topmost first with
  reason `'programmatic'`. Unlike the sweep that runs when the manager is destroyed, it plays each
  exit animation, and focus ends on the origin of the bottom entry.

- **Dialog**, **Drawer**, **Popover** — an initial-focus marker
  ([#2056](https://github.com/tutkli/forty-cdk/issues/2056)). `[forDialogInitialFocus]`,
  `[forDrawerInitialFocus]` and `[forPopoverInitialFocus]` name the element the surface focuses on
  mount, which `initialFocus` could not target. The surface falls back to `initialFocus` when the
  marked element is missing, disabled or hidden, a vetoed `(autoFocusOnOpen)` still skips the move,
  and a second marker in one surface warns with `FORCDK-CORE-005`.

- **Dialog**, **Drawer** — a stacking depth for the surface and its backdrop
  ([#2063](https://github.com/tutkli/forty-cdk/issues/2063)). `[forDialog]` and
  `[forDialogBackdrop]` reflect `data-depth` and `--for-dialog-depth`: `0` for the first dialog
  mounted, one above the deepest dialog still mounted otherwise, fixed for the dialog's lifetime and
  shared by declarative and managed dialogs. `ForDialogContext` publishes it as `depth`.
  `[forDrawerBackdrop]` now mirrors its drawer's `data-depth`, both drawer pieces publish
  `--for-drawer-depth`, and `ForDrawerContext` gains `depth`. The dialog README's Styling section
  carries the `z-index` recipe.

- **Dialog**, **Drawer**, **Popover** — `FORCDK-CORE-011` flags a surface with no accessible name
  ([#2061](https://github.com/tutkli/forty-cdk/issues/2061)). After its first render, a
  `[forDialog]`, `[forDrawer]` or `[forPopoverContent]` that resolved neither `aria-labelledby` nor
  a non-empty `aria-label` warns once per instance in dev mode, under the primitive's own prefix. A
  production build registers no hook.

- **Field** — `[forFieldBoundary]` keeps a control from registering with an ancestor field
  ([#2044](https://github.com/tutkli/forty-cdk/issues/2044)). It is the provider the overlay
  surfaces now carry (see Changed), as a directive, for an auxiliary control such as a picker beside
  a segmented field that only writes into it. A control on its host or inside it does not register
  with the `[forField]` around it, and a `[forField]` inside it still wires its own control.

- **Popover** — `lightDismiss="stack"` closes the popover with the overlay above it
  ([#2060](https://github.com/tutkli/forty-cdk/issues/2060)). An outside press went only to the
  topmost overlay, so a context menu opened over a popover closed alone and the popover took a
  second press. With `lightDismiss="stack"` on `[forPopover]`, a press outside both closes both,
  each with reason `'pointerDownOutside'`. The press walks down one layer at a time and stops at a
  layer that contains it, a layer whose close was vetoed, a layer that did not opt in, or a modal
  surface. The default `'topmost'` keeps the old behaviour, and `Escape` still closes one layer per
  press.

- **Shared** — default text can follow a runtime language change
  ([#2035](https://github.com/tutkli/forty-cdk/issues/2035)). Every text key of a
  `provideFor<X>Defaults` is typed `LocalizableText`, that is `string | (() => string)`, published
  from `forty-cdk/shared`. The piece calls a function inside the `computed` or announcement that
  already reads the key, so a function reading a language signal re-renders when the language
  changes, and a string behaves as before. The keys are the breadcrumbs `label`, the combobox
  `chipsAriaLabel` / `clearAriaLabel`, the search `clearAriaLabel`, the toast `viewportAriaLabel`,
  the carousel `rotationStartLabel` / `rotationStopLabel`, the `emptySegmentText`, `segmentLabels`
  and range `startLabel` / `endLabel` of the four date and time field defaults, the drag-drop
  `itemRoleDescription` and the progress `completeAnnouncement`. Every one of the 39 providers,
  `provideForBreakpointsDefaults` included, also accepts a factory in place of the object: it runs
  once per injector in an injection context, so it can `inject()` the service that holds the
  language, and its result merges with the parent scope like an object. The label builders
  (`chipRemoveLabel`, `slideLabel`, `indicatorLabel`, `stepValueText`, `progressValueText`) already
  re-rendered on their own and needed only the factory to reach that service. The shared README's
  _Localizing default text_ section has the example.

- **Calendar**, **Toast**, **Carousel**, **Date field**, **Time field** — four texts that could not
  be localized get a key ([#2036](https://github.com/tutkli/forty-cdk/issues/2036)).
  `ForCalendarDefaults.outsideMonthLabel(formattedDate)` feeds the default `dateLabel` formatter.
  `ForToastDefaults.closeAriaLabel` names `[forToastClose]`, which also gains an `ariaLabel` input.
  `ForCarouselDefaults.roleDescription` and `slideRoleDescription` set the `aria-roledescription` of
  the root and of each slide. The date field, date range field, time field and time range field
  defaults gain `placeholder`, which a per-instance `[placeholder]` overrides part by part. The
  toast, carousel and field keys are `LocalizableText`, the calendar one is a builder like the other
  label builders, and each default renders exactly what the piece rendered before.

- **Toast** — viewport-wide `[template]` and `[toastClass]`
  ([#2058](https://github.com/tutkli/forty-cdk/issues/2058)). A `show()` without `template` renders
  the viewport's `[template]`, a per-toast `template` still wins, and `null` keeps the built-in
  shape. `[toastClass]` merges with each toast's `class` / `classList` and leaves the row's own host
  attributes alone. Both apply to a toast shown before the viewport's first render.

- **Tooltip**, **Hover card** — `skipDelayScope` chooses whether a scope starts its own skip-delay
  window ([#2059](https://github.com/tutkli/forty-cdk/issues/2059)). `provideForTooltipDefaults` and
  `provideForHoverCardDefaults` take a second argument, `{ skipDelayScope: 'inherit' | 'own' }`,
  typed `TooltipDefaultsOptions` / `HoverCardDefaultsOptions`, that overrides the choice described
  under Changed. A scope's own `openDelay` and `closeDelay` apply whichever window it uses.

- **Context menu** — `FORCDK-CONTEXT-MENU-002` flags a menu with nothing to show
  ([#2064](https://github.com/tutkli/forty-cdk/issues/2064)). A `[forContextMenuTrigger]` whose menu
  registered no `[forMenuContent]` suppressed the native menu and then stayed open with nothing
  rendered. On all three open paths (right-click, `Shift+F10` or the `ContextMenu` key, and touch
  long-press) the trigger now closes the menu after the next render with reason `'programmatic'`,
  and warns once per trigger in dev mode, naming `[disabled]` as the fix.

### Changed

- **Toast** — `<for-toast-viewport>` moves itself to `document.body`
  ([#2057](https://github.com/tutkli/forty-cdk/issues/2057)). A viewport declared in the app shell
  sat under whatever a modal dialog inerted, so its toasts could not be clicked, `F6` did not reach
  them, and an `error` toast was a live region inside a hidden ancestor. After its first render the
  viewport now portals to `document.body` wherever it is declared, outside the modal's inert pass,
  and a new `[container]` input moves it into an element of your choosing instead, as on
  `[forDialog]`. `provideForToastDefaults({ overModal: 'inert' })` still inerts it. The server
  renders it in place, and destroying the view that declared it removes the node. **CSS that reaches
  the viewport or its toasts through an ancestor stops applying**: a descendant selector from a
  parent, an encapsulated `:host` rule, a `position: absolute` inside a positioned parent. Give the
  viewport host a class and style it globally, or bind `[container]` to keep it inside a region.

- **Field** — overlay panels and modal surfaces are field boundaries
  ([#2044](https://github.com/tutkli/forty-cdk/issues/2044)). A control inside an open panel
  registered with the `[forField]` around the overlay and took it over: a date-time picker's time
  field replaced the picker as the field's `control()`, `controlId()`, `invalid()` and error
  messages, and opening the panel fired `FORCDK-FIELD-002`. `[forDatePickerContent]`,
  `[forTimePickerContent]`, `[forSelectContent]`, `[forComboboxContent]`, `[forPopoverContent]`,
  `[forDialog]` and `[forDrawer]` now provide `FOR_FIELD_CONTEXT` as `null`, so the field keeps the
  picker. **A control inside one of them that you meant to be labelled by a field outside it**, such
  as a `[forListbox]` inside a popover, no longer registers with that field: wrap the control in its
  own `[forField]` inside the surface. `FOR_FIELD_CONTEXT` is now typed
  `InjectionToken<ForFieldContext | null>`, so a non-optional `inject(FOR_FIELD_CONTEXT)` reads
  `ForFieldContext | null`.

- **Shared** — default text keys are `LocalizableText`
  ([#2035](https://github.com/tutkli/forty-cdk/issues/2035)). Code that reads a text key of an
  injected `For<X>Defaults` as a `string` no longer typechecks, and `ForDateFieldSegmentLabels` and
  its three siblings widen the same way; handle the function form where you read one. The
  `ariaLabel` input of `[forBreadcrumbs]`, `[forComboboxChips]`, `[forComboboxClear]`,
  `[forSearchClear]`, `[forToastViewport]` and `[forCarouselRotationControl]`, and the rotation
  control's `startLabel` / `stopLabel`, started at the scope's text and now read `undefined` when
  unbound. The rendered attribute is unchanged, and `[ariaLabel]="null"` still drops it.

- **Toast**, **Carousel** — attributes that were static are now bound
  ([#2036](https://github.com/tutkli/forty-cdk/issues/2036)). `[forToastClose]` binds its
  `aria-label`, and the carousel root and slides bind `aria-roledescription`. A consumer
  `[attr.aria-label]` on `[forToastClose]`, the channel its JSDoc used to recommend, therefore
  renders `'Close'` until its own value next changes, and a static `aria-roledescription` on a
  carousel root or slide is overwritten. Move the first to `[ariaLabel]` or `closeAriaLabel`, and
  the second to `roleDescription` / `slideRoleDescription`. A static `aria-label` on
  `[forToastClose]` is adopted and still wins.

- **Dialog**, **Drawer**, **Popover**, **Context menu** — a re-provided context must alias its root
  ([#2056](https://github.com/tutkli/forty-cdk/issues/2056),
  [#2064](https://github.com/tutkli/forty-cdk/issues/2064)). `FOR_DIALOG_CONTEXT`,
  `FOR_DRAWER_CONTEXT`, `FOR_POPOVER_CONTEXT` and `FOR_CONTEXT_MENU_CONTEXT` are now read at an
  internal type that adds a registration protocol, as the other split roots already were, so a
  wrapper that re-provides one with `useValue` instead of `useExisting` pointing at a subclass of
  the root fails in dev mode with `FORCDK-CORE-007` from the first piece that resolves it.
  `ForDialogContext` and `ForDrawerContext` gain the required `depth` signal.

- **Tooltip**, **Hover card** — a scope that sets no delay shares its parent's skip-delay window
  ([#2059](https://github.com/tutkli/forty-cdk/issues/2059)). Every `provideForTooltipDefaults` /
  `provideForHoverCardDefaults` call started its own window, so a scope that only moved `side` made
  its tooltips wait the full `openDelay` right after one outside it had closed. A scoped call now
  starts its own window only when it sets `openDelay`, `closeDelay` or `skipDelayDuration`, and
  otherwise joins its parent's, a bare `provideForTooltipDefaults()` included. Pass
  `{ skipDelayScope: 'own' }` to keep a separate window. A scope that shares its parent's window
  keeps the parent's `skipDelayDuration` for it.

### Fixed

- **Dialog**, **Drawer** — managed content is in the document from its first render
  ([#2055](https://github.com/tutkli/forty-cdk/issues/2055)). Content opened with `ForDialogManager`
  / `ForDrawerManager` first rendered into an outlet that was not yet attached, so `isConnected`
  read `false` in its constructor's `effect()`, in `afterNextRender` and in `afterRenderEffect`, and
  whatever it measured or focused there was a detached node. The outlet host is now appended to
  `document.body` before that render, as a `display: contents` element, and removed with the outlet,
  including for a second dialog over a modal one and for a mount deferred because `open()` ran
  inside change detection. The server render is unchanged.

- **Field** — a press on interactive content inside `[forLabel]` stays with that content
  ([#2046](https://github.com/tutkli/forty-cdk/issues/2046)). A `<button>` or an `<a href>` inside
  the label had its `mousedown` cancelled and its press forwarded to the control, so the inner
  element never took focus and pressing it also activated the control; with an overlay control's
  panel open, the press counted as a press on the label and did not dismiss the panel. When the
  press crosses `a[href]`, `button`, `input`, `select`, `textarea`, `summary` or a `[tabindex]`
  element other than the control, the label now handles neither `mousedown` nor `click`, as a native
  `<label>` does, and an open panel dismisses.

- **Virtualization** — a re-attached scroll element renders at its current offset
  ([#2066](https://github.com/tutkli/forty-cdk/issues/2066)). When the scroll element of an
  `injectVirtualizer` list or a `[forVirtualViewport]` was detached and re-attached, or hidden with
  `display: none` and shown again, the window kept the `scrollOffset` from before, so the rows
  rendered off-screen and the list read as blank. The virtualizer now reads the element's live
  offset when its box comes back, and again when a scroll settles, so a panel closed within 150 ms
  of a scroll does not go blank on reopen.

- **Virtualization** — `count` and `scrollElement` can derive from required inputs and queries
  ([#2067](https://github.com/tutkli/forty-cdk/issues/2067)). `injectVirtualizer` read `count()` at
  construction, which threw `NG0950` for a count derived from `input.required` in a field
  initializer, and a `scrollElement` from `viewChild.required` had the same problem. The first
  values are now applied before the virtualizer mounts, so both can derive from required signals.

- **Drag-drop**, **Table** — `aria-roledescription` only on an item that can be lifted
  ([#2078](https://github.com/tutkli/forty-cdk/issues/2078)). `[forDraggable]` announced `sortable`
  on every item, so a reorderable table header lost its `columnheader` role name, pinned columns
  included, and an item under `[dragDisabled]` or inside a disabled `[forDropList]` was announced as
  sortable although nothing could move it. The description is now emitted only while the item can be
  lifted, and `[forTableColumnReorder]` scopes `itemRoleDescription: ''` to its own providers, so a
  reorderable header cell stays a `columnheader` in every table mode and under any scope you set.

## [0.27.0] - 2026-09-28

A small release about the label of an overlay control and what the dev-mode console says. Pressing
the `[forLabel]` of an open select, picker combobox, date picker or time picker dismissed the panel
as an outside press and reopened it on the forwarded click, so the label could open the panel but
never close it. The label now counts as part of the trigger, and each press toggles the panel once.
The rest is the console: a checkbox left inside a structural tree node now says why its click does
nothing, a plain structural swap no longer reports a duplicate slot, and the warnings that repeated
on every change of state fire once per entry into it. The one change you receive without binding
anything is on `[forLabel]`: it cancels the `mousedown` of a press outside its control, so a text
selection can no longer start on a label.

### Added

- **Tree** — `FORCDK-TREE-006` flags a checkbox inside a structural node
  ([#1973](https://github.com/tutkli/forty-cdk/issues/1973)). A `[forTreeItemCheckbox]` left inside
  a `[selectable]="false"` node still painted its tri-state box, and its click selected nothing: the
  pointer twin of the dead `Space` key that `[selectable]` was added to fix. The click now warns in
  dev mode, naming the node by its value, and the fix it gives is to remove the piece. A header that
  wants to show its group's roll-up reads `checkState()` off the node's `forTreeItem` export, which
  stays derived on a structural node. `ForTreeItemContext` gains a required
  `selectable: Signal<boolean>`, which `ForTreeItem`, its single implementor, already had as an
  input.

### Changed

- **Field** — a press on `[forLabel]` no longer moves focus or starts a text selection
  ([#2010](https://github.com/tutkli/forty-cdk/issues/2010)). The label cancels the primary-button
  `mousedown` of any press that lands outside its control. Without that, focus moved to the nearest
  focusable ancestor on `mousedown`, and when the field sat inside a popover or dialog surface with
  `tabindex="-1"` the move tripped the overlay's focus-outside dismissal before the forwarded click
  arrived. It applies to every `[forLabel]` inside a `[forField]` with a registered control,
  whatever that control is, and needs no binding. A press on a control the label wraps is left
  alone, and a standalone `[forLabel]` outside a field is unaffected. **The cost is that a text
  selection can no longer be started on the label.**

- **Field** — `ForFieldContext.registerLabel()` takes the label's host element
  ([#2010](https://github.com/tutkli/forty-cdk/issues/2010)). The field now keeps its label hosts so
  it can exempt them from the dismissal of the overlay it labels, which makes the signature
  `registerLabel(element: HTMLElement)`, and `ForFieldContext` gains the required
  `activationTarget` and `labelElements` signals. Only a consumer implementing `ForFieldContext`, or
  registering a custom label piece against `FOR_FIELD_CONTEXT`, is affected: pass the host, as in
  `registerLabel(inject(ElementRef).nativeElement)`. `FieldControlHandle` gains an optional
  `activationTarget` for a control whose label should click a different element than the one it
  names, which is how the picker combobox nominates its trigger.

### Fixed

- **Field** — pressing the label of an open select or picker closes it
  ([#2010](https://github.com/tutkli/forty-cdk/issues/2010)). With the panel open, a press on the
  `[forLabel]` of a `[forSelect]`, a picker-anatomy `[forCombobox]`, a `[forDatePicker]` or a
  `[forTimePicker]` dismissed the panel as an outside press on `pointerdown` and reopened it on the
  forwarded `click`: `openChange` emitted `false` then `true`, and the label could never close what
  it had opened. The field now adds its labels to an overlay's dismissal exemptions whenever it
  labels that overlay's trigger, so each press toggles the panel exactly once and focus lands on the
  trigger. In the picker combobox the label keeps toggling through `[forComboboxTrigger]` even while
  the open panel's search input carries the association, and a native `<label for>` pointing at
  that input has its forwarding routed through the trigger the same way. Modal surfaces are
  unchanged, since they inert the label.

- **Search**, **Number input**, **File upload**, **Carousel** — a structural swap no longer
  reports a duplicate ([#2008](https://github.com/tutkli/forty-cdk/issues/2008)). `FORCDK-CORE-005`
  counted occupants at registration, so swapping `[forSearch]` between two sibling `@if` blocks
  under one `[forSearchGroup]`, with the incoming block first in the template, warned
  `but 2 are registered`: Angular creates the incoming piece before it destroys the outgoing one.
  `[forNumberInput]`, `[forFileUploadInput]` and `[forCarouselViewport]` share the slot and the
  false positive. The count is now read once the change-detection pass settles, the way
  `[forField]` and `[forFieldset]` already read theirs, so only a duplicate that survives the pass
  is reported.

- **Field**, **Fieldset**, **Dialog** — a dev-mode warning fires once per entry into the invalid
  state ([#2008](https://github.com/tutkli/forty-cdk/issues/2008)). `FORCDK-FIELD-002` and
  `FORCDK-FIELDSET-001` warned again on every change of the registered count while it stayed above
  one, and `FORCDK-DIALOG-002` on every open of a `[forDialogTrigger]` without `[controls]`. Each
  now warns the first time the state is entered, and again only after it was left: the count back
  to one, or `[controls]` set and then cleared. `FORCDK-CORE-005` follows the same rule.

## [0.26.0] - 2026-09-18

A release about the text a collection searches and announces. Four primitives resolved it from the
raw `textContent` of the host, so the decorative `aria-hidden` glyph their own README anatomy nests
inside the label — a tree node's expand toggle, a menu item's check indicator, a menubar trigger's
icon, a drag handle — was part of what a typeahead matched on and what the assertive live region
read back: a node labelled `▸ Root 0` was unreachable by typing `r`, and lifting it announced the
glyph. All four read the accessible text now, and the two hand-rolled matchers the library still
carried — the tree's roving path and the menu family's — route through the shared one, so a repeated
character cycles and an accented label is reachable by its unaccented initial everywhere. The second
thread is the virtualized tree, whose retained position now resumes every keyboard intent, is
validated by node identity across a refresh, and is what the typeahead searches. The one thing that
changes without you binding anything is `[textValue]` on a tree node: it now governs the drag
announcements too.

### Added

- **Tree** — `[selectable]` lets a node decline selection
  ([#1968](https://github.com/tutkli/forty-cdk/issues/1968)). A group header worth navigating to but
  not itself an option had to be either `disabled` — announced as unavailable and skipped by the
  arrows — or an ordinary node, announced as a checkbox with no control to match.
  `[selectable]="false"` on `[forTreeItem]` drops it from the **selection contract only**: no
  `aria-checked` / `data-checked` in `selectionMode="checkbox"`, no `aria-selected` /
  `data-selected` in `'highlight'`, and `select()` is a no-op. It keeps `aria-level` /
  `aria-setsize` / `aria-posinset`, its `aria-expanded`, no `aria-disabled`, and its place in arrow
  navigation, `Home` / `End` and typeahead. The guard reaches every selection path — `selectAll`,
  `selectRangeToFocused`, Shift+Arrow, `selectionFollowsFocus` and the virtualized activedescendant
  — and the cascade resolves both ways: a structural node neither enters the checked set when an
  ancestor is checked nor counts toward that ancestor's `'mixed'`, while its own descendants cascade
  normally. `descendantsOf` therefore keeps its documented contract of returning the _selectable_
  descendants.

- **Menubar** — `[textValue]` overrides a trigger's typeahead text
  ([#1993](https://github.com/tutkli/forty-cdk/issues/1993)). `[forMenubarTrigger]` was the only
  piece in a typeahead-navigable collection without the override, so a trigger whose announced text
  leads with a count or a badge was reachable only by that leading content. It takes the same input
  its four siblings do, resolved the same way: a non-empty value wins, an empty one falls back to
  the trigger's accessible text. `ForMenubarTriggerHandle` gains a required
  `textValue: Signal<string>` — required rather than optional because `ForMenubarTrigger` is its
  single implementor.

### Changed

- **Tree** — `[textValue]` governs the drag announcements too
  ([#1982](https://github.com/tutkli/forty-cdk/issues/1982)). The tree read a node's text in three
  places and only the two typeahead readers honoured the override, so a node reached by typing
  `Zulu` was announced as `Bravo` on every lift, move, drop and cancel. `treeNodeLabel` now prefers
  the override — and `treeParentLabel` with it, so a parent named by `[textValue]` is announced by
  the override as well — falling back to the accessible text of the label element. **If you set
  `[textValue]` purely to fix a typeahead match**, that string is now what a screen reader announces
  during a drag instead of the visible label; drop the override, or set it to the text you want
  announced.

### Fixed

- **Table** — `Cmd+Home` / `Cmd+End` reach the grid extremes
  ([#1875](https://github.com/tutkli/forty-cdk/issues/1875)). `resolveGridNavigation` read
  `event.ctrlKey` alone, so on macOS the chord fell through to the row's own extremes — the only
  `Ctrl`-ish chord in the library that took no `Meta` alias, while `Ctrl/Cmd+Space` lifts a row and
  `Ctrl/Cmd`-click toggles one on that same focused cell. Both cases read
  `event.ctrlKey || event.metaKey` now; plain `Home` / `End` still resolve the row extremes.

- **Select** — the item-aligned surface is measured untransformed
  ([#1888](https://github.com/tutkli/forty-cdk/issues/1888)). The `itemAligned` middleware measured
  the listbox and the anchor option with `getBoundingClientRect()`, which is transform-inclusive, so
  a consumer's `scale(0.9)` enter animation skewed the **first** resolved position — the pass on
  which the anti-flash clip is dropped — by the scale delta, landing the selected option 11px off
  the trigger centre until some later `autoUpdate` tick corrected it. The listbox height now comes
  from `offsetHeight` and the option's centre from an `offsetParent` walk, so a transform on either
  element cannot skew the result and the viewport clamps read the same untransformed height. The
  trigger is still read in viewport coordinates, which is what the result needs.

- **Overlays** — a vetoed `(autoFocusOnClose)` stays vetoed on teardown
  ([#1961](https://github.com/tutkli/forty-cdk/issues/1961)). The shell consults the output from a
  `DestroyRef.onDestroy` hook, and when the surface lives in the same view as its root the root's
  `OutputEmitterRef` is torn down first: Angular drops the emit, `defaultPrevented` reads back
  `false`, and the shell performed the focus move the consumer had vetoed, landing focus on
  `<body>`. An undeliverable emit now resolves as a veto, so no focus move is attempted at all. It
  covers all ten roots that emit the hook — the four menu roots, Select, TimePicker, Menubar,
  Combobox, Popover and the date pickers — with no API change.

- **Combobox** — the picker trigger is labelled and focusable while the panel is closed
  ([#1942](https://github.com/tutkli/forty-cdk/issues/1942)). In the picker anatomy the
  `role="combobox"` input lives inside `[forComboboxContent]`, which consumers mount under
  `@if (combobox.open())`, so with the panel closed the root nominated a `null` labelled element: a
  surrounding `[forField]` wired nothing, clicking the label did nothing, and Signal Forms'
  focus-on-error went nowhere. The root now resolves one entry point — the input, or
  `[forComboboxTrigger]` while the input is unmounted — for both the field labelling and `focus()`,
  the way `[forSelect]` / `[forTimePicker]` / `[forDatePicker]` already did. The wiring migrates
  onto the input when the panel opens and hands back on close, with exactly one element carrying the
  label's target either way.

- **Combobox** — a consumer id on the picker trigger is adopted, not shadowed
  ([#1954](https://github.com/tutkli/forty-cdk/issues/1954)). `ForField` only stamps its
  `controlId()` on a target that carries no `id`, so an `id` of your own on `[forComboboxTrigger]`
  left the `<label for>` present, plausible and dangling while the panel was closed, and the native
  label-click forwarding was lost. `fieldLabelledElementId()` now reports the trigger's own id in
  that case, mirroring what `OverlayController` already does for every other trigger. With no
  consumer id the behaviour is byte-identical to before, and the field never takes ownership of your
  id, so the migration onto the input on open leaves it alone.

- **Tree** — every keyboard intent resumes from the retained position
  ([#1967](https://github.com/tutkli/forty-cdk/issues/1967)). In the virtualized tree the retained
  position was read back by directional navigation only, so once the active row scrolled out of the
  rendered window `Space`, `Enter`, `ArrowRight` and `ArrowLeft` were swallowed by
  `preventDefault()` and did nothing until an arrow press re-seeded the id. Expand, collapse,
  enter-child and go-to-parent now resolve through the same fallback and re-seed the
  activedescendant first, emitting `(scrollToIndex)` so the node comes back into view. The position
  is bounded against the current `totalCount`, so a shrunk dataset resolves to nothing rather than
  to a stale entry, and a disabled node at the retained position is still neither selected nor
  scrolled back.

- **Tree** — the resume position is validated by node identity
  ([#1971](https://github.com/tutkli/forty-cdk/issues/1971)). The retained position was cleared in
  exactly one place, so neither `[dataVersion]`, nor `invalidateSnapshot()`, nor a `totalCount`
  transition reached it: after a refresh that rebuilt the snapshot it kept naming a position whose
  node had changed, and the next keypress acted on whatever now occupied it — arrows walked from the
  wrong origin, and `Enter` / `Space` / `ArrowRight` / `ArrowLeft` selected, expanded or collapsed a
  node the user was never on. The root now retains the node beside the position and resolves every
  resume — the in-place intents and the arrow / `Home` / `End` path alike — through one seam that
  requires the snapshot entry at that position to still be the retained node, compared with the
  root's own `compareWith`. A refresh that leaves the node where it was still resumes from it.

- **Tree, Listbox, Select** — a virtualized typeahead searches the position snapshot
  ([#1970](https://github.com/tutkli/forty-cdk/issues/1970)). All three resolved the match against
  the live handles — the rendered window — so a match the virtualizer had unmounted did not exist
  for the search and nothing ever emitted `(scrollToIndex)`. `VirtualizedNavigator.resolveTypeahead`
  now sorts the persisted snapshot by absolute position, anchors on the current activedescendant and
  runs the existing matcher over it, so an off-window match moves `aria-activedescendant` and asks
  your virtualizer for that index; each root still runs its own `selectionFollowsFocus` guard. The
  ceiling is that the snapshot only holds positions rendered at least once, which is stated under
  _Intentional limitations_ in all three READMEs. The non-virtualized path is unchanged.

- **Tree** — `aria-hidden` decoration is excluded from a node's text
  ([#1975](https://github.com/tutkli/forty-cdk/issues/1975)). The tree resolved a node's typeahead
  text from the raw `textContent` of its label, so the toggle and checkbox glyphs the README's own
  anatomy nests inside `[forTreeItemLabel]` poisoned every match: a node labelled `▸ Root 0` was
  unreachable by typing `r`, and in `selectionMode="checkbox"` every node's text started with the
  indicator glyph. Both readers — the roving path and the virtualized snapshot — resolve through
  `accessibleTextContent` now, which is the library's single definition of the text a typeahead
  matches on and was already what Listbox, Select and Combobox used. The drag announcements, fed by
  the same raw read, follow.

- **Tree** — the roving typeahead routes through the shared matcher
  ([#1976](https://github.com/tutkli/forty-cdk/issues/1976)). The roving path hand-rolled its match
  — a plain scan from index `0` with `toLowerCase()` on both sides — so a repeated character stayed
  on the first match forever and an accented node was unreachable by its unaccented initial; since
  the virtualized search landed, the tree's two focus models also answered the same keystroke
  differently depending on whether you set `[totalCount]`. The roving path now resolves through
  `resolveListTypeahead` with the anchor taken from the roving-active host, so the cycle, the wrap,
  the inclusive multi-character anchor and the diacritics fold behave as they do in every other
  collection. It keeps reading the label live rather than through the handle's cached text, which is
  deliberate.

- **Menu** — typeahead matches an item's accessible text
  ([#1983](https://github.com/tutkli/forty-cdk/issues/1983)). The shared item list matched against
  the item host's raw `textContent`, so the `aria-hidden` `[forMenuItemIndicator]` glyph nested
  inside a `[forMenuCheckboxItem]` / `[forMenuRadioItem]` — the menu README's own anatomy — poisoned
  the match text and no prefix at all reached the item. It was not state-dependent either:
  `textContent` ignores the `hidden` an unchecked indicator sets, so an unchecked item was poisoned
  exactly like a checked one. The fallback reads through `accessibleTextContent` now, which keeps
  visually-hidden but announced content, and the fix lands in the list all four menu roots share —
  `[forDropdownMenu]`, `[forContextMenu]`, `[forMenuSub]` and `[forMenubar]`.

- **Menu** — item typeahead routes through the shared matcher
  ([#1984](https://github.com/tutkli/forty-cdk/issues/1984)). The item list held the last
  hand-rolled collection matcher in the library, comparing with `toLowerCase()` on both sides, so
  `e` did not reach `Éditer` and `é` did not reach `Editer`. Both sides are folded through
  `foldTypeaheadText` now. What the method owes its callers is preserved: the key is still consumed
  unconditionally once handled, so a mid-typeahead `Space` is still `preventDefault()`ed on an empty
  buffer and an empty collection, the match is still focused with `preventScroll` plus
  `scrollIntoView({ block: 'nearest' })`, and the anchor is still the focused item.

- **Menubar** — trigger typeahead matches a trigger's accessible text
  ([#1987](https://github.com/tutkli/forty-cdk/issues/1987)). `handleTriggerTypeahead` resolved each
  trigger's match text from the host's raw `textContent`, so a `[forMenubarTrigger]` whose label was
  preceded by an `aria-hidden` icon matched on the glyph and no prefix ever reached it. It reads
  through `accessibleTextContent` now, and the contract is stated where a consumer meets it — on the
  context method's JSDoc and in the trigger's `Typeahead` keyboard row.

- **Drag & drop** — a lifted item is announced by its accessible text
  ([#1989](https://github.com/tutkli/forty-cdk/issues/1989)). `[forDropList]` built every
  announcement's label from the lifted host's raw `textContent`, so the decorative `aria-hidden`
  `[forDragHandle]` glyph the drag-drop README prescribes in all three of its examples was read back
  on every lift, move, drop and cancel, in the assertive live region a screen-reader user depends on
  while dragging. All five call sites resolve the label through one helper built on
  `accessibleTextContent`, which skips an `aria-hidden="true"` subtree and deliberately keeps
  visually-hidden but announced content.

## [0.25.2] - 2026-09-08

A bugfix release about interaction mode. Cell entry in a `mode="grid"` table handed the keyboard the
cell's _first_ widget and nothing else: `Tab` kept its document-wide meaning and walked straight out
into another cell's widget, from where `Escape` no longer returned focus either. So a header cell
holding a column-menu button and a `[forTableColumnResizer]` — the README's own header as soon as
you add a menu for sort, hide or filter — surrendered only whichever of the two came first in the
DOM. `Tab` and `Shift+Tab` now cycle between the entered cell's widgets and wrap at both ends. The
one thing that changes without you binding anything is a cell that holds a single widget: it wraps
back to that widget, so `Tab` there moves nothing and `Escape` is the only way out.

### Fixed

- **Table** — `Tab` cycles between the entered cell's widgets
  ([#1844](https://github.com/tutkli/forty-cdk/issues/1844)). Cell entry focused the cell's first
  focusable and then listened for `Escape` alone, with no `Tab` branch at all — so in a grid the key
  walked to the next document tab stop, usually a widget in a **different** cell, and `Escape`
  stopped working from there too: the keydown bubbled through another host, so the root's
  entered-cell check failed and the event went unconsumed while the recorded cell still pointed at a
  host that had lost the focus. `Tab` / `Shift+Tab` now step the **focusable** set of the entered
  cell, wrapping at both ends, which is the same set `Enter` / `F2` enters: a natively focusable
  element counts while grid mode holds it at `tabindex="-1"` — that is what makes a
  `[forTableColumnResizer]` handle reachable — but an element focusable _only_ because you gave it a
  `tabindex` does not, so a `<span forTableSelectAll>` is in the cycle in `mode="table"` and not in
  a grid; put it on a `<button type="button">` there. The table's grid keymap claimed otherwise and
  has been corrected. Interaction mode is also no longer a one-way channel: a real departure now
  parks the entered cell and a `focusin` restores it when focus returns to one of its widgets, so
  the round trip a column-menu button makes around its own overlay — portalled to `<body>`, then
  handing focus back to the trigger on close — resumes interaction mode instead of re-creating this
  very defect; focus landing anywhere else, the cell host included, retires the parked cell. Two
  further shapes of "not actually a departure" are honoured: a `relatedTarget` the browser
  retargeted to a shadow host between the table root and the cell (bounded to the table's own
  subtree, so `<body>` or a tabbable ancestor stays a departure), and a `null` `relatedTarget` while
  the document itself has lost focus, which is a window blur the widget survives. And inside a
  `ForDialog` the cycle is no longer silently absent: `Tab` is exempt from the header cell's
  `defaultPrevented` bail, which the dialog's focus trap trips from a document capture listener
  before the keydown ever reaches the cell.

### Changed

- **Table** — a cell holding one widget wraps `Tab` back to it
  ([#1844](https://github.com/tutkli/forty-cdk/issues/1844)). `Tab` from inside an entered cell used
  to leave for the next document tab stop; it now stays in the cell in every case, and a cell with a
  single focusable therefore cycles to itself — the keystroke moves nothing and `Escape` is the only
  way out of interaction mode. This is a deliberate reading of the APG grid pattern, whose `Tab`
  "may wrap inside a single cell", applied uniformly rather than only to the cells that happen to
  hold two. **If you relied on `Tab` to leave an entered cell**, use `Escape` (or any other focus
  move, which ends interaction mode too).

## [0.25.1] - 2026-09-08

A bugfix release about the header row. Both defects left a `mode="grid"` table's header cells
unreachable, from opposite directions. A header cell that shares its host with `[forDraggable]` —
the `[forTableColumnReorder]` shape, and the only way to reorder columns — yields its tab stop and
its keys to that draggable and got neither back, so a single pinned column left the whole grid at
`tabindex="-1"` with no way in, and `F2` never reached the widgets inside a header cell. In a
virtualized grid, an upward move that stepped over a full-span variant row was dropped instead of
crossing into the header row above absolute index `0` — the row the same move reaches with no
virtualizer in play. Nothing to migrate.

### Fixed

- **Table / Drag & drop** — a draggable header cell keeps the grid's tab stop, its sort and `F2`
  ([#1840](https://github.com/tutkli/forty-cdk/issues/1840)). In `grid` mode a header cell that
  shares its host with `[forDraggable]` yields its `tabindex`, its keys and `data-highlighted` to
  that draggable, and the draggable returned neither: it answered `-1` for a `[dragDisabled]` item
  before consulting the roving delegate `[forTableColumnReorder]` provides for exactly this case,
  so a table with a pinned first column rendered every `columnheader` and every `gridcell` at
  `tabindex="-1"` and `Tab` could not enter the grid at all — silently, with ARIA still correct,
  and with no consumer-side workaround short of duplicating the header template. A pinned column
  that was not the first enabled cell hit a second shape of the same bug: it stayed highlighted
  with `tabindex="-1"` while the tab stop was stranded on column 1, because the table discounted a
  host carrying `aria-disabled` when it resolved which cell owns the stop. Three further halves
  fall out of that. The pinned cell no longer emits `aria-disabled` at all — the attribute was the
  draggable's, and on a `role="columnheader"` that stays sortable, resizable and navigable it
  announced the composed control as unavailable when only the lift is; `data-disabled` is
  unchanged, and a new `isRovingDelegated` on the drop-list context is how a draggable tells the
  two apart. `Space` on a pinned sortable header now sorts, where it used to activate nothing — no
  lift (correct) and no sort (wrong) — since the sort header yields the key only to a draggable
  that can actually lift. And `F2`, the APG cell-entry key the table README documents for
  `[forTableColumnResizer]`, reaches the cell's first widget again: the cell had yielded its whole
  keydown to a draggable that implements lift and list navigation but no cell entry, so in `grid`
  mode the header's in-cell widgets were unreachable from the keyboard — a regression from
  `mode="table"`, where the resize handle was a plain tab stop. The cell keeps only the `Escape`
  that returns focus from an entered widget, the one key `[forTableColumnReorder]`'s capture
  listener cannot see.
- **Table virtualization** — an upward move reaches the header row
  ([#1841](https://github.com/tutkli/forty-cdk/issues/1841)). In a virtualized `mode="grid"`
  table, `ArrowUp` from the first data row moved focus nowhere when a full-span
  `[forTableVariantCell]` row sat above it: the cross-window walk probed the variant row, stepped
  past absolute index `0` and dropped the move. Dropping it is right at the bottom bound — there
  is nothing below the dataset — but upward the row above index `0` is the grid's header row,
  which is exactly where `ForTable` sends the same move when no virtualizer is involved. The walk
  now hands off through a `focusHeaderCell` on the table's registration context, installed by the
  root, which answers `false` when the header row does not join the composite roving grid
  (`mode="table"`, no header row, or an incomplete one) and refuses a disabled header cell, as the
  non-virtualized crossing already did. The hand-off gates on the **requested** direction rather
  than on the direction the walk ended up travelling: a downward move whose target lies beyond the
  loaded prefix is clamped to the last loaded row and re-searches upward, so gating on the mutated
  one sent a `PageDown` over a prefix of variant or skeleton rows onto the header cell and
  scrolled the grid to the top. `Ctrl+End` legitimately arrives asking to travel up and still
  crosses.

## [0.25.0] - 2026-09-03

A release about three things a grid could not express. A full-span section row had no cell to write
it with unless you rendered the body declaratively. Selecting a row and opening it were mutually
exclusive, because the row click belonged to the selection. And the virtualizer sized its scroll
range from the count `aria-rowcount` reports, so an append-style infinite list stretched over pages
it could never place. All three are new API; the one thing that changes without you binding anything
is `[interactiveRows]`, whose pointer half is no longer inert in `grid` / `treegrid` mode.

### Added

- **Table** — `[forTableVariantCell]` writes a full-span presentational row with the raw primitives
  ([#1834](https://github.com/tutkli/forty-cdk/issues/1834)). A group separator, a section header or
  a summary line was only authorable through the declarative body's `[forTableRowCellDef]` variant
  row; hand-rolled with the raw primitives the same markup meant reproducing the mode-dependent
  `role`, the `aria-colindex` and an `aria-colspan` counted by hand — and reaching for
  `[forTableCell]` instead registered a cell handle that skewed the roving grid's column count. The
  directive emits exactly what `<for-table-body>` stamps: `role="cell"` in `table` mode and
  `role="gridcell"` otherwise, `aria-colindex="1"`, an `aria-colspan` covering the grid's rendered
  columns, and the `data-row-variant` styling hook. It registers no cell handle on purpose — in
  `grid` / `treegrid` mode the row contributes nothing to the roving grid, so arrow navigation steps
  over it, the column count keeps coming from the data rows around it, and the header row still
  joins the composite tab stop. Spanning the row visually stays your CSS.
- **Table** — `selectionBehavior="none"` frees the row click from the selection
  ([#1835](https://github.com/tutkli/forty-cdk/issues/1835)). The third behavior leaves the
  selection untouched on a row click, so a selectable grid can also open a record: with it,
  `[forTableRowSelector]`, `[forTableSelectAll]` and `Space` on a focused cell are the channels that
  mutate the selection, and the click is free for `rowActivate`. The no-op also leaves the range
  anchor where it was, so a later Shift-click on a selector still extends from the row you anchored
  rather than from the last row you happened to click. `aria-selected` and `aria-multiselectable`
  are unaffected — they resolve from `selectionMode` and `mode`, never from the behavior. Paired
  with `[interactiveRows]` this is the "checkbox selects, row opens the record" shape; under
  `'toggle'` or `'replace'` a row click in a selectable grid does both at once.
- **Table virtualization** — `[virtualRowCount]` gives the scroll range its own count
  ([#1836](https://github.com/tutkli/forty-cdk/issues/1836)). `[forTableVirtualized]` sized its
  window and bounded cross-window keyboard navigation with the table's `[rowCount]`, which is the
  server-known total `aria-rowcount` has to report. That is the right bound for an
  **index-addressable** dataset — any absolute index is fetchable, so the window may travel the
  whole total — and the wrong one for an **append-style** infinite list, whose loaded prefix is the
  only range that can be rendered: the scrollbar claimed pages only an append could reach and
  `Ctrl+End` clamped to the server total. Leave `[rowCount]` at the true total and bind this to the
  loaded count. It sits on the virtualization companion rather than on `[forTable]` — the same host,
  so the ergonomics are identical, but the root stays free of a virtualization-only concept and the
  navigator inherits the bound for free. It is also the only channel the raw-primitive shape has for
  that count, since `<for-table-body>` is what otherwise derives it from its dataset.

### Changed

- **Table** — `[interactiveRows]`'s pointer half is live in `grid` / `treegrid` mode
  ([#1835](https://github.com/tutkli/forty-cdk/issues/1835)). One guard used to govern all four of
  the tab stop, `Enter`, the click and the `contextmenu`, and it required the default `mode="table"`
  — so a data grid that wanted "click the row to open the record" had to give up roving 2D
  navigation to get it. A pointer click and a `contextmenu` now emit `rowActivate` /
  `rowContextMenu` in every mode. The **keyboard** half stays scoped to `table` mode: in a grid the
  row takes no `tabindex="0"` and `Enter` keeps its cell-entry meaning, so the roving navigation is
  untouched — bind a cell-level affordance for the keyboard path there. Variant rows stay
  non-interactive and interactive content inside a cell still owns its own events. **If you had
  `[interactiveRows]` set on a grid** relying on it being ignored, a row click now emits; pair the
  root with `selectionBehavior="none"` when that click should not mutate the selection too.

## [0.24.1] - 2026-08-18

A bugfix release about letting go. The pointer's claim on `data-highlighted` outlived the pointer in
three primitives: taking the cursor off a `[forListbox]` in flow, or off an open Select or Time
picker surface, left a row decorated while the cursor sat somewhere else on the page — and on Select
and Time picker the focused option, the one `Enter` activates, lost the attribute to that ghost. All
three now release the claim when the pointer leaves the collection, and none of them blinks on the
way between two adjacent options. The activedescendant path is deliberately untouched: on Combobox
and on every virtualized surface the pointer's claim _is_ the active option, so releasing it would
leave the container with none. Nothing to migrate.

### Fixed

- **Listbox.** The pointer releases its `data-highlighted` claim when it leaves the collection
  ([#1796](https://github.com/tutkli/forty-cdk/issues/1796)). The claim was only ever cleared by
  `setActiveOption` — the keyboard — so moving the cursor out of a `[forListbox]` in flow left one
  option decorated for the rest of the page's life, and the focused option did not reclaim the
  attribute until the next arrow key or the next hover. `[forListbox]` now listens for
  `pointerleave` on the root, which is also what keeps the highlight from blinking: `pointerleave`
  does not fire on an ancestor the pointer is still inside, so crossing from one option to its
  neighbour never reaches it, where a per-option handler would toggle off and on at every boundary.
  The virtualized path keeps its claim by design — there it is the `aria-activedescendant` itself,
  and dropping it would leave the container with no active option.
- **Select / Time picker.** The same release, with the popup open
  ([#1798](https://github.com/tutkli/forty-cdk/issues/1798)). Neither entry point listened for
  `pointerleave` anywhere: on Select the claim was dropped only by an option taking focus and by the
  scroll that brings the active option into view, on Time picker only by the first of those. Since a
  pointer claim outranks focus when `data-highlighted` resolves, the focused row — again the one
  `Enter` activates — lost the attribute to a ghost left behind on the way out of the surface.
  `[forSelectContent]` and `[forTimePickerContent]` now release it on `pointerleave`, through a
  `releasePointerHighlight()` added to both piece contexts. The listener sits on the content rather
  than on the root: the content is portalled out of the root's subtree, so a `pointerleave` on
  `[forSelect]` would never see the pointer leave the surface holding the options. Combobox is
  deliberately left out — it has no separate pointer channel, its `pointermove` moves the
  `aria-activedescendant`.

## [0.24.0] - 2026-08-12

A release about two inputs that were in the wrong place and one attribute that was only half wired.
`arrowPadding` now belongs to the three roots that ship an arrow piece — where it is finally a scope
default — instead of riding a shared block onto ten roots that never read it. Navigation menu spells
its open delay `openDelay`, like the other two hover-scheduled overlays. And `data-highlighted`
follows the pointer on Listbox, Select and Time picker, so styling the documented attribute no longer
needs a `:hover` rule beside it decorating a second row. Two breaking changes, both an input moving
or being renamed; nothing rendered changes because of either.

### Added

- **Popover / Tooltip / Hover card** — `arrowPadding` is a scope default
  ([#1776](https://github.com/tutkli/forty-cdk/issues/1776)). It used to be a fixed member of the
  shared positioning block — a library fallback of `0` no provider could reach — so arrow geometry
  was the one positioning value a design system had to bind per instance. It is now a key on
  `ForPopoverDefaults`, `ForTooltipDefaults` and `ForHoverCardDefaults`:
  `provideForTooltipDefaults({ arrowPadding: 6 })` resolves for every tooltip in scope, and an
  `[arrowPadding]` binding on the root still wins. These three are the only roots that ship an arrow
  piece, and a guard derived from source fails the build if a fourth grows one without declaring the
  input — or if one of these three declares padding its anatomy cannot use.

### Changed

- **Anchored overlays (breaking)** — `arrowPadding` is declared by the three roots with an arrow
  piece and gone from the ten without one
  ([#1776](https://github.com/tutkli/forty-cdk/issues/1776)). floating-ui installs its `arrow`
  middleware only when an arrow element is registered, so on `[forSelect]`, `[forCombobox]`,
  `[forTimePicker]`, `[forDatePicker]`, `[forDateRangePicker]`, `[forMenu]`, `[forMenuSub]`,
  `[forDropdownMenu]`, `[forContextMenu]` and `[forMenubarTrigger]` the input reached nothing: four
  content directives forwarded it to a middleware that never ran, `[forDatePickerContent]` did not
  forward it at all, and five `FOR_*_HOST_DIRECTIVE_INPUTS` tuples re-exposed it to wrapper
  components. It also leaves the `ForMenuContext`, `ForSelectContext`, `ForComboboxContext`,
  `ForTimePickerContext` and `MenubarTriggerHandle` surfaces. Nothing rendered changes — the padding
  those roots carried was never read. The shared block is nine inputs now, and stays
  character-for-character identical on both positioning bases. **Migration:** drop the binding, or
  move it to the arrow-capable root you meant; no deprecated alias ships.
- **Navigation menu (breaking, rename)** — the open delay is `openDelay`, not `delayDuration`
  ([#1777](https://github.com/tutkli/forty-cdk/issues/1777)). It was the third hover-scheduled
  overlay and the only one spelling the concept differently, so a design system pinning hover cadence
  at the app root wrote `openDelay` twice and `delayDuration` once for one thing. Both the defaults
  key on `ForNavigationMenuDefaults` and the `[forNavigationMenu]` input take the shared name;
  `skipDelayDuration` is a different value and keeps its own. **Migration:** rename the key you pass
  to `provideForNavigationMenuDefaults` and the input you bind — mechanical, no behaviour change, no
  deprecated alias.

### Fixed

- **Listbox / Select / Time picker** — `data-highlighted` follows the pointer
  ([#1781](https://github.com/tutkli/forty-cdk/issues/1781),
  [#1784](https://github.com/tutkli/forty-cdk/issues/1784)). Only the keyboard moved it, so styling
  the documented attribute meant pairing it with a `:hover` rule — and then two options were
  decorated at once, the one under the cursor and the one the keyboard left behind. Hover now feeds
  the same single highlight, and what _follows_ means is per focus model. On a roving-tabindex
  listbox it moves the highlight only: DOM focus, the tab stop, the `Shift+Space` range anchor and
  `Enter` / `Space` activation all stay with the focused option, because an in-flow listbox must not
  pull focus out of whatever you put beside it. On the activedescendant paths — a virtualized
  listbox, Select, Time picker — it moves `aria-activedescendant` itself, so the highlight never
  disagrees with what `Enter` activates. The first arrow or typeahead move hands it back, and an
  option that becomes disabled or unmounts under a resting cursor returns it to the keyboard's
  option. Every scroll these primitives perform — `navigate`, the typeahead matches, the virtualized
  navigator's own scroll-into-view, the focus move onto the selected option when the surface opens —
  opens a suppression window, so a synthetic `pointermove` fired because the scroll slid a different
  option under a stationary cursor cannot hijack the keyboard's highlight. `[forComboboxOption]` and
  the menu family already behaved this way; `[forCalendarCell]` stays deliberately keyboard-only,
  its hover feeding `data-range-preview` instead. One side effect worth knowing: injecting
  `FOR_LISTBOX_CONTEXT` or `FOR_TIME_PICKER_CONTEXT` outside its own root now reports the prefixed
  dev-mode error the other split roots report.

## [0.23.0] - 2026-08-11

A release about what the library costs you at runtime and how much of it you have to look up. Every
trigger-anchored overlay now inherits one positioning block, so `side` and `align` are scope
defaults on all thirteen of them instead of three. The overlay machinery leaves the shared internal
chunk for `forty-cdk/core-overlay`, which takes 41 kB off every route that anchors nothing; the
published bundles drop their copy of the JSDoc; and a `Tab` inside a focus trap stops filtering the
whole subtree to read two elements out of it. `LiveAnnouncer` and `injectPrefersReducedMotion`
become importable. Four breaking changes, each of them a rename or a type: the declarative def layer
takes the `Table` segment, a menu radio group rests at `null` instead of `''`, `openMenu` becomes
`openOverlay` on the three primitives that contain no menu, and the positioning inputs read as
computeds.

### Added

- **Anchored overlays** — `side` and `align` are scope defaults on every trigger-anchored root
  ([#1726](https://github.com/tutkli/forty-cdk/issues/1726)). The ten shared floating-ui positioning
  inputs were hand-rolled per root, so ten of the thirteen could not scope-default their placement
  at all. Nine defaults interfaces gain the pair — `provideForSelectDefaults({ side: 'top', align: 'end' })`
  and its Combobox, Menu, Dropdown menu, Context menu, Menubar, Date picker, Date range picker and
  Time picker equivalents now resolve. A seed whose library fallback is derived is nullable, and
  `null` is how you spell _derive it_: `ForComboboxDefaults.align` keeps the writing-direction
  default (`'start'` LTR / `'end'` RTL) until you pin it, and `ForMenuDefaults.side` leaves
  `[forMenu]` at `'bottom'` and `[forMenuSub]` on the writing direction. Both date pickers gain the
  `arrowPadding` input the other anchored roots already had. `[menuPositioning]` still wins over
  `[side]` / `[align]` / `[sideOffset]` / `[alignOffset]` on the menu roots, and
  `fallbackAxisSideDirection` stays declared per menu root — no other anchored overlay exposes it.
- **Accessibility helpers** — `LiveAnnouncer` and `injectPrefersReducedMotion` are importable
  ([#1745](https://github.com/tutkli/forty-cdk/issues/1745)). Both shipped inside the internal
  `forty-cdk/core` tier, which a consumer has no supported way to reach; each is now published from
  the entry point that is its semantic home. `LiveAnnouncer` — polite / assertive announcements,
  their coalescing and region lifetime, the modal exemption, and a no-op server path — comes from
  `forty-cdk/visually-hidden`, beside the `ForVisuallyHidden` whose styles its two regions already
  use. `injectPrefersReducedMotion` — a reactive, SSR-safe `Signal<boolean>` frozen `false` on the
  server — comes from `forty-cdk/breakpoints`, beside `injectBreakpoints`. `injectMediaQuery` stays
  internal on purpose: the generic invites a second breakpoint registry beside the one that already
  ships, and publishing later is easy where unpublishing is not. Both are re-exports; no behaviour
  changes.

### Changed

- **Anchored overlays (breaking, types)** — the five positioning members are `Signal` computeds on
  the roots that used to declare them ([#1726](https://github.com/tutkli/forty-cdk/issues/1726)).
  Now that `side`, `align`, `sideOffset`, `alignOffset` and `collisionPadding` are inherited from a
  shared block that folds the input together with its scope default, they are `Signal<T>` rather
  than `InputSignal<T>` on the ten roots that hand-rolled them. Nothing moves on screen: a
  per-root drift guard pins every effective placement to the value 0.22.0 produced.
  **Migration:** template bindings and reads are unchanged — `[side]="'top'"` and `forSelect.side()`
  both keep working. Only code that names the type is affected, such as a queried root whose `side`
  you annotated as `InputSignal<FloatingSide>`.
- **Menu (breaking)** — `[forMenuRadioGroup]`'s `[(value)]` is `string | null` and rests at `null`
  ([#1725](https://github.com/tutkli/forty-cdk/issues/1725)). It was `model<string>('')`, so a
  `[forMenuRadioItem] value=""` — ordinary markup for the _None_ / _Any_ option of a sort-order or
  filter menu — matched the empty resting value and announced `aria-checked="true"` /
  `data-state="checked"` with nothing selected. `null` is now the nothing-selected sentinel,
  matching the four family members the convention already named (Tabs, Radio group, Menubar,
  Navigation menu), and `''` goes back to being a value like any other — the guard is an explicit
  `===`, so a genuine `''` keeps flowing. `ForMenuRadioGroupContext.value` widens with it;
  `isSelected` and `select` are unchanged. **Migration:** bind a `signal<string | null>(…)`; no
  deprecated alias ships.
- **Select / Time picker / Combobox (breaking, renames)** — the overlay transition is `openOverlay` /
  `closeOverlay`, not `openMenu` / `closeMenu`
  ([#1769](https://github.com/tutkli/forty-cdk/issues/1769)). The old pair named a menu on three
  primitives that contain none, on two public surfaces: `ForSelectOverlayFacade` (reached as
  `forSelect.overlay`) with its Time picker twin, and `ForComboboxContext`, which publishes the pair
  directly. `toggle` is unchanged and this is a rename and nothing else. The names are not `open` /
  `close` because Combobox publishes its `open` model on that same context, and taking `open` on the
  two primitives that can spell it would leave two names for one transition. **Migration:**
  `forSelect.overlay.openMenu(…)` → `forSelect.overlay.openOverlay(…)`, and the same on the Time
  picker facade and on `ForComboboxContext`. `ForMenuContext.openMenu` / `closeMenu` — Menu,
  Dropdown menu, Context menu, Menu sub, and the Menubar's menus — keep their names, which are
  correct there.
- **Table (breaking, renames)** — the declarative def layer carries the `Table` segment like every
  other piece in the entry point ([#1728](https://github.com/tutkli/forty-cdk/issues/1728)).
  `forty-cdk/table` shipped two vocabularies one word apart: `ng-template[forHeaderCell]` beside
  `[forTableHeaderCell]`, `ng-template[forDataCell]` beside `[forTableCell]`, `[forRowDef]` beside
  `[forTableRow]`. Both sets were exported, so an editor's auto-import offered both, and a consumer
  who reached for the wrong one got a directive that registers a cell handle where the body expected
  a template. Every other entry point carries the primitive segment on every piece
  (`ForComboboxOption`, `ForTreeItemToggle`), so `table` was the only place where the segment was
  optional and its presence changed meaning. The `Def` suffix is what now disambiguates the template
  from the piece it feeds. **Migration:** rename the eight selectors, their classes, and the four
  type-inference alias inputs; nothing else moves and no behaviour changes.

  | Old selector                | New selector                     | Old class                   | New class                        |
  | --------------------------- | -------------------------------- | --------------------------- | -------------------------------- |
  | `forColumnDef`              | `forTableColumnDef`              | `ForColumnDef`              | `ForTableColumnDef`              |
  | `forHeaderCell`             | `forTableHeaderCellDef`          | `ForHeaderCell`             | `ForTableHeaderCellDef`          |
  | `forDataCell`               | `forTableCellDef`                | `ForDataCell`               | `ForTableCellDef`                |
  | `forPlaceholderCell`        | `forTablePlaceholderCellDef`     | `ForPlaceholderCell`        | `ForTablePlaceholderCellDef`     |
  | `forPlaceholderCellDefault` | `forTablePlaceholderCellDefault` | `ForPlaceholderCellDefault` | `ForTablePlaceholderCellDefault` |
  | `forColumnDragPlaceholder`  | `forTableColumnDragPlaceholder`  | `ForColumnDragPlaceholder`  | `ForTableColumnDragPlaceholder`  |
  | `forRowDef`                 | `forTableRowDef`                 | `ForRowDef`                 | `ForTableRowDef`                 |
  | `forRowCell`                | `forTableRowCellDef`             | `ForRowCell`                | `ForTableRowCellDef`             |

  The exported template-context type follows its directive — `ForDataCellContext` becomes
  `ForTableCellDefContext` — and so do the four alias inputs that exist only to type `let-row`:
  `[forDataCellRow]` → `[forTableCellDefRow]`, `[forDataCellUnless]` → `[forTableCellDefUnless]`,
  `[forRowCellRow]` → `[forTableRowCellDefRow]`, `[forRowCellWhen]` → `[forTableRowCellDefWhen]`.

### Fixed

- **Menubar** — a programmatic `toggle()` on a bar menu no longer leaves a stale close reason behind
  ([#1768](https://github.com/tutkli/forty-cdk/issues/1768)). `MenubarMenuContext.toggle()` closed
  without recording one, so a `'tab'` reason surviving from an earlier close made `[forMenuContent]`
  skip its return focus. It records `'programmatic'` now, the way `MenuOverlay.toggle` always has.
  Reachable only by injecting `FOR_MENU_CONTEXT` inside a menubar and calling `toggle()` yourself —
  the bar's own triggers never took that path.

### Performance

- **Bundle** — the overlay and floating machinery leaves the shared internal chunk
  ([#1723](https://github.com/tutkli/forty-cdk/issues/1723)). `forty-cdk/core` ships as a single
  FESM and a FESM is the bundler's chunk-splitting unit, so a lazy route rendering nothing but a
  `[forSwitch]` still carried the positioning engine, `@floating-ui/dom` included. That family now
  lives in its own `forty-cdk/core-overlay` entry point, which only the overlay primitives import.
  Measured on a seven-lazy-route production build: the chunk every route shares drops from
  63.75 kB / 19.60 kB transfer to 22.49 kB / 7.47 kB, so a route that anchors nothing pays
  **41.26 kB / 12.13 kB less (−62%)**, while a route that does anchor pays 1.16 kB more transfer for
  the extra chunk boundary. Nothing you import changes: every `forty-cdk/<primitive>`,
  `forty-cdk/shared` and `forty-cdk/internationalized-date` specifier exports exactly what it did,
  and the blessed symbols that moved are still published from `forty-cdk/shared`.
- **Focus trap** — `Tab` at a trap's edges resolves two elements instead of filtering the whole
  subtree ([#1731](https://github.com/tutkli/forty-cdk/issues/1731)). The handler used to run the
  focusability filter over every candidate in order to read the first and last of them, and each
  candidate climbs the composed ancestor chain calling `getComputedStyle` at every level. It now
  scans in from both ends and stops at the first that qualifies: on a 50-row surface of tabbable
  controls, 2 `getComputedStyle` calls per keypress instead of 102. In a browser, on a dialog
  holding a 1000-row form — 10k elements, 3000 of them in the Tab order — a wrapping press goes from
  a median 17.1 ms to 4.7 ms. A surface whose candidates are rejected cheaply is unchanged, as
  expected: a `[forTable]` in `grid` mode, where the roving `tabindex="-1"` settles it before any
  style read, stays at ~4.3 ms.
- **Published bundles** — the FESM bundles ship without the library's own JSDoc
  ([#1733](https://github.com/tutkli/forty-cdk/issues/1733)). The documentation you read in your
  editor comes from the emitted `.d.ts`, which are byte-identical to 0.22.0's; the copy inside the
  JavaScript was weight in every install and every bundle a tree-shaker walks. `fesm2022/*.mjs`
  drops 61.9% (2.80 MB → 1.74 MB, with `forty-cdk-core.mjs` alone going 533 kB → 263 kB) and the
  built package 10.10 MB → 8.98 MB. `@__PURE__`-style annotations, legal notices and the
  `sourceMappingURL` pointers are kept, and every comment is replaced by the newlines it spanned, so
  each line keeps its number and the `.mjs.map` stay valid.

## [0.22.0] - 2026-08-09

A release about what the library tells you and where you reach it from. Every error and warning now
carries a stable `FORCDK-<AREA>-<NNN>` code with a `Cause` and a `Fix`, so a message is something you
can look up and assert on instead of a string that reads differently in each primitive. The context
tokens stop advertising the machinery a primitive coordinates itself with — `ForComboboxContext` went
from 77 members to 22 — so what a consumer can inject is what a consumer was meant to use. The two
range-field entry points fold into their bases, the floating positioners' CSS custom properties take
a `--for-floating-*` namespace, and `ForTree` finally keys expansion and selection by the node value
like `ForTable` does. Five breaking changes, all of them a find-and-replace or a type argument.

### Added

- **Stable error codes across every developer-facing message**
  ([#1721](https://github.com/tutkli/forty-cdk/issues/1721)). Every error and warning the library
  reports now carries a `FORCDK-<AREA>-<NNN>` code, plus a `Cause` and a `Fix` line where they add
  something — 129 codes across 48 areas, with one layout definition and nothing building a
  `[forty-cdk/…]` prefix by hand. The prefix is derived from the code's area, so the two can never
  disagree, and a shared check that runs on behalf of a primitive reports under that primitive
  (`FORCDK-CORE-007` prints `[forty-cdk/accordion]` when an accordion piece resolved no root). The
  codes are the stable handle: numbering is arbitrary and immutable, retiring a failure frees its
  number rather than renumbering the rest. Two consequences worth knowing: the `ng-template` caveat
  that is the actual cause of an orphan-context error shipped in 10 of ~55 resolvers and is now on
  all of them, and the four `[forTable]` context resolvers that used to emit two indistinguishable
  messages now name the token that failed. The 12 `console.warn` sites follow the same layout, so the
  console surface is not split in two.
- **Tree** — `ForTree<T = string>` keys expansion and selection by the node value
  ([#1738](https://github.com/tutkli/forty-cdk/issues/1738)). `expanded` named the same concept on
  `ForTree` and `ForTable` and carried two shapes — `readonly string[]` on a tree that was not
  generic at all, `readonly T[]` on the table — so a tree over object nodes had to maintain a second
  identity vocabulary of string keys. `ForTree` now takes the type parameter: `value` / `expanded`
  are `model<readonly T[]>`, `selected` is `Signal<T | null>`, `descendantsOf` is
  `input<(value: T) => readonly T[]>`, and `T` is inferred from `[(value)]` / `[(expanded)]`. It
  ships with the `compareWith` input the selection contract mandates (`(a: T, b: T) => boolean`,
  defaulting to `===` and mirrored on `ForTreeContext`), routing every identity question through it —
  selection and expansion membership, the cascade tri-state, the range anchor, the visible-node fold
  and the drag resolver's comparisons — because a generic parameter without a comparator would
  resolve object nodes by reference and report a fully-checked subtree as unchecked. The `= string`
  defaults keep every existing tree compiling and behaving as before, and the string case keeps its
  old complexity through a hashed fast path. One requirement to know when you leave `string`:
  `[forTreeNodeDrag]` has no input carrying `T` except `[canDrop]`, so a non-string tree that omits
  it leaves the directive at the `string` default and `(nodeDrop)` reports the wrong event type — a
  `() => true` veto is enough, its only job is to carry the inference.

### Changed

- **Date field / Time field (breaking, import specifiers)** — the `forty-cdk/date-range-field` and
  `forty-cdk/time-range-field` entry points are folded into their bases
  ([#1716](https://github.com/tutkli/forty-cdk/issues/1716)). Both specifiers stop resolving; all 16
  symbols of each — `ForDateRangeField`, `ForDateRangeFieldEndpoint`, `FOR_DATE_RANGE_FIELD_CONTEXT`,
  `provideForDateRangeFieldDefaults` and their time-field twins among them — are now exported from
  `forty-cdk/date-field` and `forty-cdk/time-field`. Nothing is renamed and no signature moves: a
  range field is a variant of its base the way `ForDateRangePicker` is a variant of `ForDatePicker`,
  and it never imported anything from the base, so it never earned an entry point of its own. Their
  error prefixes follow the entry point too, so a range field now reports `[forty-cdk/date-field]` /
  `[forty-cdk/time-field]`. **Migration:** rewrite the two import specifiers; the symbol names and
  everything you bind to them are unchanged.
- **Floating positioners (breaking, consumer CSS)** — the six CSS custom properties the shared
  `core/floating` positioners publish are namespaced under a `--for-floating-*` family
  ([#1507](https://github.com/tutkli/forty-cdk/issues/1507)). `--for-anchor-width`,
  `--for-anchor-height`, `--for-available-width`, `--for-available-height`,
  `--for-content-transform-origin` and `--for-arrow-offset` become `--for-floating-anchor-width`,
  `--for-floating-anchor-height`, `--for-floating-available-width`,
  `--for-floating-available-height`, `--for-floating-content-transform-origin` and
  `--for-floating-arrow-offset`. They were the library's only `--for-*` properties without a
  namespace segment, which the naming rule adopted in
  [#1400](https://github.com/tutkli/forty-cdk/issues/1400) makes mandatory, and the segment after
  `--for-` followed no rule of its own: `anchor-*` named the measured element, `content-*` the
  styled one, `available-*` neither. A `<primitive>` segment is not available to them — the
  positioners write on behalf of whichever of eleven primitives mounted the surface — so they take
  the family name of the machinery that computes them. Nothing about the values, the direction, or
  the cleared / retained lifecycle changes; only the names do.
  **Migration:** rewrite every `var(--for-…)` read and every `--for-arrow-offset` declaration in
  your stylesheets. A find-and-replace of the four stems — `--for-anchor-`, `--for-available-`,
  `--for-content-transform-origin`, `--for-arrow-offset` — to their `--for-floating-` forms covers
  it. **No aliases ship**, and an unmigrated `var(--for-available-height)` resolves to nothing
  rather than erroring, so a surface silently loses its `max-height` instead of failing loudly —
  grep before upgrading. Affects every primitive with floating content: Combobox, Context menu,
  Date picker, Dropdown menu, Hover card, Menu, Menubar, Popover, Select, Time picker and Tooltip.

- **Errors and warnings (breaking, message text)** — every message changed shape to carry its code,
  and two prefixes were corrected ([#1721](https://github.com/tutkli/forty-cdk/issues/1721)).
  `[forty-cdk/toggle-group]` becomes `[forty-cdk/toggle]`, which is the entry point that exists, and
  the date adapter's split `[forty-cdk/calendar]` / `[forty-cdk/date-adapter]` — one file, one
  concern, neither of them an entry point — now reports under the entry point the caller belongs to,
  so a `forty-cdk/date-field` consumer missing an adapter reads `[forty-cdk/date-field]`.
  **Migration:** only a consumer asserting on message text is affected; match on the
  `FORCDK-<AREA>-<NNN>` code instead, which is what it is there for. Dev/production gating is
  unchanged — an orphan context still throws unconditionally, pure assertions stay behind
  `isDevMode()`, `fortyWarn` is dev-only.
- **Combobox / Select / Carousel / Table / Avatar contexts (breaking)** — a `For<X>Context` now lists
  only the signals a consumer reads and the commands a consumer invokes
  ([#1722](https://github.com/tutkli/forty-cdk/issues/1722)). The
  [#1399](https://github.com/tutkli/forty-cdk/issues/1399) split was stated as a naming pattern, so
  it caught only the members whose identifiers matched it and `ForComboboxContext` shipped 77 members
  to describe a widget with a handful of consumer-facing ones. The default is inverted: every member
  whose sole caller is a piece of the same primitive moves to an unexported internal context and goes
  private on the root. **Combobox 77 → 22** (positioning mirrors, ARIA ids, element slots, label
  caches, navigation cursors, the outside-interaction forwarders), **Select 51 → 16** (positioning
  mirrors, the APG range-selection and typeahead handlers, the virtualized activedescendant model),
  **Carousel 26 → 18** (roving tabindex, DOM-order lookups, viewport id, positional labels), **Table
  26 → 13** (the 2D roving grid model and the ARIA index arithmetic), and **Avatar** loses
  `reportStatus`, whose own JSDoc said consumers should not call it. Root inputs and outputs are
  untouched — only the context surface narrowed — and a published surface is now capped at 25
  members by a build gate that can only ever drain its exception list. **Migration:** a consumer
  injecting `FOR_COMBOBOX_CONTEXT`, `FOR_SELECT_CONTEXT`, `FOR_CAROUSEL_CONTEXT`,
  `FOR_TABLE_CONTEXT` or `FOR_AVATAR_CONTEXT` to reach a moved member — or calling one off an
  `exportAs` template reference — no longer compiles; drive the primitive through its inputs and
  outputs. As a side effect every `[forTable]` and avatar piece now checks its root in dev mode, so a
  piece mounted outside its root reports a prefixed error instead of failing further downstream.
- **Tree contracts (breaking, type argument)** — reading `FOR_TREE_CONTEXT` without a type argument
  now yields `unknown` node values ([#1738](https://github.com/tutkli/forty-cdk/issues/1738)). The
  same holds for every other generic contract the barrel exports — `ForTreeItemHandle`,
  `ForTreeVisibleNode`, `ForTreeContainerContext`, `ForTreeItemContext` — and for
  `ForTreeNodeDragContext.dropIndicator`; `ForTreeContext` additionally gains a `compareWith` member.
  **Migration:** pass the node value type where you inject the context
  (`inject<ForTreeContext<string>>(FOR_TREE_CONTEXT)` restores the old shape exactly). Every other
  public signature is source-compatible thanks to the `= string` defaults on `ForTreeDragDropEvent`,
  `ForTreeDropIndicator`, `ForTreeNodeDrag`, `moveTreeNode` and `expandToReveal`.

## [0.21.1] - 2026-08-07

A bugfix release about pressing, holding and letting go. A touch or pen press that reports a non-zero
`button` no longer dies on a guard written for a mouse, in the six gestures that still applied it bare. The
two virtualized reorder coordinators stop retaining a row for a press that never became a drag, and stop
retaining it on surfaces where nothing else in the stack agrees a gesture is happening. A keyboard lift on a
windowed list finally reflects `data-dragging`, a last-row `End` jump keeps the viewport it jumped to, the
default drag preview stops duplicating the source's `id`s into the document, `[stackShift]` re-measures when
a toast grows on its own, and a click on a `[forField]` label reaches the first editable segment instead of
dead-ending on a `role="group"` host. No API changes, nothing to migrate.

### Fixed

- **Tree / Pane resizer / Slider / Scroll area / Table.** A non-mouse press that reports a non-zero `button`
  no longer refuses the gesture outright ([#1699](https://github.com/tutkli/forty-cdk/issues/1699),
  [#1708](https://github.com/tutkli/forty-cdk/issues/1708)). The primary-button rule only means anything for
  a mouse — a touch or pen press whose engine reports `button: 2` is an ordinary press — and six gestures
  still applied it unqualified: `[forTreeNodeDrag]`, `[forPaneResizer]`, `[forTableColumnResizer]`,
  `[forSlider]`'s track press and both `[forScrollArea]` track and thumb presses. All six now guard
  `pointerType === 'mouse' && button !== 0`, matching the eleven siblings that already did, so `grep`ping the
  bare rule across the library returns nothing. For `[forTreeNodeDrag]` the refusal was the end of the whole
  gesture — no lift, no preview, no drop indicator, no `nodeDrop` — since it owns its session outright. The
  `[forScrollAreaScrollbar]` README's hand-rolled track-press recipe carried the same defect and is corrected
  too.
- **Virtual reorder / Table.** An ordinary click on a row no longer pins it into the rendered window forever
  ([#1695](https://github.com/tutkli/forty-cdk/issues/1695)). Both virtualized reorder coordinators wrote
  their lifted-row pin on `pointerdown` but cleared it only from the commit / cancel callbacks, which fire
  for an _armed_ session — so a press that never crossed `armThreshold` left one off-window row mounted,
  focusable and inside `[forDropList]`'s registered `items()` for the rest of the page's life. The pin now
  shares the armed session's lifecycle: it is written on lift, not on press. The same write also clobbered
  the pin a live _keyboard_ lift had set, stranding that gesture with its row recycled away; both
  coordinators now run the `'idle' | 'keyboard' | 'pointer'` state machine `[forListboxReorder]` and
  `[forTreeNodeDrag]` already carried, so a press is refused while a keyboard lift is live, a lift key is
  ignored during a pointer drag, and each channel releases only the pin it owns.
- **Virtual reorder / Table.** A pointer press is refused on a disabled list, on a secondary mouse button and
  on a disabled drag handle, instead of pinning a row for the duration of the press
  ([#1697](https://github.com/tutkli/forty-cdk/issues/1697)). Both coordinators resolved the press through a
  `canStart` that applied only a hit test, so they retained a row on exactly the surfaces where nothing else
  in the stack agrees a gesture is happening — `[forDraggable]` refuses all three, so no `data-dragging`,
  preview, placeholder, auto-scroll or drop ever appeared. They now apply the guard set their siblings apply
  at the same seam. One documented consequence in `[forTableRowReorder]`: a press on a row carrying no
  registered draggable is now refused rather than tracked.
- **Drag & drop / Virtual reorder / Table.** A keyboard lift on a windowed list reflects `data-dragging`
  ([#1693](https://github.com/tutkli/forty-cdk/issues/1693)). The keyboard-drag mediator intercepts the lift
  key in the capture phase, so `[forDraggable]`'s own handler never ran and the drop list never learned a
  lift had happened — the attribute the README promises was absent on the lifted row _and_ on the list host,
  for every `[forVirtualReorder]` lift and for `[forTableRowReorder]`'s virtualized branch only, which made
  one primitive behave two ways depending on whether the table was windowed. The coordinators now mark the
  lift on the list through a dedicated seam that leaves the list's own lift state untouched, so nothing on
  the `lift` / `moveLifted` / `drop` / `cancel` path moves, and the mark clears on drop, `Escape`, focus
  leave and destroy.
- **Drag & drop.** The default drag preview no longer duplicates the source's `id`s into the document
  ([#1691](https://github.com/tutkli/forty-cdk/issues/1691)). The preview is a deep clone that lives in
  `document.body` for the whole gesture, and it carried every attribute except `data-testid` — so mid-drag
  the document held two nodes for each `id` in the dragged subtree and `getElementById` was ambiguous,
  whatever `aria-hidden` said. `id` is now stripped from the clone root and every descendant carrying one.
  The clone still answers the source's attribute selectors by design; `data-for-drag-preview` remains the
  supported way to exclude it from a query, and the README and JSDoc now say so.
- **Table.** A keyboard reorder lift on the last rendered row keeps the viewport an `End` jump moved it to
  ([#1704](https://github.com/tutkli/forty-cdk/issues/1704)). The focus restore added in 0.21.0 called
  `focus()` plainly, and because the retained row keeps rendering at its original offset, that call scrolled
  the viewport straight back off the destination — the gesture survived the jump, the scroll position did
  not. The restore now passes `preventScroll`.
- **Toast.** `[stackShift]`'s FLIP baseline is dropped when a row reflows on its own
  ([#1684](https://github.com/tutkli/forty-cdk/issues/1684)). The baseline is measured during the previous
  mutation of the row set, so a row that changed height between mutations — the `ForToastRef.update()` flow
  the API's own JSDoc promotes — left the map pointing at a spot the rows had already left, and the next add
  or remove glided them from there. A `ResizeObserver` on the viewport host now invalidates it, discriminated
  by delivery order so a mutation's own pass is never mistaken for an independent reflow: no measuring in the
  handler, and nothing observed at all while `[stackShift]` is unset. This closes the limit 0.21.0 shipped
  documented; the three residual cases are named in the JSDoc and each self-corrects on the pass after it.
- **Field.** A `[forLabel]` click inside a `[forField]` reaches the control's focus target instead of
  dead-ending on a non-focusable host ([#1683](https://github.com/tutkli/forty-cdk/issues/1683)). The field
  focused whatever element the control nominated for `aria-*` and `id`, which for a composite is its
  `role="group"` host — so a label click did nothing on `[forDateField]`, `[forTimeField]`,
  `[forDateRangeField]` and `[forTimeRangeField]`, and landed on the group rather than the checked item or
  the first thumb on `[forListbox]`, `[forRadioGroup]`, `[forSlider]` and `[forToggleGroup]`. Control handles
  now carry an optional focus hook, which the field prefers over the association target and which every
  `FormValueControl.focus` implementor supplies for free; where the two coincide — select, combobox, date
  picker, time picker, OTP input — nothing moves. A native `<label forLabel>` is forwarded by the directive
  only when the browser will not do it itself, so nothing double-activates, and a label click on a disabled
  control is a no-op rather than a `focus()` call on an unfocusable element.

## [0.21.0] - 2026-08-05

The release where a keyboard reorder survives the window it is standing on. Lifting a row and pressing
`End` recycled the rendered window underneath the gesture: the lifted row's own DOM node was detached to
re-index it, focus fell to `<body>`, and the lift was announced as cancelled for something the user never
did. The renderer no longer detaches a row it is keeping, three coordinators hold the lift across a jump,
all four agree on what a `focusout` with no destination means, and a press on an `<svg>` icon inside a drag
handle starts the drag instead of failing an `instanceof` one interface too narrow. Above that, two
structural cleanups move imports rather than behaviour: `forty-cdk/virtualization` stops statically
importing two other primitives, which takes the module graph behind a plain `injectVirtualizer` from 462 KB
to 150 KB, and the eight roots that split their coordination surface in two go back to providing one token —
now with a dev-mode error when a consumer provides it wrong, instead of a `TypeError` from library code.
Toast's surviving rows finally have something to animate.

### Added

- **Toast.** `[stackShift]` on `[forToastViewport]` opts into a FLIP glide for the rows a mount or unmount
  pushes around ([#1680](https://github.com/tutkli/forty-cdk/issues/1680)). `animateEnter` / `animateLeave`
  only ever covered the row that appears or disappears; its siblings reflowed to their new spot in a single
  frame with no property of their own for CSS to transition. The input takes
  `ForToastStackShift | number | null` — a bare number being shorthand for `{ duration }` with `linear`
  easing — and reads its default from the new `ForToastDefaults.stackShift` key, so a design system declares
  the motion once per scope and `[stackShift]="0"` opts a single viewport back out. There is no motion unless
  asked for: an unset viewport keeps today's synchronous reflow. The glide drives the individual `translate`
  property, never `transform` — `transform` is the consumer's by this primitive's own documentation (the
  swipe recipe writes it, the exit-animation example keyframes it), and the browser applies `translate`
  first, so the two compose instead of the glide suppressing them. `prefers-reduced-motion: reduce` skips the
  glide while keeping the position map fresh, so the first shift after the preference flips off is measured
  from the right baseline; an easing the platform rejects warns once per viewport in dev mode rather than
  throwing out of the observer callback. Known limit: a row that reflows on its own — text swapped by
  `ForToastRef.update()`, a late font — is measured from the previous mutation's baseline
  ([#1684](https://github.com/tutkli/forty-cdk/issues/1684)).
- **Split-context roots.** Providing `FOR_<PRIMITIVE>_CONTEXT` with a value that is not the root is now a
  prefixed dev-mode error naming the provider shape to write
  ([#1669](https://github.com/tutkli/forty-cdk/issues/1669)). Nothing checked that cast: a consumer whose
  providers satisfied the public interface typechecked, resolved, and then failed inside the first piece to
  reach the registration protocol — a bare `TypeError`, no `[forty-cdk/<entry>]` prefix, and a stack pointing
  at a library file for a mistake made in consumer providers. Each root's internal resolver now probes the
  resolved value and throws the library's own error, naming
  `{ provide: FOR_<X>_CONTEXT, useExisting: MyRoot }` — which is also the precondition of the migration
  below. `[forSelectTrigger]` and `[forComboboxTrigger]` guard their explicit-root binding from the same call
  site, a widening that was unchecked before the collapse, and a nullish explicit reference now reports the
  orphan error instead of being handed back. A production build probes nothing.

### Changed

- **Virtualization (breaking)** — `[forTableVirtualized]` and `[forVirtualReorder]` moved out of
  `forty-cdk/virtualization` into two new entry points,
  **`forty-cdk/table-virtualization`** and **`forty-cdk/virtual-reorder`**
  ([#1589](https://github.com/tutkli/forty-cdk/issues/1589)). `forty-cdk/virtualization` exists to isolate
  `@tanstack/virtual-core`, but it also statically imported `forty-cdk/table` (for the table adapter's
  context) and `forty-cdk/drag-drop` (for the reorder adapter's drop list) — so a consumer who wanted
  nothing but `injectVirtualizer` for a plain list got an entry point whose FESM top-level-imported two
  other primitives. That is a code-splitting problem rather than a tree-shaking one: a static import edge
  between two entry points is what merges their chunks, which is the whole reason the library ships
  per-primitive entry points at all. Measured on the built package, the module graph reachable from an
  `injectVirtualizer`-only import drops from 462 KB to 150 KB, with the table and drag-drop bundles gone
  from it entirely. Each adapter got its own entry rather than sharing one, because a single
  `forty-cdk/table-virtualization` holding the list-reorder directive would have pulled the table into
  every windowed-list bundle and left the entry point's name describing the wrong thing.
  **Migration:** re-point the imports — `ForTableVirtualized` now comes from
  `'forty-cdk/table-virtualization'`, and `ForVirtualReorder` / `ForVirtualReorderEvent` from
  `'forty-cdk/virtual-reorder'`; both previously came from `'forty-cdk/virtualization'`.
  `injectVirtualizer`, `injectInfiniteScroll`, `[forVirtualViewport]` and `*forVirtualFor` stay
  where they are, and no API shape, input, output or emitted attribute changed. The two directives'
  orphan `Error` messages now carry their new entry point's prefix
  (`[forty-cdk/table-virtualization]` / `[forty-cdk/virtual-reorder]`).
- **Split-context roots (breaking)** — `provideForAccordion`, `provideForCarousel`,
  `provideForCombobox`, `provideForNavigationMenu`, `provideForRadioGroup`, `provideForSelect`,
  `provideForTabs` and `provideForToast` are removed
  ([#1593](https://github.com/tutkli/forty-cdk/issues/1593)). Eight of the nine roots that split their
  coordination surface in two provided their internal registration token as
  `{ provide: <PRIMITIVE>_CONTEXT, useExisting: root }` — the **same object** the public
  `FOR_<PRIMITIVE>_CONTEXT` already aliased — so the second token only re-typed a reference DI was
  already returning. The registration protocol stays exactly as private as it was: it lives on an
  unexported `<Primitive>Context` interface that `inject<Primitive>Context` reads the public token at,
  and each root's members stay TS-`private` (or carry the narrow public type, as `ForSelect.overlay`
  does), so nothing new reaches the emitted `.d.ts`. What goes away is the machinery the second token
  forced: a provider helper per root, the positive wrapper spec guarding it, and its roster line.
  **Migration:** replace the helper with the one-line re-provide every unsplit root already uses —
  `providers: [{ provide: FOR_SELECT_CONTEXT, useExisting: MySelect }]` in place of
  `providers: provideForSelect(MySelect)`, and likewise for the other seven. `provideForTable` is
  **not** affected: Table's protocol crosses an entry-point boundary and is aliased to a separate
  `TableRegistry` provider its own constructor injects, so a hand-written list still cannot wrap it.
  `provideForTableDefRegistry` and every `provideFor<Primitive>Defaults` helper are untouched, and no
  role, ARIA attribute, `data-state` or input / output changed.

### Fixed

- **Virtualization / Table.** A keyboard reorder lift survives a window jump — `End`, `Home`, `PageUp` and
  `PageDown` no longer lose the gesture when they carry the rendered window past the lifted row
  ([#1666](https://github.com/tutkli/forty-cdk/issues/1666),
  [#1671](https://github.com/tutkli/forty-cdk/issues/1671)). Two independent mechanisms were destroying it.
  In `*forVirtualFor`, the surviving views were re-indexed **before** the departed ones were removed, so a
  survivor reached its new position through `ViewContainerRef.move` — a detach and re-insert, which blurs the
  node; the removal now happens first, and because both the window and the container are ascending by index,
  no survivor ever needs moving. That also takes the churn out of ordinary scrolling, where a one-item window
  shift used to detach and re-insert every surviving row and silently blur a focused one in any windowed
  list, reorder or not. In `[forTableRowReorder]`, Angular's reconciler takes that same path only for the
  live tail wanted at the new head, so a lift on the **last** rendered row died on a downward jump while a
  mid-window lift survived and an upward jump was already safe; the coordinator now captures the element
  focused at lift and re-asserts it whenever the rendered-row set changes while focus has fallen outside the
  rowgroup. That restore covers a lift started from a focusable non-HTML element too — an
  `<svg tabindex="0">` control inside a cell, which a narrower reading dropped to the row host and its `-1`
  grid tab stop ([#1679](https://github.com/tutkli/forty-cdk/issues/1679)).
- **Keyboard reorder.** A focus change that never left the widget no longer cancels the gesture, so a
  consumer re-render mid-lift stops announcing `movement cancelled` for something the user never did
  ([#1673](https://github.com/tutkli/forty-cdk/issues/1673)). The keyboard-drag mediator handed each
  coordinator the raw `focusout` and left "where did focus go?" to be re-answered per call site — four
  coordinators, three different answers. The resolution moves into the mediator, and `[forListboxReorder]`,
  `[forTreeNodeDrag]`, `[forTableRowReorder]` and `[forVirtualReorder]` now agree on three channels: a
  destination inside the host keeps the lift, a destination outside cancels immediately, and a `focusout`
  reporting no destination at all is deferred one microtask and decided against `document.activeElement`.
  `[forVirtualReorder]` had the loosest of the four — it compared `event.target` against the lifted host and
  never read `relatedTarget`, so focus moving to another element **inside the same viewport** cancelled the
  gesture there and nowhere else.
- **Tree / Virtualization / Table.** A pointer press that lands on an `<svg>` icon inside a drag handle
  starts the drag ([#1677](https://github.com/tutkli/forty-cdk/issues/1677)). The three reorder coordinators
  disagreed on what a grab target is: `[forVirtualReorder]` and `[forTableRowReorder]` narrowed to
  `HTMLElement`, so a press on an SVG child — the shape a handle icon usually takes — failed the check and
  never pinned the row, while `[forTreeNodeDrag]` reached the same value through an
  `event.target as HTMLElement` cast that only happened to work. All three now read it as `Element`, which is
  what `closest()` and the tree's element-keyed host map need, and `isInsideGrabArea` widens to `Node` since
  it only calls `contains`. The keyboard path keeps its own `Node` narrowing — it compares by identity and
  containment, where `Node` is already the sound minimum rather than a third reading of the same value.

## [0.20.0] - 2026-08-04

The release where the server render stops lying. Three primitives derived ARIA from a registration that
only happened in the browser, so Angular Universal served a tree item at position `0` of `0`, a navigation
menu trigger controlling `""`, and a grid claiming a thousand rows and no columns — values WAI-ARIA does
not define, on the document a screen reader reaches first. Registration is synchronous now, unknown totals
report the `-1` the spec reserves for them, and the two navigation-menu pieces that measure geometry are
gated on the browser rather than on a registry that happened to be empty. A consumer's static `id` on a
fieldset legend survives instead of being clobbered, and the emitted declarations are typechecked in the
build, which is how `forty-cdk-avatar.d.ts` stopped failing to compile. Underneath, mounting a
2000-row grid went from 8.2 s to 0.77 s: the cost was never the collection, it was one signal every cell
in the table transitively depended on.

### Added

- **Menu family.** `fallbackAxisSideDirection` now reads its default from each root's own defaults
  provider ([#1659](https://github.com/tutkli/forty-cdk/issues/1659)), so a design system declares its
  narrow-viewport degradation policy once for the whole app instead of repeating a binding on every call
  site. The key joins `ForMenuDefaults`, `ForDropdownMenuDefaults`, `ForContextMenuDefaults` and
  `ForMenubarDefaults`, and is read by `[forMenu]`, `[forMenuSub]`, `[forDropdownMenu]`,
  `[forContextMenu]` and `[forMenubarTrigger]`. A per-instance binding still wins over the scope default,
  exactly as `sideOffset` behaves, and the library fallback stays `'none'` — a consumer calling neither
  the provider nor the input observes unchanged positioning. The menubar's multiplexed context reads it
  too, so a scope override is in force on the surface the bar renders before any trigger opens.
- **Fieldset.** A dev-mode warning when two `[forFieldsetLegend]` pieces are registered under one
  `[forFieldset]` ([#1654](https://github.com/tutkli/forty-cdk/issues/1654)). `legendId` is one id, not an
  id list, so the last registration owns it and the group is named by that legend; before this release two
  legends merely shared a generated id, and now they compete over which consumer id names the group, which
  is worth reporting. The check reads the settled count, so a structural swap that mounts the replacement
  before destroying the outgoing legend is not a duplicate and does not warn.

### Changed

- **BREAKING — `[forToastViewport]`'s `[label]` is now `[ariaLabel]`**
  ([#1598](https://github.com/tutkli/forty-cdk/issues/1598)). It was the library's last un-migrated
  accessible name: a non-uniform input name carrying a hardcoded English literal. The input defaults to
  the new `ForToastDefaults.viewportAriaLabel` (fallback `'Notifications'`), so the name is localizable
  per scope, a static `aria-label` still wins, and `[ariaLabel]="null"` still drops the attribute.
  Migration: `[label]="x"` → `[ariaLabel]="x"`.
- **BREAKING — `ForToastDefaults` is the resolved shape; `provideForToastDefaults` takes the partial**
  ([#1627](https://github.com/tutkli/forty-cdk/issues/1627)). Its keys were all-optional while the
  fallback it described was typed with a module-private interface no consumer could name. The two are
  folded into one, following the other 38 defaults providers: `ForToastDefaults` has required keys and
  `provideForToastDefaults(defaults: Partial<ForToastDefaults> = {})` takes the partial. Call sites are
  unaffected — `provideForToastDefaults({ duration: 4000 })` still typechecks, and
  `inject(FOR_TOAST_DEFAULTS)` still returns a fully-populated value. What breaks is annotating a partial
  literal as `ForToastDefaults`.
- **BREAKING — `[forComboboxStatus]` and `[forComboboxEmpty]` emit `role="status"` and nothing else**
  ([#1626](https://github.com/tutkli/forty-cdk/issues/1626)). Both declared their live-region semantics
  twice: a static `role` beside the `aria-live` / `aria-atomic` values that role already implies. What a
  screen reader does is unchanged ([ARIA 1.2 §status](https://www.w3.org/TR/wai-aria-1.2/#status)), but
  CSS or tests selecting these hosts by `[aria-live]` / `[aria-atomic]` stop matching. The role is the
  surviving channel here because `[forComboboxEmpty]` self-hides and comes back with its message already
  in the DOM — an insertion into the accessibility tree, which is what a live role is read reliably on.
- **BREAKING — a `LiveAnnouncer` region no longer carries a `role`**
  ([#1598](https://github.com/tutkli/forty-cdk/issues/1598)). The same doubling, resolved the opposite
  way: these regions are anonymous off-screen text sinks rather than a status or alert landmark a user
  should be able to navigate to, and they are inserted empty and only ever have their text rewritten, so
  the role bought them nothing. `aria-live` + `aria-atomic` stay — the pair states `aria-atomic` outright
  instead of leaving it to an implicit role mapping. A selector matching `[role="status"]` or
  `[role="alert"]` on an announcer region stops matching; `[aria-live]` still does.
- **BREAKING — a table def handle's `host` is a `Node`**
  ([#1562](https://github.com/tutkli/forty-cdk/issues/1562)). `[forColumnDef]` on an `<ng-container>`
  anchors at a comment node, so the handles `ForTableDefRegistry` registers claimed an element they never
  had. The parameters are widened, so every existing call site is unaffected; a consumer who implements or
  wraps that registry and reads element APIs off `handle.host` now narrows it themselves.
- **BREAKING — `aria-colcount` / `aria-rowcount` report `-1` when no channel knows the total**
  ([#1640](https://github.com/tutkli/forty-cdk/issues/1640),
  [#1648](https://github.com/tutkli/forty-cdk/issues/1648)). See the Fixed entry below for what this
  repairs; the part to migrate is that a grid whose count is genuinely unresolved now advertises the
  sentinel instead of `0`. An explicit `[rowCount]` / `[colCount]` is still emitted verbatim, including
  `0`, and an empty non-virtualized grid still counts its own rendered rows.
- **BREAKING — `[forNavigationMenuTrigger]` omits `aria-controls` when it cannot resolve one**
  ([#1636](https://github.com/tutkli/forty-cdk/issues/1636)). It emitted `aria-controls=""` — a malformed
  ID reference rather than an absent one, and the last fallback of its kind in the library. A selector
  matching `[aria-controls]` on a trigger whose panel is not mounted stops matching.

### Fixed

- **Tree (SSR).** `[forTreeItem]` served `aria-posinset="0"` / `aria-setsize="0"` on every item in a
  server render ([#1639](https://github.com/tutkli/forty-cdk/issues/1639)). Both derived from a
  registration scheduled with `afterNextRender`, a hook that never fires under `ngServerMode`, and ARIA
  defines neither value — `aria-posinset` must be ≥ 1 and an unknown total is `-1`. Registration is
  synchronous now, so both resolve in the creation pass, and the tab stop the same registration decides
  resolves with them.
- **Navigation menu (SSR).** `[forNavigationMenuTrigger]` shipped `aria-controls=""` and
  `[forNavigationMenuContent]` shipped no `aria-labelledby` at all in a server render
  ([#1636](https://github.com/tutkli/forty-cdk/issues/1636)) — the same deferred registration, so the
  pairing lookups iterated empty registries and the pre-hydration document reached assistive tech
  unpaired. Both register synchronously now. Resolving them server-side also exposed two geometry reads
  in `[forNavigationMenuIndicator]` and `[forNavigationMenuViewport]` that would have thrown on Angular
  Universal, where the platform DOM implements no layout API; both are gated on the browser rather than on
  a registry that happened to be empty.
- **Table.** A grid with an unresolved window advertised `aria-colcount="0"`
  ([#1640](https://github.com/tutkli/forty-cdk/issues/1640),
  [#1648](https://github.com/tutkli/forty-cdk/issues/1648)) — a grid claiming a thousand rows and no
  columns, which is a contradiction rather than a count. Both channels now report the `-1` ARIA reserves
  for a total the author cannot determine, the row channel only where the grid is actually windowed: an
  empty non-virtualized grid's rendered rows _are_ all its rows, so a header row with zero data rows
  reports `1`, not the sentinel.
- **Fieldset.** A consumer's static `id` on `[forFieldsetLegend]` was clobbered by the generated one on
  the first host-binding pass, so every external reference to it resolved to nothing
  ([#1654](https://github.com/tutkli/forty-cdk/issues/1654)) — on the piece most likely to be referenced
  from outside the primitive, since it is a label. The legend now adopts a static id through the
  fieldset's context, and the group's `aria-labelledby` follows it with no second change.
- **Emitted declarations.** `forty-cdk-avatar.d.ts` did not compile
  ([#1630](https://github.com/tutkli/forty-cdk/issues/1630)): `ForAvatar.reportStatus` was tagged
  `@internal` while the `ForAvatarContext.reportStatus` it implements was not, so `stripInternal` deleted
  the member and left the class failing its own `implements` clause with `TS2420`. Any consumer compiling
  with `skipLibCheck: false` saw it. The tag is gone — the context published the member either way — and
  the build now typechecks every emitted declaration under `strict` with `skipLibCheck: false`, resolving
  them through the published `exports` map, so this class of break cannot ship again.

### Performance

- **Table / roving tabindex.** Mounting a non-virtualized 2000-row × 10-column `[forTable]` in `grid`
  mode goes from **8227 ms to 765 ms** (10.8×), and the curve across 500 / 1000 / 2000 rows from 8.4× to
  3.24× per 4× row count — linear ([#1584](https://github.com/tutkli/forty-cdk/issues/1584)). The cost was
  not the collection, which sorts once per mount and totals 1.0%: it was `[forTable]`'s first-enabled-cell
  derivation reading _every_ row's cells, making all 20 000 cell bindings transitive consumers of each
  row's registration. It short-circuits at the first row that answers. The second half is library-wide —
  `RovingTabindex`'s reconciling `linkedSignal` read the item list even with no active item, where the
  computation returns null whatever the list holds, so every item in a roving group was a consumer of the
  whole list. Any roving primitive whose item list is a fold over per-child registries had that shape
  latent in it. `Collection.indexOfHost` / `findByHost` are O(1) now, served by a lazily built index map.

## [0.19.0] - 2026-08-02

A hardening release for the overlay core. Focus and dismissal now answer every question against the
composed tree, so an overlay that contains a web component — or lives inside one — traps `Tab` at its own
edges, keeps a press on a shadow-nested control from dismissing it, and returns focus to the trigger
rather than to `<body>`; the walk that resolves all of it was measured and pre-filtered, so a dialog over
a 10k-element table pays roughly half of what it did. Underneath, three habits the library had outgrown
are retired: a label cache that a long-lived remote-search combobox never stopped filling, an exception
used as control flow for an unwritten input, and `effect()` used as a validation channel — an assertion
now fires at its point of use, on the interaction it degrades. And where a diagnosis is all the library
can offer, it now offers one: two dev-mode warnings name the overlay left mounted while closed and the
focus trap left active on destroy.

### Added

- **Overlays.** A dev-mode warning for a content surface still mounted, while closed, after its first
  render ([#1591](https://github.com/tutkli/forty-cdk/issues/1591)). Forgetting the `@if` breaks nothing
  visible — the surface renders permanently, `data-state="closed"` lands on a visible element, the ARIA
  stays internally consistent — so it reads as a CSS bug, and the consumer concludes the animation support
  is broken because `animate.enter` / `animate.leave` never fire on a node that never unmounts. Adopted by
  the nine trigger-anchored surfaces (popover, select, combobox, menu, tooltip, hover-card, date picker,
  time picker, navigation menu); the message names the piece and quotes the primitive's own README
  expression back. Deliberately **not** adopted where the library blesses an always-mounted surface: the
  `aria-hidden` + `inert` family (tabs, stepper and carousel panels, accordion and disclosure content) and
  `[forMenuContent]` under `[forMenubar]`. Dialog, drawer and toast have no closed state to observe. If
  you followed the tooltip README's examples, which mounted the content with no `@if`, expect the warning
  — those examples are corrected in this release.
- **Focus trap.** A dev-mode warning when the teardown safety net below actually fires
  ([#1617](https://github.com/tutkli/forty-cdk/issues/1617)), naming `injectFocusTrap` and the fix: call
  `trap.deactivate({ returnFocus })` from the owner's own `DestroyRef.onDestroy`. The gate defers past the
  whole destroy chain with a `queueMicrotask`, so it reports only an owner that never deactivated, on
  either hook registration order — a synchronous check would warn on every correct dialog and drawer
  dismissal. A production build and a trap that was never activated schedule nothing at all.

### Changed

- **Combobox — BREAKING.** `ForComboboxContext` renames both label members to say what they now hold:
  `cachedOptions()` → `selectedEntries()` and `inlineCompletionOptions()` → `completionEntries()`
  ([#1580](https://github.com/tutkli/forty-cdk/issues/1580)). Pre-1.0, no deprecated aliases; only a
  consumer injecting the context directly is affected.
- **Combobox / Select — BREAKING.** Label resolution now reads two bounded stores instead of one
  accumulated snapshot ([#1580](https://github.com/tutkli/forty-cdk/issues/1580)), and the change is
  visible in three places. A selected value's label **survives a source rebuild**: the cache is keyed by
  the selection, not the dataset, so a `totalCount` transition no longer drops the trigger back to the
  serialized form value mid-refresh. Conversely, a value that _enters_ the selection while its option sits
  outside the rendered window now falls back to `[itemToStringLabel]` until that option renders once —
  `selected().label` used to resolve it from the merged snapshot. And under virtualization, a
  **closed-state** typeahead (`[forSelect]`) or inline completion (`[forComboboxInput]`) matches within the
  last rendered slice rather than every slice scrolled through; off-window matching while open is
  unchanged, still served by the navigator's position map. `[dataVersion]` and `invalidateSnapshot()` are
  unchanged inputs, but they now govern that position map alone — the label cache reads neither, because a
  window that lands replaces the store outright and leaves no stale accumulation to purge.
- **Listbox / Select / Combobox / Tabs / Table — BREAKING.** A missing `[value]` on an option, or a missing
  `[forTabsTrigger]` / `[forTabsContent]` / `[forColumnDef]` / `[forRowDef]` name, is now a **dev-mode
  runtime error instead of a template type-check error**
  ([#1601](https://github.com/tutkli/forty-cdk/issues/1601)). Those seven pieces seed an out-of-band
  sentinel rather than declaring `input.required`, which retires the `try` / `catch` on Angular's NG0950
  that ten parent lookups had been using as control flow. Both channels that used to reject a missing
  binding at compile time — `strictTemplates` and Angular's `hostDirectives` required-input validation —
  now accept it, and `assertInputBound` throws `[forty-cdk/<primitive>] <piece> has no [<input>] binding.`
  from a view effect, which aborts `detectChanges` rather than degrading to an `ErrorHandler` report. A
  production build creates no reactive node per piece and no longer writes a symbol into `[(value)]`: an
  unbound option is skipped by activation, by range selection and by every label callback, while still
  taking focus.
- **Listbox / Select / Tree — BREAKING.** `selectionFollowsFocus` combined with virtualization no longer
  throws at first render; it throws on the keyboard move it degrades
  ([#1583](https://github.com/tutkli/forty-cdk/issues/1583)) — the arrow navigation **and** the typeahead
  match, and for `[forTree]` also entering a child or leaving to a parent. Expanding in place moves no
  focus and reports nothing, and neither does merely configuring the combination. Because Angular routes a
  host listener's throw to the application `ErrorHandler`, this is a documented degradation rather than an
  error a consumer can `try` around: an app with its own `ErrorHandler` sees it there. Discovery therefore
  moves from first paint to first keyboard move — but the render-time throw it replaces was unattributable
  (its stack named the effect scheduler) and re-thrown on every run.
- **Table (declarative layer) — BREAKING.** `[forColumnDef]`'s name and width-track validation runs where
  the values reach CSS — `ForTableBody.track`, the derivation that interpolates them into
  `--for-table-col-<name>-width` and `grid-template-columns` — instead of from two effects on the def
  ([#1583](https://github.com/tutkli/forty-cdk/issues/1583)). Only a **displayed** column is checked, which
  is exactly the set whose values reach CSS: a def left out of `displayedColumns` is no longer validated. A
  production build carries no reactive node per def, and because the check now sits in a `computed` read
  during the render, the throw still aborts it and `detectChanges()` still re-raises it.

### Removed

- **Signal Forms (breaking)** — `forSingleValueField` and the `forty-cdk/signal-forms` entry point are
  both gone, with no deprecated alias ([#1579](https://github.com/tutkli/forty-cdk/issues/1579)). The
  helper adapted a `FieldTree<T | null>` into the `FieldTree<readonly T[]>` view `ForSelect` /
  `ForListbox` / `ForCombobox` accept, and could only do it by reflecting over `@angular/forms/signals`
  internals — a `Proxy` standing in for `FieldState`, with `.set` / `.update` / `.asReadonly` glued onto a
  `computed`, both holes erased by `as unknown as`. Each of those bets would have failed silently on a
  dependency bump rather than at compile time, in a consumer's form. A single-select form field is now
  modeled as the same `readonly T[]` the control exposes, kept at length ≤ 1. **Migration:** change the
  model field's type from `T | null` to `readonly T[]`, then drop the `forSingleValueField(…)` call and its
  import — the `[formField]` binding itself is unchanged, and `disabled` / `readonly` / `required` /
  `invalid` / `errors` / `touched` and focus still flow through it. Read the picked value off the
  primitive's `selected` / `selectedItem` accessor for display, and map to a `T | null` shape at the edge
  that needs it (a request payload, a persisted record) rather than in the binding. See
  [the selection value-type contract](docs/selection-value-type-contract.md) and
  [Wrapping form primitives](docs/wrapping-form-primitives.md).

### Fixed

- **Overlays / focus (Shadow DOM).** Every question the overlay core asks about focus, or about whether an
  interaction landed inside a surface, is now answered against the **composed tree**, through open shadow
  roots ([#1586](https://github.com/tutkli/forty-cdk/issues/1586)). Four consumer-visible defects go with
  it: `Tab` escaped a focus trap whose first or last focusable lived inside a web component (a WCAG 2.1.2
  failure) and now wraps at it; a press on a control inside a web component read as _outside_ the open
  surface and dismissed it; a modal rendered inside a shadowed app shell resolved no root-level child and
  the fallback inerted the very subtree it lived in; and a trigger inside a `ViewEncapsulation.ShadowDom`
  wrapper captured its non-focusable host, so return focus dropped to `<body>` on close. The focusable
  query descends into open shadow roots — including the trap container's own — and the `[inert]` /
  CSS-hidden ancestor walks cross the boundary, so a hidden or inert host disqualifies its shadow content
  instead of the walk ending one element short. Closed roots, `<slot>` ordering and `delegatesFocus` stay
  out of scope, documented rather than half-supported.
- **Focus trap.** A trap whose owner is destroyed without calling `deactivate()` no longer leaves its
  `document` keydown listener and its stack entry behind
  ([#1587](https://github.com/tutkli/forty-cdk/issues/1587)) — the pair that made a stale trap topmost
  again as soon as the trap above it deactivated, then `preventDefault()`-ed `Tab` and focused a detached
  node, killing keyboard navigation for the rest of the session with no error. The safety net releases the
  keyboard channel only: focus, `isActive` and the container's temporary `tabindex` are left alone, so an
  owner's own `deactivate({ returnFocus: true })` still runs and still returns focus, whichever order the
  two teardown hooks were registered in.
- **Combobox.** The picker-vs-editable anatomy is derived reactively instead of from a single constructor
  read ([#1581](https://github.com/tutkli/forty-cdk/issues/1581)). A `[forComboboxTrigger]` that registered
  after the content — projected through `<ng-content>`, or declared later in the template — left the
  overlay with **no focus management at all**: no move into `[forComboboxInput]` on open, no return focus on
  close, and neither `(autoFocusOnOpen)` nor `(autoFocusOnClose)` firing. A trigger arriving in the same
  pass is now picked up in time; one arriving later, while the surface is already open, deliberately does
  not pull focus out of wherever the user left it, but owns return focus, `(autoFocusOnClose)` and the
  Escape fallback from that moment on. The dev-mode warning that used to ask the consumer to reorder their
  template is gone — the shape is supported.
- **Combobox / Select.** The option-label cache no longer accumulates every option window the session ever
  rendered ([#1580](https://github.com/tutkli/forty-cdk/issues/1580)). A long-lived remote-search combobox
  retained one entry per option per query; the two stores that replace it are bounded by the selection size
  and by a single window respectively, so 25 disjoint rebuilds of 20 options leave 21 entries behind
  instead of 500. Committing `value` also stops re-reading every handle in the window.

### Performance

- **Focus trap.** The composed-tree walk pre-filters its candidates before consulting the selector engine
  ([#1620](https://github.com/tutkli/forty-cdk/issues/1620)), so a structural `div` / `td` / `span` is
  rejected by a `Set` lookup and two attribute probes rather than by a `matches()` call against a
  twelve-clause list. Measured on a modal dialog over a non-virtualized 1000-row grid (~10k elements), the
  wrapping `Tab` press — the one the trap handles itself — goes from **6.2 ms to 3.5 ms**; the walk in
  isolation from 4.2 ms to 2.6 ms, against a 1.6 ms floor for merely enumerating the subtree. The selector
  stays the single source of truth: the pre-filter is a deliberate superset and `matches()` still decides,
  so candidate order, closed-root opacity and the `[inert]` / CSS-hidden filtering are unchanged.

## [0.18.0] - 2026-07-31

A composition release. The menu family stops assuming one menu has one opener: a new `[forMenu]` root
drives a single content definition from any number of heterogeneous openers, each with its own anchor,
id, accessible name and — through `[menuPositioning]` — its own placement, which the two presets resolve
too. The declarative table gains the seam a design system needs to wrap it: defs now register through DI,
so a preset column component can keep its def in its own view and a scaffold wrapper can re-project
consumer defs. Alongside them, the read-only state becomes stylable on nine hosts that already enforced
it, and the date picker's trigger finally declares a role that supports the properties it was announcing
— which is also what surfaced the labelling bug underneath it.

### Added

- **Menu.** New `[forMenu]` root ([#1324](https://github.com/tutkli/forty-cdk/issues/1324)) — an
  opener-agnostic menu whose single `[forMenuContent]` definition is driven by any number of openers, so a
  table row can expose the same actions from a kebab `[forDropdownMenuTrigger]` **and** a row-wide
  `[forContextMenuTrigger]` without duplicating an item. Return-focus, the surface's `aria-labelledby`
  fallback, the floating-ui anchor, the dismissible exemption and the trigger `id` all resolve against the
  **active** opener, so a pointer-anchored right-click region and an element-anchored button coexist. A
  shared menu whose active opener is a button names itself after that button; one opened from a region
  emits nothing and wants `[ariaLabel]`
  ([#1573](https://github.com/tutkli/forty-cdk/issues/1573)). `[forDropdownMenu]` and `[forContextMenu]`
  stay as single-opener presets, unchanged for consumers.
- **Menu.** Per-opener positioning overrides ([#1574](https://github.com/tutkli/forty-cdk/issues/1574)) —
  `[forDropdownMenuTrigger]` and `[forContextMenuTrigger]` accept a `[menuPositioning]` seed
  (`side` / `align` / `sideOffset` / `alignOffset`, every key optional, typed by the new
  `MenuOpenerPositioning` published from `forty-cdk/shared`), resolved against the active opener with the
  root's own input as the per-key fallback. The presets resolve it too — the triggers are shared with
  `[forMenu]`, so an override must not go silently inert under a preset root. The remaining six
  positioning inputs stay root-only: they are collision and viewport policy for the surface, not a
  property of the opener that fired.
- **Table (declarative layer).** A def registration seam for wrapper components
  ([#1372](https://github.com/tutkli/forty-cdk/issues/1372)) — `[forColumnDef]`, `[forRowDef]`,
  `[forColumnDragPlaceholder]` and `[forPlaceholderCellDefault]` now register themselves through DI in
  document order instead of being discovered by content queries, which makes both design-system authoring
  shapes expressible: a **preset column component** keeping its def in its own view, and a **scaffold
  wrapper** re-projecting consumer defs into `<for-table-body [defs]>`. Public surface is the reachability
  only — `FOR_TABLE_DEF_REGISTRY`, the read-only `ForTableDefRegistry` interface and
  `provideForTableDefRegistry()` — and a body whose registry is unreachable throws a
  `[forty-cdk/table]` error naming the provider helper
  ([#1563](https://github.com/tutkli/forty-cdk/issues/1563)). Subclassing `<for-table-body>` is not a
  wrapping shape: Angular inherits neither `template` nor `imports`, so a subclassed body renders nothing.
- **Table (declarative layer).** `fallbackWidth` on `[forColumnDef]`
  ([#1370](https://github.com/tutkli/forty-cdk/issues/1370)) — a `grid-template-columns` track fragment
  used as the resize-var fallback for a column with no explicit `width`, so a column can render as a
  weighted, floor-bounded fluid track (`minmax(120px, 2.5fr)`) before its first resize and still be driven
  by the resizer. Unlike `width` it never pins the column, and an unset value produces the same
  `minmax(0, 1fr)` track as before. A dev-mode guard now validates both inputs, rejecting only fragments
  that escape the value they are interpolated into (an empty fragment, a `;` / `{` / `}` / quote / comment
  opener, unbalanced parentheses) — a stray `)` used to close the enclosing `var(` early and swallow every
  later column.
- **Table (declarative layer).** `<ng-template forPlaceholderCellDefault>`
  ([#1371](https://github.com/tutkli/forty-cdk/issues/1371)) — a body-level default placeholder template,
  so a table whose columns share one skeleton shape declares it once instead of repeating
  `[forPlaceholderCell]` in every def. Resolution per column is the column's own template → the body
  default → an empty cell, unchanged when neither exists.
- **Form controls.** A `data-readonly` styling hook on nine hosts that already enforced the state: the six
  `[forListbox]`, `[forCombobox]`, `[forSelect]`, `[forTimePicker]`, `[forDatePicker]` and `[forOtpInput]`
  roots ([#1560](https://github.com/tutkli/forty-cdk/issues/1560)) and the `[forSelectTrigger]`,
  `[forTimePickerTrigger]` and `[forDatePickerTrigger]` buttons
  ([#1554](https://github.com/tutkli/forty-cdk/issues/1554),
  [#1542](https://github.com/tutkli/forty-cdk/issues/1542)). The library ships no CSS, so `data-*` **is**
  the styling API, and `readonly` is not a valid attribute of `<button>` — the `data-*` channel is the only
  one available on a trigger. Emitted truthy-only (`data-readonly=""` / absent), like `data-disabled`.

### Changed

- **Date picker — BREAKING.** `[forDatePickerTrigger]` now declares `role="combobox"`
  ([#1542](https://github.com/tutkli/forty-cdk/issues/1542)). It was the only picker trigger with no
  `role`, so it took the implicit `button` role of its host while emitting `aria-readonly` and
  `aria-required` — two `aria-allowed-attr` violations, on the only focusable surface a closed date picker
  exposes. The role supports both properties, so the announcement is kept rather than dropped, and it is
  the shape `[forSelectTrigger]` and `[forTimePickerTrigger]` already ship. Consequences for consumers: the
  button's text content no longer contributes to its accessible name (`combobox` is Name From: author — the
  primitive nominates the trigger as the field's labelled element, see Fixed), and selectors or assertions
  keyed on the implicit `button` role must move to `combobox`.
- **Menu — BREAKING.** `ForMenuContext.triggerLabelsMenu` widens from `boolean` to `Signal<boolean>`
  ([#1573](https://github.com/tutkli/forty-cdk/issues/1573)). The member is read inside a `computed`, so a
  plain boolean could never change after the surface's first evaluation — which is why a shared menu could
  not derive its labelling policy from the active opener. `ForMenuContext` is published by
  `forty-cdk/shared`, so a consumer implementing the interface by hand must wrap the value in a signal; the
  three library implementors that omit the member keep the `true` default. Pre-1.0 this lands without a
  major.
- **Menubar — BREAKING.** A switch between sibling triggers is no longer a close, and it parks focus on the
  trigger ([#1458](https://github.com/tutkli/forty-cdk/issues/1458),
  [#1555](https://github.com/tutkli/forty-cdk/issues/1555)). Hovering a sibling trigger while another menu
  is open now moves DOM focus to the **hovered trigger** instead of dragging it into the popup that just
  opened — the shape the APG reference implementation ships, with `ArrowDown` as the keyboard handoff into
  the menu the switch left open. And the outgoing surface no longer fires `(autoFocusOnClose)` nor performs
  a return-focus move on any switch modality (hover, cross-menu `ArrowLeft` / `ArrowRight`, a click on a
  sibling trigger), because focus goes straight to wherever the incoming open puts it. `(autoFocusOnOpen)`
  correspondingly stops firing on a hover-switch: there is no focus move to veto. Genuine closes — Escape,
  an outside interaction, Tab, a consumer's own `value.set(null)` — keep their current emissions and
  return-focus. A click open still enters the menu, and hovering the already-open trigger is a no-op.
- **Table (declarative layer) — BREAKING.** A def with no reachable registry now throws a
  `[forty-cdk/table]` error instead of being silently inert
  ([#1372](https://github.com/tutkli/forty-cdk/issues/1372)), and a `<for-table-body>` with a bound
  `[defs]` throws if defs were also declared inside its own tags, since those would be dropped. The raw
  `[forTableCell]` / `[forTableHeaderCell]` path is unaffected.

### Fixed

- **Date picker / time picker.** Inside a `[forField]`, the labelling and focus target is the trigger, not
  the root ([#1553](https://github.com/tutkli/forty-cdk/issues/1553)). `[forDatePicker]` and
  `[forDateRangePicker]` never nominated their trigger, so `aria-labelledby` / `controlId` landed on the
  non-focusable `<div>` wrapper: the label's `for` pointed at an element that cannot take focus, a
  non-`<label>` `[forLabel]` click reached nothing, and — once the trigger became a `role="combobox"` — the
  control had no accessible name at all. All three roots also implement `FormValueControl.focus()`
  forwarding to their trigger, so Signal Forms' focus-on-error lands on the focusable element instead of
  the wrapper (the time picker already nominated its trigger; this was its missing half).

## [0.17.0] - 2026-07-30

A coherence release: every breaking change here removes a _second_ way of saying something the library
already said once, and none of them changes behaviour. The disabled state now travels on a single channel
across thirteen hosts, nine hosts stop emitting an `aria-*` property their role does not support, and the
registration-context split reaches six more roots — retiring their `register*` protocols and twelve handle
types from the public surface. Each migration is a selector swap or a provider swap, both mechanical.
Alongside them, the navigation-menu focus-leave family is resolved end to end: three stacked fixes that
together make dismissal one containment rule in both viewport placements. The rest is keyboard and
server-rendering repair — menubar, toolbar and menu chains, a virtualized grid's header, and the tabs ARIA
pairing that a real server render never emitted.

### Changed

- **Overlay triggers / form controls — BREAKING.** Thirteen hosts stop emitting `aria-disabled="true"` when
  disabled, leaving the native `disabled` attribute as the single channel: the seven `<button>` triggers
  `[forSelectTrigger]`, `[forPopoverTrigger]`, `[forDialogTrigger]`, `[forDrawerTrigger]`,
  `[forDisclosureTrigger]`, `[forDatePickerTrigger]` and `[forTimePickerTrigger]`
  ([#1455](https://github.com/tutkli/forty-cdk/issues/1455)), plus the six native form-element hosts
  `[forInput]`, `[forTextarea]`, `[forSearch]`, `[forComboboxInput]`, `[forNumberInput]` and `[forOtpInput]`
  ([#1550](https://github.com/tutkli/forty-cdk/issues/1550)). The HTML content attribute already maps to the
  unavailable state through HTML-AAM, so the ARIA copy was read by nothing while giving consumers two
  selectors for one condition. Consumer CSS or test selectors keyed on `[aria-disabled]`,
  `[aria-disabled="true"]` or `:not([aria-disabled])` for these thirteen must move to `:disabled` or
  `[data-disabled]`, both emitted today and unchanged. Nothing else moves: focusability, tab order, click
  suppression, `data-disabled=""` and the rest of the form ARIA (`aria-readonly` / `aria-required` /
  `aria-invalid` / `aria-busy`) are untouched. `role="combobox"` triggers resolve to the native channel like
  the others — the native attribute is their activation guard, so dropping it would let a disabled trigger
  open. `[forAccordionTrigger]` and `[forFieldset]` keep both attributes on purpose: each reads a
  _different_ signal on each channel, so the two can never describe the same state.
- **Accordion / Carousel / RadioGroup / Tabs / Toast / NavigationMenu — BREAKING.** Six more roots split
  their registration protocol out of the public context
  ([#1524](https://github.com/tutkli/forty-cdk/issues/1524),
  [#1530](https://github.com/tutkli/forty-cdk/issues/1530)). Their `register*` / `unregister*` members leave
  `For<Primitive>Context`, and twelve handle types — the nine on those five primitives plus
  `ForNavigationMenuTriggerHandle` / `ForNavigationMenuContentHandle` / `ForNavigationMenuViewportHandle` —
  are no longer exported. `FOR_<PRIMITIVE>_CONTEXT` and `For<Primitive>Context` keep their exports and their
  read surface, so a consumer only injecting one is unaffected. **A wrapper that subclasses one of these
  roots must now spread the new `provideForAccordion(MyRoot)` / `provideForCarousel` /
  `provideForRadioGroup` / `provideForTabs` / `provideForToast` / `provideForNavigationMenu` helper**: a
  hand-written re-provide of the public token alone leaves the internal token absent, and every child piece
  orphans with the same "must be used inside" error a consumer would hit. `ForRadioGroupContext` /
  `ForTabsContext` keep `hasSelected*` / `isFirstEnabled*` — a hand-written item piece needs them to answer
  "do I own the group's tab stop?" — and `ForAccordionItemContext.adopt*Id` stays, being the library-wide
  static-id adoption seam rather than registry membership.
- **Date field / Date range field / Time field / Time range field / Slider / Toggle group / Toggle —
  BREAKING.** Seven hosts stop emitting `aria-required` and reflect `data-required=""` instead
  ([#1539](https://github.com/tutkli/forty-cdk/issues/1539)). `role="group"` supports only
  `aria-activedescendant` beyond the globals, and `role="button"` only `aria-expanded` / `aria-pressed`, so
  the property announced nothing. Unlike read-only, the requirement is deliberately **not** re-announced
  from a child: `role="slider"` does not support it either, and re-emitting it per `role="spinbutton"`
  segment would say "required" once per part of a composite field. `data-required` plus the consumer's own
  label / description wiring is the field-level channel. Select on `[data-required]` in place of
  `[aria-required]`.
- **Select / Time picker — BREAKING.** `[forSelectContent]` and `[forTimePickerContent]` stop emitting
  `aria-modal` and reflect `data-modal` instead ([#1539](https://github.com/tutkli/forty-cdk/issues/1539)).
  The property is gated to `role="dialog"` / `alertdialog` and these surfaces are `role="listbox"`;
  modality has always come from the modal shell's `inert` siblings and focus trap, which are unchanged, so
  the attribute announced nothing. Select on `[data-modal]` in CSS.

### Fixed

- **Navigation menu** — the APG close-on-leave rule now works from anywhere in the widget, in both viewport
  placements ([#1453](https://github.com/tutkli/forty-cdk/issues/1453),
  [#1530](https://github.com/tutkli/forty-cdk/issues/1530)). `[forNavigationMenu]` declares the `'focus'`
  channel on its dismissible layer, so a panel that a `[forNavigationMenuViewport]` re-parented outside the
  `<nav>` — whose `focusout` never bubbled to the nav host — is dismissed like an internally placed one, and
  tabbing out of the document from that external panel closes it. Focus moving between the trigger row, the
  viewport and the panel still never dismisses. The dismiss widening is deliberate and library-wide for the
  primitive: a focus move landing outside the widget now closes an open panel even when the host-bubbled
  handler never saw it.
- **Navigation menu** — staying _inside_ the widget no longer dismisses it
  ([#1530](https://github.com/tutkli/forty-cdk/issues/1530),
  [#1535](https://github.com/tutkli/forty-cdk/issues/1535)). Pressing a non-focusable region of an open
  panel sent focus to `<body>`, which is indistinguishable from leaving the document, and closed the panel;
  the layer now answers whether a press was its own, and a leave with no destination is read as
  pointer-induced. Focus moving into an interactive surface stacked above the panel — a hover card anchored
  inside a mega-menu — keeps it open too, since containment is resolved by the layer's stack-aware rule
  instead of a host listener that bypassed it. When a real dismissible layer sits above an open navigation
  menu (a dialog opened from a mega-menu link), the navigation now **stays open behind it**: per-channel
  routing decides the owner, not whichever path fired first.
- **Menubar / Toolbar / Navigation menu** — arrowing or typing along an overflowing bar now reveals the item
  it focuses ([#1460](https://github.com/tutkli/forty-cdk/issues/1460)). All three in-flow roving
  collections follow focus with `scrollIntoView({ block: 'nearest' })`, matching the Listbox / Select / Tree
  idiom, so a roved item can no longer stay out of view.
- **Menu** — `ArrowLeft` / `ArrowRight` on an open submenu chain no longer dismantles it when there is
  nowhere to go ([#1460](https://github.com/tutkli/forty-cdk/issues/1460)). The horizontal-arrow handler
  collapsed the whole chain and only then asked the bar to switch, so a bar with no available sibling
  (disabled, no registered triggers, or on the last trigger with `loop` off) tore down the user's chain and
  moved nowhere. It now switches first and collapses only once the bar confirms a real move; the happy path
  performs the same work in the same tick.
- **Tabs** — a server render now emits the trigger↔panel ARIA pairing
  ([#1409](https://github.com/tutkli/forty-cdk/issues/1409)). `[forTabsTrigger]` and `[forTabsContent]`
  registered through a render hook that never fires on the server, so the pre-hydration DOM shipped panels
  with no `aria-labelledby` and the selected trigger with no `aria-controls`. Both now register
  synchronously, with the root's lookups guarding against a not-yet-bound sibling instead of deferring.
  Consumer-set static `id` adoption is unaffected — the pairing still points at the consumer's id on both
  sides.
- **Table** — in a virtualized grid whose header joins the roving grid, `ArrowUp` / `PageUp` from the top of
  the data now crosses up into the header cell of the same column
  ([#1427](https://github.com/tutkli/forty-cdk/issues/1427)), matching the non-virtualized policy that
  `Ctrl+Home` already followed. The grid also scrolls to row 0 first, so it is never left focused on its
  header while the window sits at the bottom of the dataset. `PageUp` deeper than one page and `ArrowUp`
  from any later row still page by window.

## [0.16.0] - 2026-07-29

Headlined by the pre-1.0 naming and API-alignment sweep
([#1400](https://github.com/tutkli/forty-cdk/issues/1400)): fifteen inconsistencies where the same concept
was spelled two ways across the library, resolved onto one name each. That sweep changes no behaviour except
where noted — it is a rename pass, deliberately taken before 1.0 freezes the surface, with **no deprecated
aliases anywhere**. Two of its renames are silent at compile time and need a template grep: `(action)` on
`[forComboboxAction]` and `(valueComplete)` / `(valueInvalid)` on `[forOtpInput]` both sit on native
elements, so a stale binding registers a DOM listener for an event that never fires instead of failing the
build. Alongside it, the tail of the July 18 audit closes out: keyboard operability on non-button
checkbox / switch hosts, `type="button"` precedence across fifty pieces, and four menubar
accessible-name / id defects.

### Added

- **Combobox** — `ForComboboxDefaults` gains a `chipRemoveLabel: (label: string) => string` builder, so
  `[forComboboxChipRemove]`'s accessible name can be localized per scope through
  `provideForComboboxDefaults({ chipRemoveLabel })`. The name is computed per chip, so the piece
  deliberately does not adopt a consumer static `aria-label`; the scope default is the channel. The library
  fallback is `` (label) => `Remove ${label}` ``, byte-identical to the previous hardcoded output.
- **Shared** — `accessibleTextContent` is published from `forty-cdk/shared`, so a consumer reasoning about
  the text the library derives from an element (option label, typeahead matching, reorder announcements) has
  a supported path to the same definition instead of forking the walk. Same function object as the internal
  one; no behaviour or signature change.
- **Breakpoints / Time picker** — two types that a public signature already exposed but no barrel exported
  are now nameable: `TailwindBreakpointName` from `forty-cdk/breakpoints` (the fallback union behind
  `BreakpointName`) and `BuildTimeSlotsConfig` from `forty-cdk/time-picker` (the parameter of the exported
  `buildTimeSlots`). Consumers no longer have to fall back to structural typing to hold either.

### Changed

- **Listbox / Select / Combobox — BREAKING.** The equality comparator input `[isItemEqualToValue]` is
  renamed `[compareWith]`, so all four selection-capable primitives (`ForListbox`, `ForSelect`,
  `ForCombobox`, `ForTable`) spell it the same way and match the name Angular uses on its own
  `@angular/forms` select controls. The member is renamed on the public `ForListboxContext` /
  `ForSelectContext` / `ForComboboxContext` interfaces and inside the exported
  `FOR_LISTBOX_HOST_DIRECTIVE_INPUTS` / `FOR_SELECT_HOST_DIRECTIVE_INPUTS` /
  `FOR_COMBOBOX_HOST_DIRECTIVE_INPUTS` tuples. Migration is a find-and-replace; the call signature and the
  `(a, b) => a === b` default are unchanged.
- **Core (dismissible layer) — BREAKING.** The misspelled `Dismissable*` family is renamed to
  `Dismissible*`. From `forty-cdk/core`: `DismissableLayerStack` → `DismissibleLayerStack` and
  `injectDismissableLayer` → `injectDismissibleLayer`. The core-internal `DismissableLayer`,
  `DismissableLayerChannel`, `DismissableLayerNesting` and `DismissableLayerActivateOptions` are renamed to
  match, and the module moved from `core/dismissable-layer/` to `core/dismissible-layer/`.
- **Menu family — BREAKING.** `ForMenuContext.dismissableExemptions` is renamed `dismissibleExemptions`.
  The member is published from `forty-cdk/shared` and is also a public `readonly` signal on
  `ForContextMenu`, `ForDropdownMenu`, `ForMenuSub` and the menubar per-menu context, so a consumer
  injecting `FOR_MENU_CONTEXT` or holding one of those directive instances must rename the property.
- **Toast — BREAKING.** `[forToast]`'s `[closable]` input is now `[dismissible]`, matching Dialog's and
  Drawer's input of the same name. `ForToastConfig.closable` (the `ForToastManager.show()` /
  `ForToastRef.update()` config field) and `ForToastContext.closable` are renamed too. A stale `[closable]`
  binding fails Angular's strict-template typecheck and a stale `show({ closable })` fails at compile time.
- **Menubar / NavigationMenu — BREAKING.** `[forMenubar]` and `[forNavigationMenu]` `value` are now
  `model<string | null>` defaulting to `null`; `null` (not `''`) is the "nothing open" sentinel, aligning
  them with `[forTabs]` / `[forRadioGroup]`. `ForMenubarContext.value`, `ForNavigationMenuContext.value`
  and `ForNavigationMenuContext.previousValue` widen to `Signal<string | null>`, and both roots' implicit
  `(valueChange)` now emits `string | null`. Consumers seeding the model with `''` must switch to `null` —
  an empty string now reads as an open value with no matching trigger/item, reflecting
  `data-state="open"` on the root (and, on Menubar, removing its roving tab stop). Truthiness checks
  (`open() ? … : …`) are unaffected; explicit `=== ''` comparisons invert and must become `=== null`.
- **Slider — BREAKING.** `[forSliderThumb]`'s `[label]` input is renamed `[ariaLabel]` and retyped from
  `input<string>('')` to `input<string | null>(null)`, matching the library-wide uniform accessible-name
  input. A wrapper reading it back now sees `null` rather than `''` when unset.
- **Slider — BREAKING.** `[forSlider]`'s `[largeStep]` input is renamed `[stepMultiplier]` and its meaning
  changes from an absolute increment to a multiplier over `step`, matching `[forNumberInput]`.
  `[step]="5" [largeStep]="25"` becomes `[step]="5" [stepMultiplier]="5"`. `ForSliderDefaults.largeStep` →
  `ForSliderDefaults.stepMultiplier` (same `number` type, same `10` fallback), `ForSliderContext.largeStep`
  → `ForSliderContext.stepMultiplier`, and `FOR_SLIDER_HOST_DIRECTIVE_INPUTS` swaps `'largeStep'` for
  `'stepMultiplier'`. `[forPaneResizer]` deliberately keeps its absolute `largeStep` — its value is
  unit-agnostic, so there is no `step` grid to multiply against.
- **Drag & drop — BREAKING.** The drop-list coordination token is renamed `FOR_DRAG_DROP_CONTEXT` →
  `FOR_DROP_LIST_CONTEXT`, so it pairs with the `ForDropListContext` interface it already carried (and with
  the sibling `FOR_DROP_LIST_ROVING_DELEGATE` / `FOR_DROP_LIST_GROUP`). The interface name is unchanged, as
  are `FOR_DRAG_DROP_DEFAULTS` / `provideForDragDropDefaults` / `ForDragDropDefaults`,
  `FOR_DRAGGABLE_CONTEXT` and `ForDragDropEvent`.
- **Drag & drop — BREAKING.** `[forFreeDrag]`'s outputs are renamed `(dragStart)` / `(dragMove)` /
  `(dragEnd)` → `(moveStart)` / `(moveMove)` / `(moveEnd)`, keeping their `{ x, y }` payloads. They
  previously collided with `[forDraggable]`'s same-named reorder outputs, which carry entirely different
  payloads (`{ source, index }` / `{ dropped }`) and are **not** renamed.
- **Drawer — BREAKING.** The `(dragMove)` and `(release)` outputs are replaced by the toast-aligned
  `swipe*` family — `(swipeStart)`, `(swipeMove)`, `(swipeEnd)`, `(swipeCancel)`. This is a channel split,
  not just a rename: a `pointercancel` or a mid-gesture direction abort used to fire `release` with
  `willClose: false` and now fires `(swipeCancel)` and never `(swipeEnd)`. The arming pointer move used to
  emit `dragMove` twice; it now emits `(swipeStart)` once and `(swipeMove)` once. `ForDrawerOpenConfig`'s
  `dragMove` / `release` callbacks are replaced by `swipeStart` / `swipeMove` / `swipeEnd` / `swipeCancel`.
- **Drawer — BREAKING.** Payload types renamed: `ForDrawerDragEvent` → `ForDrawerSwipeEvent` with
  `percentageDragged: number` → `progress: number` (same `[0, 1]` value, correcting a fraction named
  "percentage"), and `ForDrawerReleaseEvent` → `ForDrawerSwipeEndEvent` (fields unchanged).
  `ForDrawerSwipeEvent` — the `swipeCancel` payload — drops `willClose` / `nextSnapPoint`, which were
  constants on that path; read the snap through `[(activeSnapPoint)]`.
- **Drawer — BREAKING.** The public `dragProgress` member on `ForDrawer` / `ForDrawerContext` is renamed
  `swipeProgress`, and `ForDrawer.dragTranslate: Signal<string>` is replaced by
  `swipeMovementX: Signal<number>` / `swipeMovementY: Signal<number>` (CSS px). `dragging` and the
  `data-dragging` attribute are unchanged.
- **Drawer — BREAKING (CSS).** `--for-drawer-translate` (a `"<x> <y>"` shorthand string) is replaced by
  `--for-drawer-swipe-movement-x` and `--for-drawer-swipe-movement-y`, each a px length (`0px` at rest).
  Compose the shorthand yourself: `translate: var(--for-drawer-translate, 0px 0px)` becomes
  `translate: var(--for-drawer-swipe-movement-x, 0px) var(--for-drawer-swipe-movement-y, 0px)`.
  `--for-drawer-drag-progress` is renamed `--for-drawer-swipe-progress` (same unitless `[0, 1]` value, same
  `[forDrawerBackdrop]` host).
- **Drawer — BREAKING.** `[forDrawer]` now reflects `data-state-nested` as a presence-only boolean (empty
  value) instead of `data-state-nested="true"`, following the library's boolean `data-*` rule. Consumer CSS
  keyed on `[data-state-nested="true"]` must switch to `[data-state-nested]`, and JS reading
  `getAttribute('data-state-nested') === 'true'` must switch to `hasAttribute('data-state-nested')`.
- **Carousel — BREAKING (CSS).** `--for-carousel-drag` is replaced by the orientation-gated pair
  `--for-carousel-swipe-movement-x` (horizontal) / `--for-carousel-swipe-movement-y` (vertical). Only the
  primary-axis property is written; consumers already branch their track transform on
  `[data-orientation='vertical']`, so the fix is one token per existing rule. `ForCarouselDrag.dragVar` is
  replaced by the `swipeMovementX` / `swipeMovementY` computeds — the CSS property was always the supported
  contract. `[forToast]` is unchanged: it already owned the canonical `swipe*` output and
  `--for-toast-swipe-movement-x` / `-y` vocabulary that Drawer and Carousel now match.
- **Combobox — BREAKING.** `[forComboboxAction]`'s `(action)` output is renamed `(activate)`, aligning it
  with `[forButton]` and the menu-item family (`activate` is the library-wide verb for click / Enter /
  Space activation). The payload is unchanged (`output<void>`). **Grep, don't trust your build:** the
  directive is applied to a `<button>`, so a leftover `(action)="…"` binding compiles fine and your handler
  silently never fires.
- **OTP input — BREAKING.** The `(valueComplete)` output is renamed `(complete)` and `(valueInvalid)` to
  `(reject)`, and `FOR_OTP_INPUT_HOST_DIRECTIVE_OUTPUTS` now lists `'complete'` / `'reject'` instead.
  Wrappers spreading the tuple pick this up automatically; wrappers that hand-listed the outputs must be
  updated. As with Combobox, a leftover binding does **not** fail the build — `[forOtpInput]` sits on a
  plain element, so Angular registers the old name as a DOM listener that never fires.
- **OTP input — BREAKING.** As a consequence of the output rename, the public `ForOtpInput.complete()`
  state signal is renamed `filled()`. The reflected host attribute is **unchanged** — still
  `data-complete` — so CSS hooks keep working. A template calling `otp.complete()` still compiles but now
  resolves to the `OutputEmitterRef`, not the boolean signal; switch to `otp.filled()`.
- **Select / core positioner — BREAKING (CSS).** The item-aligned positioner now publishes the shared
  `--for-available-height` instead of `--for-select-content-available-height`. It was generic core code
  naming a property after its only consumer, for a quantity the anchored positioner already publishes under
  the shared name. Both are the maximum block-size the surface may occupy before colliding; the value is
  still computed per positioner (anchor-relative from floating-ui's `size` in `popper`, viewport height
  minus `collisionPadding` on both edges in `item-aligned`), so `max-height: var(--for-available-height)`
  now works unchanged across both modes. `--for-available-width` stays `popper`-only — item-aligned
  computes no width budget.
- **All button-hosted pieces — BREAKING.** The fifty pieces that force submit protection now resolve
  `type="button"` through a host **binding** instead of a static host attribute, so the directive's value
  wins over a consumer's own static `type`. `<button forCheckbox type="submit">` no longer submits its
  surrounding `<form>` on click — it is treated as an authoring error rather than an override, which is the
  behaviour the JSDoc always promised. The flip side: a non-`<button>` host now gets **no** `type` attribute
  at all instead of an invalid `type="button"` (`type` is not valid on `<div>` / `<span>`), so CSS or
  querying keyed on `[type="button"]` must switch to the piece's own attribute selector. `[forButton]` is
  deliberately exempt and still preserves a consumer `type` — a `[forButton]` on a real submit button is
  legitimate usage.
- **Core (menu) — BREAKING.** `ForMenuContext` drops `focusFirstEnabledItem` and `focusLastEnabledItem`.
  Every piece resolves its initial focus through the single `focusInitialEnabledItem(target)` entry, so the
  contract asks for one way to say it instead of three. Source-breaking only for an external implementor of
  the interface, and the migration is deleting two methods. The pair stays on the concrete controllers
  (`[forDropdownMenu]`, `[forContextMenu]`, `[forMenuSub]`) as the imperative escape hatch for an explicit
  first / last move independent of the resolved `initialFocus` target.

### Removed

- **Slider (breaking)** — `[forSliderThumb]`'s `[labelledby]` input is gone. Write the native
  `aria-labelledby` attribute on the thumb instead: the directive no longer host-binds it, so a static
  value is preserved verbatim and a `[attr.aria-labelledby]="expr"` binding now works too (it previously
  fought the directive's own binding).
- **Core** — the `MenuOverlayCloseReason` and `MenuOverlayItemHandle` type twins are gone.
  `MenuOverlayCloseReason` was a byte-identical copy of the blessed `ForMenuCloseReason` (published by
  `forty-cdk/shared`) and `MenuOverlayItemHandle` was a bare alias of `MenuItemHandle`. Neither was
  exported from any barrel, so no consumer import path changes.

### Fixed

- **Slider** — a slider with a fractional `step` now pages proportionally on `PageUp` / `PageDown`.
  `[step]="0.1"` previously jumped by an absolute `10` (100 grid steps); it now jumps by
  `step × stepMultiplier` = `1` (10 grid steps), as the JSDoc had always promised. Behaviour is unchanged
  at the default `step` of `1`.
- **Checkbox / Switch** — `[forCheckbox]` and `[forSwitch]` on a non-`<button>` host are now keyboard
  operable. They accept any host element and announce `role="checkbox"` / `role="switch"` plus their
  `aria-checked` state, but bound only `(click)`, so a `<div forCheckbox>` was not even focusable: no
  `tabindex` and no key handler. Both now synthesize `tabindex="0"` and activation on `Enter` (keydown) /
  `Space` (keyup) on a non-button host, always suppressing `Space` page scrolling — including while
  `disabled` — and dropping a half-finished `Space` press on blur. A native `<button>` host is untouched
  (the platform already synthesizes the click). The fix lives in host bindings, so a `hostDirectives`-composed
  wrapper gets it too.
- **Drag & drop** — a `[forDropList]` that hands its floating preview to the drop animation now releases its
  reference when the animation settles. The field kept pointing at a disposed preview for the rest of the
  list's lifetime after the first animated drop, and the destroy hook then called `destroy()` on it a second
  time.
- **Menubar** — a menu surface no longer renders `id=""` / `aria-labelledby=""` mid-close. The ids and the
  accessible name now survive the whole close transition (including a deferred exit animation), and a surface
  that has never been associated with a trigger emits no attribute at all rather than an empty one.
- **Menubar** — a consumer's static `id` on a `[forMenuContent]` that belongs to no single trigger is
  preserved. Both trigger-agnostic mount shapes were affected: an unconditionally mounted surface carried no
  `id` while closed and flipped to a generated `for-menubar-content-N` on the first activation, and a single
  surface shared by every trigger through one `@if (value() !== null)` lost the id the moment the open menu
  switched. `aria-controls` on every trigger now resolves to the consumer's id in both shapes. The canonical
  one-`@if`-per-trigger shape keeps its per-trigger adoption unchanged.
- **Menubar** — closing a menu through the documented `[(value)]` two-way binding no longer degrades the
  surface. The last-open-trigger snapshot is now derived from `value` instead of being written by the
  trigger-driven open / close paths only, so a consumer-driven close (or a bar whose menus are only ever
  opened by a `[(value)]` write) keeps the surface's `id` / `aria-labelledby` during the close and returns
  focus to the trigger.
- **Select** — a virtualized `[forSelect]` no longer shows a label folded from a previous dataset. The label
  snapshot now restarts on a `totalCount` transition — the consumer's own "the source was rebuilt" signal —
  so a stale option label cannot survive a query change. Non-virtualized selects are unaffected (they never
  see a transition), and closed-state typeahead, the purge of options removed while open and the
  close → re-open persistence all keep their current semantics.
- **Toast (SSR)** — `ForToastManager` no longer installs its document-level hotkey listener during a server
  render. A `[forToastViewport]` registers synchronously on construction, so rendering one under Angular
  Universal reached `document.addEventListener` on the server; the listener is now gated on
  `isPlatformBrowser`.

## [0.15.0] - 2026-07-27

The fourth resolution wave for the July 18, 2026 deep audit, and the release where the `forty-cdk/core`
stability boundary stops being prose. Core is explicitly **not** a public entry point any more: the 46
cross-primitive contracts that carry the library's semver guarantee are published from the new
`forty-cdk/shared` specifier, the barrel shrank from 353 to 210 exports, and a build gate holds the line
per symbol. Also lands the 14-item drag-drop / pane-resizer / carousel / scroll-area sweep, moves the
single-consumer engines out of core so a lazy-loaded route stops paying for them at startup, and takes the
piece-registration protocols off the public contexts of Table, Select and Combobox.

### Added

- **New `forty-cdk/shared` entry point** — one canonical specifier for the 40 cross-primitive contracts
  that carry the library's semver guarantee: 33 types (`DateAdapter`, `DateRange`, `WritingDirection`,
  `VetoableEvent`, `RovingTabindex`, `ListNavigationAction`, the segment / menu / swipe vocabularies, …)
  plus the runtime values `assertTimeCapable`, `FOR_DATE_ADAPTER`, `FOR_FIELDSET_CONTEXT`,
  `FOR_ID_SALT`, `FOR_MENU_CONTEXT`, `injectDateAdapter` and `provideForIdSalt`
  ([#1486](https://github.com/tutkli/forty-cdk/issues/1486)). Its built FESM is a single re-export line, so
  importing a type from it pulls no code and the DI singletons stay singly-compiled. The old → new import
  table lives in the entry point's README.
- **New `forty-cdk/visually-hidden` entry point** — `ForVisuallyHidden` gets a stable home outside core
  ([#1398](https://github.com/tutkli/forty-cdk/issues/1398)). It compiles to a pure re-export, so there is
  still exactly one class definition.
- **Multi-app id salt is importable** — `FOR_ID_SALT` / `provideForIdSalt` are published from
  `forty-cdk/shared` ([#1492](https://github.com/tutkli/forty-cdk/issues/1492)). Two Angular apps on one
  page both default to `APP_ID` `'ng'`, emit identical id sequences and cross-resolve each other's
  `aria-labelledby`; the salt was the documented remedy but had no supported import path. The new README's
  multiple-apps section carries the `bootstrapApplication` setup — the salt must be stable rather than
  random, or SSR hydration breaks. `IdGenerator` stays internal on purpose: a consumer configures the salt
  but never mints ids.
- **Scroll area** — pressing the scrollbar track scrolls the viewport, with a new `trackPress` input
  (`"page"` by default, plus `"jump"` and `"none"`), a press-and-hold repeat that stops when the thumb
  reaches the pointer, and `trackPressRepeatDelay` / `trackPressRepeatInterval` on
  `provideForScrollAreaDefaults` ([#1392](https://github.com/tutkli/forty-cdk/issues/1392)). The primitive
  hides the native scrollbar with a global stylesheet, so a synthetic track that ignored presses was
  strictly less capable than the control it replaces. `scrollToTrackPoint` and the axis geometry are on the
  context, so `trackPress="none"` is a complete escape hatch for exotic behaviour.
- **Carousel** — the rotation control's `startLabel` / `stopLabel` route through
  `provideForCarouselDefaults` (new `rotationStartLabel` / `rotationStopLabel` keys) instead of hardcoded
  English fallbacks ([#1392](https://github.com/tutkli/forty-cdk/issues/1392)).
- **Table / Select / Combobox** — `provideForTable`, `provideForSelect` and `provideForCombobox` return the
  full provider set a root installs, for wrappers that **subclass** it
  ([#1399](https://github.com/tutkli/forty-cdk/issues/1399)). Angular does not inherit a directive's
  `providers`, and now that these roots provide a second, unexported token, a hand-written re-provide of
  `FOR_<PRIMITIVE>_CONTEXT` alone can no longer wire the subclass up. Each root declares its own providers
  through the same helper, so the set has a single definition. See
  [Wrapping form primitives](docs/wrapping-form-primitives.md).
- **Select / Combobox** — imperative positioning-anchor registration is part of the public surface:
  `registerAnchor` / `unregisterAnchor` on `ForSelectOverlayFacade` (reached through
  `ForSelectContext.overlay`) and on `ForComboboxContext`. The declarative `[forSelectAnchor]` /
  `[forComboboxAnchor]` still covers the common case; the imperative channel is for an anchor element that
  lives in an ancestor component's template, where a directive would resolve DI outside the root.

### Changed

- **`forty-cdk/core` is not a public entry point — BREAKING.** The core surface is now split per symbol
  into a **blessed** tier (46 symbols carrying the library's semver guarantee, each published from exactly
  one entry point) and an **internal** tier (everything else, refactorable without notice), enforced by a
  `postbuild` gate instead of a prose disclaimer ([#1398](https://github.com/tutkli/forty-cdk/issues/1398),
  [#1486](https://github.com/tutkli/forty-cdk/issues/1486),
  [#1489](https://github.com/tutkli/forty-cdk/issues/1489)). Two consequences for consumers: the blessed
  contracts are **no longer re-exported from the 37 primitive barrels** (`WritingDirection` alone left 29 of
  them) — import them from `forty-cdk/shared`; and the core barrel dropped from 353 to 210 exports, so an
  import of an internal-tier symbol from `forty-cdk/core` no longer resolves. Six blessed symbols keep a
  primitive as their canonical publisher because it is their semantic home: `ForVisuallyHidden`
  (`forty-cdk/visually-hidden`), `ForDrawerSide` (`forty-cdk/drawer`) and the field-wiring set
  `FOR_FIELD_CONTEXT` / `ForFieldContext` / `FieldControlHandle` / `injectFieldWiring` (`forty-cdk/field`).
- **Carousel — BREAKING.** `[forCarouselPrevious]` / `[forCarouselNext]` reflect `aria-disabled` +
  `data-disabled` with an in-handler activation guard instead of the native `disabled` attribute
  ([#1392](https://github.com/tutkli/forty-cdk/issues/1392) item 4), so reaching an edge in non-loop mode
  while the button holds focus no longer ejects focus to `<body>`. Styling keyed off `:disabled` must move
  to `[data-disabled]` / `[aria-disabled='true']`. This is the shape #1285 introduced for calendar
  navigation, verbatim.
- **Carousel — BREAKING.** `ForCarouselContext.setViewport(el, id)` is replaced by `registerViewport` /
  `unregisterViewport` ([#1392](https://github.com/tutkli/forty-cdk/issues/1392) item 12): the viewport now
  clears its registration on destroy, and a duplicate viewport warns in dev mode.
- **Drag & drop — BREAKING.** `DropContainerGeometry` carries per-container `orientation` / `dir` and
  `resolveDropTarget` lost its two trailing parameters
  ([#1392](https://github.com/tutkli/forty-cdk/issues/1392) item 1). Both are internal-tier core symbols as
  of this release and are listed only because they were importable from `forty-cdk/core` in 0.14.0.
- **Table / Select / Combobox (breaking)** — a primitive's public context interface no longer carries its
  piece-registration protocol ([#1399](https://github.com/tutkli/forty-cdk/issues/1399)). `ForTableContext`
  drops every `register*` / `set*` member (and the `rows` / `virtualWindow` / `virtualRowNavigation` /
  `reorderingRowIndex` read-backs that only served them); `ForSelectContext.overlay` is narrowed from the
  full `ListboxOverlayContext` to a documented read facade (`triggerId`, `contentId`, `lastCloseReason`,
  `openMenu`, `closeMenu`, `toggle`); `ForComboboxContext` drops its 16 `register*` / `unregister*`
  members plus `setActiveId` / `setInitialFocus`. Pieces coordinate through a second token no entry point
  exports, so refactoring how they wire up is no longer a breaking change to a public interface.

### Removed

- **Date field (breaking)** — the `DateTimeSegmentType` alias is gone from `forty-cdk/date-field` /
  `forty-cdk/date-range-field`; `SegmentType` (from `forty-cdk/shared`) is the only public name
  ([#1486](https://github.com/tutkli/forty-cdk/issues/1486)). A blessed symbol gets one public name and one
  import path — a second name is the same duplicate-path problem as a second specifier.
- **Table (breaking)** — the virtualization-seam and handle types (`TableVirtualWindow`, `TableVirtualRow`,
  `TableVirtualRowNavigation`, `ForTableRowHandle`, `ForTableCellHandle`) are no longer exported from the
  `forty-cdk/table` barrel; they moved to the internal tier with the members that needed them
  ([#1399](https://github.com/tutkli/forty-cdk/issues/1399)).
- **Select (breaking)** — `ForSelectOverlayContext` and `ForSelectOptionHandle` are no longer exported from
  the `forty-cdk/select` barrel; `ForSelectOverlayFacade` replaces the former as the consumer-facing
  overlay type ([#1399](https://github.com/tutkli/forty-cdk/issues/1399)).

### Fixed

- **Drag & drop** — a cross-container pointer drop resolves the insertion index on the **target's** axis
  and writing direction ([#1392](https://github.com/tutkli/forty-cdk/issues/1392) item 1). A
  vertical→horizontal or ltr→rtl transfer computed it on the source list's axis and landed at the wrong
  position; the keyboard path always resolved per target, which is what hid the asymmetry.
- **Drag & drop** — cross-list announcements count valid insertion **positions** rather than items, so a
  transfer no longer announces "moved to position 4 of 3" and an empty target announces "1 of 1" instead of
  "1 of 0" ([#1392](https://github.com/tutkli/forty-cdk/issues/1392) item 2). The `(label, index, total)`
  contract is now pinned in the defaults JSDoc so a custom builder cannot inherit the ambiguity.
- **Drag & drop** — an animated drop keeps a reference to the handed-off preview and destroys it on
  teardown, so an injector destroyed before the deferred cleanup renders (navigation triggered by the drop)
  no longer leaves the cloned, body-appended preview on screen forever
  ([#1392](https://github.com/tutkli/forty-cdk/issues/1392) item 6).
- **Drag & drop** — a keyboard cross-list drop moves focus to the dropped item in the target list instead
  of letting it fall to `<body>`, with fallbacks for a consumer rendering fewer items or nothing focusable
  ([#1392](https://github.com/tutkli/forty-cdk/issues/1392) item 7).
- **Drag & drop** — `orientation="mixed"` no longer oscillates between two insertion indices under a
  stationary pointer ([#1392](https://github.com/tutkli/forty-cdk/issues/1392) item 8). The drop index is
  resolved from the single placeholder-free snapshot taken at lift — what `[liveSort]`'s JSDoc already
  promised — instead of from a re-measurement taken after the placeholder had displaced its siblings; the
  consumer-driven mid-drag item-count escape hatch is preserved.
- **Drag & drop** — FLIP first rects are captured before the placeholder teardown, so siblings no longer
  jump back to their un-parted positions and re-slide on drop
  ([#1392](https://github.com/tutkli/forty-cdk/issues/1392) item 9). The placeholder clear moved into a
  `finally`, so a throwing consumer handler cannot leave the list parted.
- **Pane resizer** — the separator focuses itself on drag start (mirroring `[forSliderThumb]`), so arrow
  keys fine-tune immediately after release and assistive tech hears `aria-valuenow` during the drag
  ([#1392](https://github.com/tutkli/forty-cdk/issues/1392) item 3).
- **Pane resizer** — a pending keyboard commit flushes on blur, so Tabbing away between `keydown` and
  `keyup` still fires `(resizeCommit)` ([#1392](https://github.com/tutkli/forty-cdk/issues/1392) item 10).
- **Pane resizer** — the last non-minimum value is recorded on drag and keyboard commits, so the
  collapse toggle after a drag to the minimum restores the pre-drag size instead of the maximum
  ([#1392](https://github.com/tutkli/forty-cdk/issues/1392) item 11). An Escape-reverted drag deliberately
  never becomes the restore target.
- **Carousel** — swapping the viewport no longer leaves the indicators pointing `aria-controls` at a
  detached element ([#1392](https://github.com/tutkli/forty-cdk/issues/1392) item 12).
- **Table** — `Ctrl`+`Home` scrolls a virtualized `mode="grid"` back to the top
  ([#1499](https://github.com/tutkli/forty-cdk/issues/1499)). Focus moved onto the first header cell but the
  virtual window never scrolled, so a keyboard-only user at the bottom of a 10 000-row grid was left on the
  header of a grid still showing row 9986 and the next `ArrowDown` landed back in the middle of the
  dataset. Focus keeps landing on the first **header** cell whenever the header joins the roving grid — the
  header row _is_ grid row 1 — so virtualized and non-virtualized no longer diverge.

### Performance

- **Lazy-loaded routes stop paying for engines they use** — the single-consumer modules that lived in
  `forty-cdk/core` moved into the entry point that owns them
  ([#1490](https://github.com/tutkli/forty-cdk/issues/1490),
  [#1496](https://github.com/tutkli/forty-cdk/issues/1496)): the drag-session engines (auto-scroll, drag
  slots, FLIP, handle guard, placeholder position) to `forty-cdk/drag-drop`, the tree drop resolver to
  `forty-cdk/tree`, the flat-hierarchy walk to `forty-cdk/table`, locale number parsing to
  `forty-cdk/number-input`, and snap-target resolution plus `ForDrawerScaleCoordinator` to
  `forty-cdk/drawer`. Measured against the published package with an eager component and a lazy route,
  `forty-cdk-core.mjs` inside the eager chunk shrank **20.4%** for an app lazy-loading drag & drop and
  **11.9%** for one lazy-loading the drawer; the bytes moved to the lazy chunk rather than disappearing. No
  public API or behaviour change.

## [0.14.0] - 2026-07-26

The third resolution wave for the July 18, 2026 deep audit — the menu family + toolbar sweep (19 items),
the form-primitives sweep (15 of 16 items) and three cross-cutting accessibility contracts: a consumer's
static `aria-label` / `aria-labelledby` / `aria-describedby` is now adopted instead of erased, and
`aria-readonly` is role-gated. Breaking changes in the menubar defaults, the separator emission policy,
the file-upload rejection payload, several public contexts, and the ARIA emitted by nine form hosts.

### Added

- **Search** — `Escape` clears a non-empty value (the native `<input type="search">` affordance),
  consuming the key only when it actually clears — an empty, disabled or read-only box lets it through to
  the enclosing overlay. The new `clearOnEscape` input (default `true`) opts out entirely, so a command
  palette inside a dialog dismisses on the first press.
- **Menu, select & combobox separators** — `<hr forMenuSeparator>`, `[forSelectSeparator]` and
  `[forComboboxSeparator]` gain `orientation` and `decorative` inputs, `role="none"` when decorative and
  an always-stamped `data-orientation`. All five separators in the library now share one emission policy.
- **Table & pane-resizer** — new teardown-safe revert channels: `[widthRevert]` on
  `[forTableColumnResizer]` (payload `TableResizeDescriptor`) and `[valueRevert]` on `[forPaneResizer]`
  (payload `number`) report the pre-drag value when a handle is destroyed mid-drag. They are callback
  inputs rather than outputs because an `output()` / `model()` emitter is already destroyed at teardown
  time. `<for-table-body>` binds `[widthRevert]` internally and folds the value back into
  `[(columnWidths)]`, so declarative consumers need no new wiring.
- **Menubar** — `provideForMenubarDefaults` can now tune the menu positioning (`sideOffset`,
  `collisionPadding`, …): the shell seeds from `MENU_POSITIONING_DEFAULTS` instead of hardcoded literals.
- **Button** — honours an enclosing `[forFieldset]`'s `disabled` through a new public `effectiveDisabled`.
- **Slider** — dev-mode `[forty-cdk/slider]` warnings for `min > max` and `step <= 0`.
- **Radio & toggle group** — `data-readonly` styling hooks on `[forRadio]` and `[forToggleGroup]`, the
  supported channel now that `aria-readonly` is gone from those roles.

### Changed

- **Accessibility (`aria-label`)** — **BREAKING.** 45 host bindings adopt a consumer's static
  `aria-label` instead of erasing it. An `[attr.aria-label]` binding resolving to `null` calls
  `removeAttribute`, so `<ul forListbox aria-label="Toppings">` previously ended up with **no** accessible
  name. On the six surfaces that also emit a generated `aria-labelledby` fallback, that fallback is now
  gated on the resolved name. Six hosts deliberately **keep** their computed name (`[forCalendarCell]`,
  `[forCarouselSlide]`, `[forCarouselIndicator]`, `[forCarouselRotationControl]`,
  `[forComboboxChipRemove]` and the date / time segments) because each is stamped per datum in a repeat or
  swaps with state; override those through their reactive `[ariaLabel]` input.
- **Accessibility (`aria-labelledby` / `aria-describedby`)** — **BREAKING.** The same adoption for all 18
  `aria-labelledby` hosts (the consumer's value **replaces** the library fallback) and all 4
  `aria-describedby` hosts (the consumer's value is **composed** first, since descriptions are additive).
  Markup that previously had its static value silently replaced now announces the consumer's name.
  `[forTooltipTrigger]` appends the open tooltip's id after a consumer hint instead of replacing it. The
  static-only boundary is unchanged: an `[attr.aria-labelledby]="expr"` property binding is not adopted.
- **Accessibility (`aria-readonly`)** — **BREAKING.** Nine hosts whose role does not support the property
  stop emitting it: `role="group"` on `[forSlider]`, `[forDateField]`, `[forTimeField]`,
  `[forDateRangeField]`, `[forTimeRangeField]` (plus both range endpoint groups) and `[forToggleGroup]`,
  and `role="button"` on `button[forToggle]`. Every one was an axe `aria-allowed-attr` violation; the
  announcement already lives where ARIA puts it (`role="slider"` on the thumb, `role="spinbutton"` on each
  segment, `role="radiogroup"` on the radio root). Style and assert on `[data-readonly]` instead.
- **Menubar** — **BREAKING.** The `closeDelay` input and its `ForMenubarDefaults` key are removed: the bar
  scheduled a hover-leave close with no focus check and stamped `'pointerDownOutside'`, so a wandering
  mouse unmounted a keyboard-focused menu and dropped focus on `<body>`. The APG Menubar pattern
  prescribes no hover-leave close, so the feature is gone rather than patched — hover-_switch_ between
  sibling triggers is unchanged. `ForMenubarDefaults` also gains two required keys.
- **Navigation menu** — **BREAKING.** `[forNavigationMenuTrigger]` no longer emits native `disabled`; the
  doubled reflection collapses to `aria-disabled`, and a root-disabled navigation menu stamps it on every
  trigger.
- **Dropdown menu** — **BREAKING.** `[forDropdownMenuTrigger]` no longer emits `aria-disabled` — one
  reflection channel, not two.
- **Menu, select & combobox separators** — **BREAKING.** None of the three emits the default
  `aria-orientation="horizontal"` any more; the ARIA default is omitted and the attribute is emitted only
  for `orientation="vertical"`. Selectors keyed on `[aria-orientation="horizontal"]` should move to
  `data-orientation`.
- **Menu close reasons** — **BREAKING.** `ForMenuCloseReason` and `MenuOverlayCloseReason` gain a
  `'hover'` member, so an exhaustive consumer `switch` sees a new case.
- **Menu context** — **BREAKING.** `ForMenuContext` gains `focusInitialEnabledItem(target)`, the single
  owner of the `'first' | 'last'` → focus-call mapping that was hand-written in three places. The contract
  already published the target vocabulary (`initialFocus` / `setInitialFocus`) but no way to act on it.
  Source-breaking for anyone implementing the interface themselves; `focusFirstEnabledItem` /
  `focusLastEnabledItem` stay as the granular pair.
- **Slider & combobox contexts** — **BREAKING.** `markTouched()` is removed from `ForSliderContext` and
  `ForComboboxContext` — nothing outside the owning primitive called either, and both revert to the
  inherited `protected` member. Select, time-picker, date-picker and number-input keep theirs (real
  external callers).
- **File upload** — **BREAKING.** `filesRejected` emits `ForFileUploadRejection[]` (`{ file, reason }`)
  instead of `File[]`.
- **Form contexts** — **BREAKING.** `ForFileUploadContext` gains `unregisterInput`,
  `ForNumberInputContext` gains `markTouched` and `ForSliderContext` gains `thumbBounds` — required
  members, so external implementers of those interfaces break.
- **Number input** — **BREAKING.** Keyboard stepping snaps to the step grid instead of precision-rounding:
  `ArrowUp` from `0.55` with `step=1` lands on `1`, not `1.55`. Off-grid page-sized travel follows the
  platform `HTMLInputElement.stepUp(n)` rule — snap to the adjacent grid point, discard the multiplier.
- **Slider** — **BREAKING.** `touch` emits on every touch-producing interaction (the once-guard is gone),
  matching the other 20 controls, and a `pointerdown` on the track or thumb is now `preventDefault()`ed —
  ancestor pointer-drag sessions stand down and no compat mouse events fire for that gesture.

### Fixed

- **Menubar** — the away-arrow on a plain item inside a nested submenu was a dead key: menu content is
  portaled to `<body>`, so the keydown never reached the bar. It now collapses every submenu level and
  switches to the adjacent menubar menu, both directions, RTL covered. `Enter` / `Space` / `ArrowDown` on
  an already-open trigger move focus to the first item (last for `ArrowUp`) instead of `preventDefault`ing
  into a no-op.
- **Menubar** — the same `[forMenuContent]` / `[forMenuItem]` markup no longer silently loses behaviour
  under a menubar: the six dismiss / auto-focus channels are declared on `ForMenubar` and forwarded, the
  Escape veto reads `VetoableNativeEvent` instead of raw `defaultPrevented`, and `registerContent` adopts
  a consumer's static `id`.
- **Menu (dropdown, context menu, submenu)** — an APG open key pressed on an already-open menu moves
  focus into the menu instead of being a consumed-but-dead keystroke that stranded focus on the trigger.
  `Enter` / `Space` on `[forDropdownMenuTrigger]` are handled on `keydown` and, per the APG menu-button
  pattern, only ever open — previously `Enter` on an open trigger fell through to the native click and
  closed the menu. Pointer click keeps its toggle semantics.
- **Dismissable layer** — a parent menu and one of its submenus mounted in the **same** render pass (a
  state-restore or hydration path) inverted the layer stack, because the two `afterNextRender` callbacks
  fire child-before-parent: the first focus inside the submenu then read as `focusOutside` on the parent
  and collapsed the whole chain. Nested layers now order by declared nesting depth; unrelated overlays
  keep plain LIFO, so a dialog opened from a submenu item still lands topmost.
- **Menu submenu** — the pointer paths route through the overlay pipeline instead of writing `open.set()`
  directly, so `lastCloseReason` is genuinely reset on every open and a programmatic open after a
  hover-close no longer inherits suppressed auto-focus.
- **Navigation menu** — hover handlers are gated by pointer type, so a touch press-and-hold no longer
  opens the panel mid-press and inverts it on the follow-up tap. `focusout` containment — plus the
  `'pointer'` dismiss channel and the Escape guard, all three now sharing one predicate — counts a panel
  rendered in an external viewport, so Tab into it keeps the panel open. The trigger finally honours the
  `item || menu` disabled merge its JSDoc promised.
- **Context menu** — a context menu is no longer named after its entire right-click region.
- **Toolbar** — `[forToolbarLink]` honours toolbar-level `disabled`: a disabled toolbar left links
  clickable, tabbable and unannounced, with arrow navigation dead around them. It now mirrors
  `ForToolbarButton` exactly, `stopImmediatePropagation` included.
- **Menus** — every focus move in the shared item list passes `preventScroll`.
- **Table & pane-resizer** — a resize handle destroyed mid-drag (its column dropped from
  `displayedColumns`, `resizable` toggled off) left the transient drag width committed and logged
  `NG0953: Unexpected emit for destroyed OutputRef`. Both resizers now cancel the pointer session on
  destroy and report the pre-drag value through the new revert channel; `Escape` / `pointercancel` keep
  reverting through `[(width)]` / `[(value)]` exactly as before.
- **Slider** — a track press focuses the thumb (the `pointerdown` is `preventDefault()`ed so the compat
  `mousedown` cannot clear the focus just set), and a thumb's `aria-valuemin` / `aria-valuemax` respect
  the neighbour gap enforced by `minStepsBetweenThumbs`, so assistive tech no longer announces a range the
  thumb cannot reach.
- **File upload** — under `multiple=false` the overflow files no longer vanish from both outputs: one
  source-ordered pass partitions them and the extras surface in `filesRejected` with reason `'multiple'`.
  Disabling mid-drag always resets `data-dragging` and the drag-depth counter. The input now unregisters
  on unmount, so an `@if`'d input no longer leaves `openFileDialog()` clicking a detached node.
- **Search** — the documented disabled / read-only no-op moved inside `clear()`, so every caller gets it.
- **Field** — the duplicate-control warning fires from a settled count, so two sibling `@if`s that
  transiently reach count 2 within one template pass no longer false-positive; all four slot warnings
  (control / label / description / error) share that path.
- **Number input** — the spinner buttons mark the field touched, so a pointer-only user no longer leaves
  it dirty-but-untouched with error display disengaged.
- **OTP input** — a rejected mid-string character preserves the caret: the pre-write selection is mapped
  through the filter and restored instead of being slammed to the end.

## [0.13.0] - 2026-07-24

The second resolution wave for the July 18, 2026 deep audit — three large sweeps across the date & time
family (including the shared field engines), select / combobox / listbox, and the overlay family
(dialog, drawer, toast, tooltip, hover-card), plus carousel, table, stepper and virtualization fixes.
Breaking changes in the date / time field value contract and contexts, select / combobox behavior, and
the tooltip / toast defaults.

### Added

- **Core (swipe dismiss)** — `SwipeDismissOptions` gains an optional `canBegin(detail)` pre-arm
  predicate, so a gesture can be vetoed before the pointer session arms — no pointer capture is taken
  and no post-release click trap is installed. The flick thresholds are now shared named exports:
  `FLICK_VELOCITY_PX_PER_MS`, `FLICK_STALE_VELOCITY_MS` and the pure `flickVelocity(raw, stale)` helper.
- **Core (accessible text)** — new `accessibleTextContent()` helper: an element's text content with
  `aria-hidden="true"` subtrees excluded.
- **Select** — new optional `selectedIndex` input: a virtualized open-time reveal hint that scrolls to
  the committed selection on first open (`[(value)]` stays authoritative).
- **Toast** — `ForToastRef.resetTimer()` restarts the auto-dismiss countdown.
- **Drawer** — `ForDrawerRef` gains `setActiveSnapPoint()` and a readonly `activeSnapPoint`, wired
  two-way through the outlet — programmatic parity with the declarative `[(activeSnapPoint)]`.
- **Hover-card** — ports tooltip's imperative `show()` / `hide()`, the `data-reduced-motion` reflection
  and the pointer-grace safe triangle.
- **Tooltip** — the public `scheduleOpen(reason)` threads the open reason.
- **Stepper** — `ForStepperContent` gains an optional `[step]` input declaring the panel's step index, so
  `data-state` / `inert` / `aria-hidden` / `aria-labelledby` follow the declared step rather than the
  panel's position among its siblings — the only way to pair panels when a middle one is `@if`'d out.
  Unbound, the positional contract is unchanged.
- **Virtualization** — `measureElement()` accepts `null` to trigger the virtualizer's eviction sweep for
  consumers doing manual dynamic measurement.

### Changed

- **Date & time fields** — **BREAKING.** Commit-on-settle: `value` / `(valueChange)` emit only on settled
  commits (segment completion / blur); mid-typing transients stay confined to the engine and are no
  longer observable. Blur flushes a pending transient as a settled, clamped commit, so a bound `minDate`
  / `maxDate` is never silently violated and the date-picker time bridge only ever sees settled values.
- **Date & time fields** — **BREAKING.** `data-empty` reflects the all-editable-segments-empty state (an
  AND across both endpoints for range fields) instead of `value() === null`.
- **Date & time fields** — **BREAKING.** `SegmentEditorContext` — and `ForDateFieldContext` /
  `ForTimeFieldContext` plus the range contexts that expose it — reach the per-segment methods through
  `ctx.delegate.*` (`SegmentEditorDelegate`) rather than directly on the context.
- **Date & time fields** — `Backspace` removes the last entered digit of the focused segment;
  `Delete` remains the whole-segment clear.
- **Combobox** — **BREAKING.** `[forComboboxAction]` dev-throws when used without a `[forComboboxList]`:
  `[forComboboxContent]` carries `role="listbox"`, so a `role="button"` placed directly inside it is an
  invalid listbox child. Wrap the options in a `[forComboboxList]` so the action becomes a sibling of the
  listbox.
- **Select** — **BREAKING.** The popup no longer returns focus to the trigger when dismissed by
  pointer-down-outside / focus-outside — focus follows where the user clicked, matching native
  `<select>`, popover, menu and the combobox picker (this reverses the narrow 0.9.0 select decision).
  Return-focus on selection / `Escape` / programmatic close is unchanged; modal select is untouched.
- **Select, combobox & listbox** — **BREAKING.** Option label and typeahead text exclude
  `aria-hidden="true"` subtrees, so a selected option's indicator glyph no longer breaks prefix matching
  (`[forListboxOptionIndicator]` is now `aria-hidden="true"` for parity). Consumer text marked
  `aria-hidden` is likewise excluded — the correct accessible-name semantics.
- **Tooltip** — **BREAKING.** The `hoverableContent` library default flips `false` → `true`, so tooltip
  content is hoverable by default (WCAG 1.4.13).
- **Toast** — **BREAKING.** A `duration` change while the toast is paused now applies on resume
  (reversing the earlier hold-until-restart behavior), and the auto-dismiss timer restarts on a dedupe
  re-show.
- **Dialog** — **BREAKING.** The declarative `[forDialog]` honors `provideForDialogDefaults`; it
  previously re-defaulted at the outlet and ignored the scope provider.
- **Drawer** — **BREAKING.** Internal composition surfaces changed: `ForDrawerRef`'s constructor gains a
  required third argument, `DrawerStackNode.side` is now a `Signal`, and the dead
  `DrawerStackNode.scaleBackground` field is removed.
- **Table** — **BREAKING.** `aria-multiselectable` is gated on mode: a `mode="table"` root no longer
  emits it under `selectionMode="multiple"` (WAI-ARIA permits the attribute only on selection-bearing
  composites — `grid`, `treegrid`, `listbox`, `tree`). Root-level twin of the 0.12.0 `aria-selected`
  gating.
- **Stepper** — **BREAKING.** `ForStepperContentHandle` gains a required `index: Signal<number>` member;
  a consumer implementing a custom content handle must supply it.

### Fixed

- **Date & time fields** — `granularity="day"` preserves the value's time-of-day, matching the calendar,
  instead of zeroing it.
- **Date & time fields** — `setDayPeriod` no longer fabricates an hour: an AM/PM chosen while the hour is
  empty stores the day period as its own nullable part.
- **Date & time fields** — segments accept Unicode digits (e.g. Arabic-Indic), and typed AM/PM matches
  non-Latin day-period names (午前 / 午後, 오전 / 오후, ص / م) with a Latin `a` / `p` fallback.
- **Date & time range fields** — `focus()` targets the first null endpoint.
- **Time picker** — around a DST spring-forward the slot list no longer duplicates labels or loses its
  single `aria-selected`: slots are generated off a DST-stable sentinel and grafted onto the value at
  activation, so activating a slot commits the time it displays.
- **Select** — typeahead cycles on a repeated keystroke and anchors at the active / selected option
  across all three paths (open, virtualized, closed) — the fix listbox already had.
- **Combobox** — virtualized inline completion resolves options outside the rendered window and never
  offers a disabled option.
- **Combobox** — the label cache keys by serialized value rather than the per-mount option id, so
  renaming an option's label between opens updates the chip and selected labels.
- **Combobox** — `Tab` off an action is guarded on `open()`, resolves a stale source id against the full
  collection, and keeps a just-disabled focused action in the ring; `Escape` on a chip closes an open
  popup, consistent with action `Escape`.
- **Listbox & combobox** — re-selecting the already-selected option no longer re-emits `valueChange`
  (the guard select already had).
- **Drawer** — a vetoed swipe (handle-only, or a scrollable region that is not at its edge) is declined
  before the pointer session arms, so it no longer captures the pointer or swallows the next click;
  `pointercancel` mid-swipe springs the drawer back instead of requesting a close; flick velocity is
  zeroed when the last `pointermove` is older than 100 ms; and the swipe-start snap cache is validated by
  dimension as the release path already did.
- **Drawer** — `[side]` and `[scaleBackground]` are reactive at runtime; the background-scale coordinator
  re-registers when the side flips.
- **Toast** — pausing at the expiry instant no longer sticks the toast open.
- **Tooltip** — a `'focus'` open is exempt from scroll suppression.
- **Hover-card** — traversing the gap between anchor and content no longer breaks at `closeDelay: 0`; the
  root owns the reconciliation, as in tooltip.
- **Carousel** — a drag starting on a scrollable slide that is not at its scroll edge is declined before
  the pointer session arms, so it takes no pointer capture and leaves the next click on that slide intact.
- **Virtualization** — `[forVirtualViewport]` sweeps detached recycled rows from the measurement cache
  once per render, so a monotonically scrolling list no longer retains one detached element plus a live
  `ResizeObserver` entry for every row scrolled past. Twin of the 0.12.0 table `measureRows` fix.
- **Stepper** — the trigger / panel ARIA pairing is keyed by step index rather than collection position,
  so a structurally hidden (`@if`) trigger or panel no longer shifts `aria-labelledby` / `aria-controls`
  past it, drops the whole `role="tablist"` out of the Tab order, or leaves two `tabindex="0"` entry
  points.

## [0.12.0] - 2026-07-23

The resolution wave for the July 18, 2026 deep audit — sweeps across the core state/navigation
utilities, core overlay infrastructure, the dismissable-layer, the static primitives, and the table +
virtualization primitives. Several breaking changes in `forty-cdk/core` and the
table / tabs / stepper / breakpoints primitives.

### Added

- **Tabs** — `ForTabsList` gains the uniform `ariaLabel` input, bound to `role="tablist"`.
- **Accordion & Pagination** — every disable-capable piece now reflects `data-disabled` (truthy-only)
  when effectively disabled, alongside the native `disabled` / `aria-disabled`, matching the disclosure
  precedent, so a disabled sibling can be styled off one attribute across primitives.
- **Core (drag)** — `createPointerDragSession` accepts an opt-in `cancelOnDestroy` flag that cancels an
  in-flight drag if the session is destroyed mid-gesture (default `false`, no change for existing callers).

### Changed

- **Core (roving tabindex)** — **BREAKING.** `reconcileRovingActive` and `ReconcileRovingActiveOptions`
  are removed from `forty-cdk/core`. Reconciliation is folded into `RovingTabindex` as a `linkedSignal`
  over a caller-supplied items signal, so a disabled / disconnected active handle now reconciles
  synchronously without a per-container reconcile `effect()`.
- **Core (a11y ids)** — **BREAKING.** `registerA11yName` / `registerA11yDescription` return a plain
  `string` (the generated id) instead of a decorative `Signal<string>`; host-bind `'[id]': 'id'` directly.
- **Core (collection / navigation)** — **BREAKING.** Removed the `readEntryGuarded` barrel alias (use
  `tryReadHandle`) and the `registerCollectionHandle` convenience overload.
- **Core (dismissable layer)** — **BREAKING.** A dismissable layer must now declare its channel ownership
  explicitly via a required `channels: readonly DismissableLayerChannel[]` field — it is no longer inferred
  from handler presence (the `handlesPointer` / `handlesFocus` getters are gone) — and the unused
  `DismissableLayerActivateOptions.onDismiss` callback is removed. `DismissableLayerChannel` is now
  exported from `forty-cdk/core`.
- **Tabs & Stepper** — **BREAKING.** Disabled triggers / steps stay in the roving cycle: `Arrow` / `Home`
  / `End` land on them (activation stays guarded) instead of skipping over them, so they are now
  focusable-but-inert, matching the WAI-ARIA APG. Listbox, toolbar, menubar and radio-group keep their
  disabled-skip navigation.
- **Stepper** — **BREAKING.** `ForStepperTriggerHandle` gains a required `index: Signal<number>` member;
  a consumer implementing a custom trigger handle must supply it.
- **Breakpoints** — **BREAKING.** Renamed to the standard defaults-provider scheme: `FOR_BREAKPOINTS` →
  `FOR_BREAKPOINTS_DEFAULTS`, `provideForBreakpoints` → `provideForBreakpointsDefaults`,
  `breakpointsTailwind` → `forBreakpointsTailwind`.
- **Table** — **BREAKING.** In `mode="grid"` / `treegrid`, `[forTableColumnResizer]` and
  `[forTableSelectAll]` emit `tabindex="-1"` and are reached via `Enter` / `F2` cell-entry, so the grid
  keeps a single tab stop instead of taking one `Tab` per resizable column.
- **Table** — **BREAKING.** Rows in `mode="table"` no longer emit `aria-selected` at all (it is gated to
  grid mode); style the falsy state on the attribute's absence, not `[aria-selected="false"]`.
- **Table** — **BREAKING.** `(columnReorder)`'s `from` / `to` are now indices in the full displayed
  column order (previously relative to reorderable cells only), so interleaved fixed columns no longer
  corrupt a `moveItemInArray`.
- **Table** — **BREAKING.** `[forTableRowSelector]` is now a focusable `role="checkbox"` — the incorrect
  `aria-hidden="true"` was dropped and it has a table-mode keyboard selection path.

### Fixed

- **Core (overlay)** — a leave animation defined on an inner panel rather than the overlay host is no
  longer cut short; the deferred-teardown path waits on `getAnimations({ subtree: true })`.
- **Core (focus trap)** — `FocusTrap` recomputes focusable / tabbable candidates on every read instead of
  caching them, so a container-external class / stylesheet / media-query change that hides a tabbable can
  no longer leave `Tab` able to escape the trap.
- **Core (drag)** — the post-drag click suppression only swallows a click within 2 px of the release
  point, so a release that produced no synthetic click (pointer released over an iframe / off-viewport)
  no longer eats the next genuine click.
- **Core (swipe dismiss)** — an off-axis wobble no longer kills a swipe: `onLift` may return `'skip'` to
  decline arming while keeping the press tracked, so an on-axis lift can still happen later in the same
  press.
- **Core (scroll dismiss)** — `ScrollDismissDispatcher` refcounts each registration independently, so
  registering the same callback twice yields two independent, idempotent teardowns.
- **Core (keyboard navigation)** — a backward looped move from the sentinel index clamps to the last
  index instead of overshooting.
- **Core (typeahead)** — keystrokes emitted during IME composition (`event.isComposing`) no longer
  pollute the typeahead buffer or move the active descendant.
- **Dismissable layer** — containment is stack-aware: an interactive Escape-only surface (a hover-card
  over a popover / menu) no longer leaks an "outside" dismissal to the layer below when the user clicks or
  tabs inside it. `Escape` also honors `event.defaultPrevented`, so an inner widget can cooperatively
  claim the key and keep its overlay open.
- **Tabs** — every trigger whose panel is registered emits `aria-controls` (previously only the selected
  trigger), and it still never dangles under the `@if(selected())` unmount pattern.
- **Stepper** — `navigate()` activates the correct step when a trigger is structurally hidden (`@if`),
  resolving the target by item index rather than trigger-collection position; and the progress
  `aria-valuenow` reaches 100 only at completion (divides by `total`, not `total - 1`).
- **Pagination** — `effectivePage` is read-only, so the page window / `aria-current` can no longer move
  without emitting `pageChange`; `count` / `siblingCount` / `boundaryCount` are coerced and clamped
  (NaN / ±Infinity / fractional / negative).
- **Avatar** — a late `load` / `error` from a replaced `src` can no longer settle the current request
  (guarded on `HTMLImageElement.complete`), and a garbage `fallbackDelayMs` coerces to the scope default.
- **Table (virtualization)** — a `measureRows` table no longer leaks detached rows: the measure seam
  triggers the virtualizer's eviction sweep, and retained (focused / reordering) out-of-window rows are
  positioned from their measured size instead of the raw estimate.
- **Table (virtualization)** — cross-window keyboard navigation steps over disabled placeholder /
  skeleton cells, and a pending cross-window target is cleared on the next grid key and clamped to the
  loaded prefix, so a late page load never steals focus mid-typing.
- **Table** — loading skeleton cells are stamped `disabled` with coherent row counts, and the
  interactive-descendant guard (for row activation / selection / sort) now also recognizes `label`,
  `contenteditable`, media controls, and interactive ARIA widget roles.
- **Table** — `Space` / `Enter` on a column resize handle inside a sortable header no longer also
  triggers the sort; `Ctrl+Home` resolves the same target in virtualized and non-virtualized modes; and
  `[(columnWidths)]` gains a removal path (a `removeColumnWidth` context method clears the
  `--for-table-col-*-width` var on reset / remove / unmount).
- **Table** — column names are validated at the CSS-interpolation choke points, throwing a dev-mode
  `[forty-cdk/table]` error on an unsafe name.

### Performance

- **Core (flat hierarchy)** — membership is computed in a single O(n) level-counter pass (was O(n²) on
  the table hot path); behavior is unchanged.

## [0.11.1] - 2026-07-23

### Fixed

- **Core (focus)** — CSS-hidden elements no longer count as focusable. `FocusTrap` and the
  focusable-descendant check now share one candidate filter, so a tab panel whose only focusable child
  is CSS-hidden is reported empty and `ForTabsContent` gives it `tabindex="0"` again.
- **Core (positioning)** — changing an overlay's positioning config while it stays open cancels the
  in-flight positioning run, so a superseded run no longer writes stale `translate` / `data-side` /
  arrow position. `onFirstPosition` now fires once per open cycle rather than once per positioning run.
- **Core (number parsing)** — the numeric-keypad `.` is treated as the decimal separator in locales
  whose decimal separator isn't `.` (e.g. `1.5` typed on the numpad in `de-DE` parses as `1.5`, not
  `15`).
- **Collection** — the collection observer re-anchors after its host is re-parented in the DOM, so
  registration order stays correct when a host element moves.
- **Live announcer** — live regions are exempt from the modal `inert` pass, so toasts and other
  announcements are still spoken over an open modal instead of being silenced.
- **Live announcer** — the announcement generation counter is scoped per region, so a rapid burst in
  one region no longer cancels a concurrent announcement in another.
- **Stepper** — server-side rendering renders the active step. The item, trigger and content register
  synchronously instead of in `afterNextRender`, so the initial SSR markup reflects the active step
  rather than the completed state.
- **Combobox** — `Escape` on a focused combobox surface closes the popup instead of falling through to
  an enclosing dismissable layer.
- **Combobox** — removing a selected chip no longer dismisses the open panel.
- **Drag & drop** — pressing `Escape` mid-drag cancels the drag while keeping the enclosing overlay
  (dialog / popover) open; the key is consumed at capture phase instead of bubbling to the dismissable
  layer.
- **Dialog & drawer** — return focus survives a close→open modal swap in a single change-detection
  pass. The return-focus target is resolved at close time — with an optional `returnFocusTarget`
  override threaded through the dialog and drawer managers — so focus no longer falls to `<body>` after
  a confirm-step or wizard hand-off.
- **Date field** — February 29 can be typed in natural locale order again; the leap-day resolver no
  longer re-clamps the day against a non-leap reference year.
- **Table** — a click that lands on an SVG icon (or its `<path>`) inside a consumer-placed control (an
  icon `<button>` or `<a>`) in a selectable row's data cell no longer also toggles the row's selection;
  the inner-control guard now matches SVG click targets.
- **Signal forms** — the `forSingleValueField` proxy is introspection-coherent: `in`, `Object.keys`,
  spread and `getOwnPropertyDescriptor` delegate to the wrapped field instead of reporting no members,
  and delegated members keep their signal brand.

## [0.11.0] - 2026-07-18

### Added

- **Table (declarative layer)** — declarative **column reordering** through `<for-table-body>`: mark a
  column `reorderable` on its `ForColumnDef`, drop a `[forColumnDragPlaceholder]` template, and the body
  wires the drag-reorder header (single grid tab stop, inherited keyboard lift) and emits `(columnReorder)`.
- **Table (declarative layer)** — **per-column resize** options forwarded from each `ForColumnDef`
  (`resizeMin` / `resizeMax` / `resizeStep`, `autoFit`, `fitIncludesHeader`), plus a `[(columnWidths)]`
  two-way model on the body that seeds the resize handles and collects width changes in one serializable
  binding.
- **Table (declarative layer)** — **column-shaped placeholder rows**: a `placeholderCells` flag on
  `[forRowDef]` stamps one disabled skeleton cell per column (each from the def's `[forPlaceholderCell]`),
  keeping the grid rectangular and stepped over by roving navigation — for interleaved / trailing loading
  states, alongside the existing full-span variant rows.
- **Table (declarative layer)** — **variable row heights** in the virtualized body via a `measureRows`
  input; the `TableVirtualWindow` seam gains `measureRow(el)` so measured heights feed the virtualizer
  instead of a fixed row size.
- **Table (declarative layer)** — **whole-row interaction hooks** for navigation-list tables: an
  `interactiveRows` opt-in surfaces `(rowActivate)` / `(rowContextMenu)`, and `[rowClass]` / `[rowAttrs]`
  apply per-datum styling and attributes to the stamped rows. Interactive descendants (a per-row actions
  button or link) own their own events and do not trigger row activation.
- **Table (declarative layer)** — cell-template **type narrowing** and styling seams: `[forRowCellWhen]` /
  `[forDataCellUnless]` type-guard inputs narrow the `let-row` context, and `headerClass` / `cellClass` on
  `ForColumnDef` add a class to the stamped header and data cells.
- **Table (declarative layer)** — `<for-table-body>` registers its own `rows().length`, so the table's
  `rowCount` is derived automatically; the root `[rowCount]` becomes an optional override instead of a
  required duplicate binding.

### Fixed

- **Table** — a click on consumer-placed interactive content (a per-row action `<button>`, an `<a href>`,
  an `<input>`) inside a selectable row's data cell no longer also toggles the row's selection; the click's
  origin is checked so the inner control owns its event.

## [0.10.0] - 2026-07-17

### Added

- **Table (declarative layer)** — a new `ForColumnDef` + `<for-table-body>` layer over the raw cell primitives: declare each column once and the body renders its header and data cells, auto-wiring sort and resize (selection stays consumer-placed via `rowKey`). Dropping `[forTableVirtualized]` on the same table now windows the rows automatically — no `#v` ref, manual sizer, `@for` window, or `[virtualIndex]` binding (fixed-size rows, height in CSS). `[forRowDef]` + `[forRowCell]` render a full-span variant row (group headers, section separators, summary / empty-state) for the data a `[when]` predicate matches: a presentational, non-selectable cell that still counts towards `aria-rowindex` / `aria-rowcount`, is stepped over by the roving 2D grid, and composes with virtualization.
- **Table** — the virtualization-seam types (`TableVirtualWindow`, `TableVirtualRow`) are exported from the `forty-cdk/table` barrel, so a consumer can type against the window the body publishes.
- **Combobox** — `[forComboboxAction]`, a `role="button"` affordance pinned inside the popup that never joins the option / value collection and is keyboard-reachable through a Tab-into-actions ring.

### Changed

- **Core** — **BREAKING.** The legacy `startPointerResize` transport (and its `PointerResizeConfig` type) is removed from `forty-cdk/core`. `ForPaneResizer` and `ForTableColumnResizer` now ride the shared `createPointerDragSession`, inheriting its post-drag click suppression and Escape-to-cancel. A consumer that imported `startPointerResize` directly should migrate to `createPointerDragSession`.

### Fixed

- **Table** — `Enter` on a sortable grid header cell commits the sort instead of also entering a co-located column resizer / reorder handle, and `Space` / `Enter` split correctly when sort and drag-reorder share the same header (`Space` lifts the column for reorder, `Enter` sorts).
- **Table** — a row without a bound value no longer emits `aria-selected="false"`; the attribute is dropped entirely on non-selectable rows.
- **Progress** — `getValueLabel` is fed the sanitized effective max, so a custom value label reflects the clamped range.
- **Drawer** — the drag handle sets `touch-action` / `user-select` (with a `-webkit-user-select` fallback for older WebKit) so a mouse or touch drag on the handle no longer selects text.
- **File Upload** — an all-rejected dialog (browse) selection now clears the native input, so a native form submission can't ship a file the primitive already rejected; a drop never wipes a prior valid dialog selection.

## [0.9.0] - 2026-07-07

### Added

- **Menu** — an opt-in `fallbackAxisSideDirection` input (default `'none'`) on the three menu roots, forwarded through `FloatingConfig` into `flip()`, so a side-anchored submenu whose preferred axis overflows on both sides can drop to a perpendicular axis to stay inside the viewport.

### Changed

- **Table** — **BREAKING.** In `mode="grid"` / `treegrid`, a row-reorderable table's rows no longer form independent tab stops — they yield to the composite grid's single tab stop (WAI-ARIA Data Grid contract), and keyboard reorder now starts from a focused **cell**: `Ctrl`/`Cmd` + `Space` lifts the enclosing row (was plain `Space` on a focused row). The static `mode="table"` and pointer reordering are unchanged.

### Fixed

- **Popover** — an outside-interaction close (pointer / focus outside) no longer returns focus to the trigger, so a stacked tooltip anchored to that trigger does not reopen.
- **Dismissable-layer** — outside pointer, focus, and Escape events are routed per channel, so an Escape-only layer no longer swallows outside-pointer / focus dismissal meant for the layer below it.

### Performance

- **Calendar / Date Adapter** — `Intl.DateTimeFormat` is memoized per `(locale, options)` on each adapter instance, so repeated formatting reuses the same instance instead of re-resolving the ICU pattern on every `format()` — cutting the cost that dominates time-picker slot rebuilds and calendar grid rendering.

## [0.8.0] - 2026-07-06

### Added

- **Breadcrumbs** — the navigation landmark `aria-label` is now localizable per scope, so `provideForBreadcrumbsDefaults` translates it in place.
- **Calendar / Date Adapter** — `ForCalendar` gains a `locale` input and the date adapters format value labels locale-aware, so month/weekday labels and the displayed value follow the configured locale.
- **Date Picker** — a `locale` input for the displayed value, matching `ForCalendar`.
- **Dialog / Drawer** — `open()` accepts an opt-in `injector`, so a single programmatic open can resolve per-scope defaults and dependency injection from the caller's context.
- **Search / Stepper** — the `[forSearchClear]` `aria-label` and the `[forStepperProgress]` `aria-valuetext` are now localizable through scope defaults, completing the accessible-string i18n rollout.
- **Select** — multi-select range keyboard (Shift + Arrow, Shift + Home/End, Ctrl/Cmd + A) on the non-virtualized listbox.
- **Select / Listbox / Combobox / Tree** — a new optional `[dataVersion]` input plus an `invalidateSnapshot()` method, so a same-length dataset re-sort or refresh purges stale off-window entries instead of misdirecting navigation.
- **Time Range Field** — opt-in overnight ranges, where an end earlier than the start is treated as crossing midnight.
- **Drag & Drop** — `[forDraggable]` reflects `data-highlighted` when it is the roving-active candidate (parity with every other roving-item primitive), and `FOR_DROP_LIST_ROVING_DELEGATE` gains an optional `isItemHighlighted` member so a composing widget can govern the highlight alongside the tab stop.
- **Core** — `findFirstFocusable` and `FOCUSABLE_SELECTOR` are exported from `forty-cdk/core`, so a primitive whose focus-finding needs differ from `FocusTrap`'s can reuse the canonical contract instead of inlining a private copy.

### Changed

- **Radio Group** — **BREAKING.** `ForRadioGroup.value` is now `model<string | null>` defaulting to `null` (was `model<string>('')`) and implements `FormValueControl<string | null>`, so "nothing selected" is `null` and a form model can distinguish it from a real empty string. `ForRadioGroupContext.value` is retyped `Signal<string | null>`.
- **Meter / Progress** — **BREAKING.** `value` is downgraded from a two-way `model()` to a one-way `input()`; the `[(value)]` binding and the implicit `valueChange` output are removed, since both are display-only. One-way `[value]` is unchanged.
- **Avatar** — **BREAKING.** `ForAvatarImage`'s `(loadStatusChanged)` output is renamed to `(loadStatusChange)` (present tense, matching the rest of the library's outputs).
- **Public contexts** — **BREAKING.** The writable `ModelSignal` members leaking through eight exported `*Context` interfaces (select, combobox, popover, menubar, navigation-menu, toggle-group, menu-radio-group, time-picker) are retyped to read-only `Signal`, so a custom piece can no longer bypass the root's guards via `ctx.value.set` / `ctx.open.set` / `ctx.query.set`. `ForPopoverContext` gains an explicit `close()` mutator for the one piece that wrote its model directly.
- **Table** — **BREAKING.** `ForTable` is now generic (`ForTable<T>`) and its selection model is renamed `selection` → `value` for family consistency; the drag-drop `ForDragDropEvent<T>` drops its decorative generic, so a BYO-data `[forDropList]` types `item` as `unknown`.
- **Search** — **BREAKING.** `[forSearchClear]` no longer takes the `[forSearch]` instance through a selector input. Wrap the field and the clear button in a new `[forSearchGroup]`, which bridges the two (mirroring `number-input`'s group token); the exported `ForSearchContext` surfaces read-only signals plus `clear()` / `focusInput()`.
- **Date Picker** — **BREAKING.** The non-form range mode is retired: the `selectionMode` input, the `range` model, its `rangeChange` output, and the inherited `rangeSeparator` input are removed. Use `ForDateRangePicker` (which implements `FormValueControl<DateRange<D> | null>`) for date-range selection.
- **Calendar** — **BREAKING.** A second range click before the anchor now commits the inverted range `[click, anchor]` — honouring the hover preview (WYSIWYG) — instead of discarding it and re-anchoring.

### Fixed

- **Core (state / collections / navigation)** — SSR resolves the ambient text direction server-side, so a `dir="rtl"` document hydrates without mismatch; `snapToStep` rounds to the finer of the step/min decimals; the virtualized navigator no longer settles `aria-activedescendant` on a freshly-mounted disabled option; the collection observer watches up to the hosts' deepest common ancestor, so intermediate-wrapper reorders are detected; and modifier keydowns (Meta/Ctrl/Alt) no longer flip input modality to keyboard.
- **Core (overlay infrastructure)** — the listbox overlay bails when already closed, so a Tab-commit close reason survives a late `focusin`; the focus trap keys its Tab cycle off tabbable elements (skipping `tabindex="-1"` roving items), adds `iframe` / `summary`, skips return-focus to a disconnected target, and keeps focus in place on a surface with no tabbables; an item-aligned Select no longer flashes at the viewport origin during its exit animation; infinite host animations no longer strand overlay teardown; and the dismissable-layer `focusin` listener runs on the capture phase, so an app-level `stopPropagation` can't disable focus-outside dismissal.
- **Date Field / Calendar** — `NativeDateAdapter` builds years 1–99 literally and preserves the wall-clock time across `addDays` / `addMonths` / `addYears` / `setTime`; flat keyboard moves (arrows, `Home`, `End`) clamp into `[min, max]`; a persistently mounted calendar's `today()` follows the clock across midnight; and a partially typed segment digit is dropped on blur instead of being left painted.
- **Progress** — indicator `data-max` / `data-min` parity with the root, and a localizable completion announcement.
- **Select / Listbox** — scroll the range-focused option into view, and guard the virtualized multi-select range keys.
- **Calendar** — retain focus on bound-disabled prev / next / view-trigger buttons instead of ejecting it to the document.
- **Table** — a single tab stop for a column-reorderable grid; `Enter` / `F2` cell-entry now shares the focus-trap finder, so it skips CSS-hidden widgets and recognizes the full focusable set.
- **Combobox** — purge removed options from the inline completion.
- **Number Input / Core** — keep incremental edits of grouped values, and parse spaced-literal number formats in fr-style locales.
- **File Upload** — enforce `accept` on the dialog (browse) path, not only on drop.
- **Button / Avatar** — Space activates on `keyup` rather than `keydown`, and the avatar image decode is guarded after destroy.
- **Toggle / Toolbar** — drop the native `disabled` attribute on roving items and restrict the host selectors.
- **Meter / Progress** — a coherent sanitized ARIA range and a uniform `ariaLabel`.
- **Core** — read the navigator's pending slot untracked, so the adapter bridge effect no longer self-invalidates and double-runs across Select / Listbox / Tree / TableVirtualized.

### Performance

- **Virtualization** — memoize the computed virtual items, so an identical scroll window skips re-rendering the row set.
- **Collection / Slider** — epoch-based membership tracking and a cached track rect.
- **Drag & Drop** — cache the drag geometry once at lift instead of recomputing it on every pointer move.
- **Virtualization / Table** — row and virtual reorder attach their `document` pointer listeners on drag start and detach on drag end, so there are none at rest.

## [0.7.0] - 2026-07-04

### Added

- **Accordion** — `ForAccordion` gains a root `disabled` input that disables every item at once (an _effective_ disabled OR'd into each item, so per-item `[disabled]` is no longer needed), reflected as `data-disabled` on the root and exposed on the context.
- **Combobox** — the clear button and chip group `aria-label`s are now localizable per scope. `ForComboboxClear` gains an `ariaLabel` input, and `ForComboboxDefaults` adds `clearAriaLabel` (`'Clear'`) and `chipsAriaLabel` (`'Selected items'`), so `provideForComboboxDefaults` translates every combobox clear button / chip group in a scope at once.
- **Menu** — `[forMenuRadioGroup]` can now be given an accessible name by a projected `[forMenuGroupLabel]`, wiring `aria-labelledby` with the same mechanism `[forMenuGroup]` already uses.

### Changed

- **Overlay managers (Dialog / Drawer / Toast)** — **BREAKING.** The three imperative managers are unified onto one contract:
  - `OverlayRef.closed` now resolves `{ reason, result }` (was `R | undefined`), so a programmatic `close(value)` is distinguishable from an Escape / backdrop / close-button dismissal. `ForDialogRef` / `ForDrawerRef` type `reason` as their respective close-reason union.
  - `injectDrawerData<T>()` now returns `T | null` (was `T`), matching `injectDialogData` and the runtime.
  - Config callbacks renamed to mirror the declarative outputs: `ForDrawerOpenConfig.onDrag` / `onRelease` / `onActiveSnapPointChange` → `dragMove` / `release` / `activeSnapPointChange`, and `ForToastConfig.action.onClick` → `activate`.
  - `ForDialogDefaults` gains the shared behavior keys `modal` / `dismissible` / `returnFocus` / `initialFocus`, resolved by `ForDialogManager`, matching what `ForDrawerDefaults` already exposed.
- **Contract & context types** — **BREAKING.** The range value type moves to `forty-cdk/core` and is renamed `CalendarDateRange<D>` → `DateRange<D>` (no compat alias). Cross-primitive contract and context types (e.g. `VetoableEvent` / `VetoableNativeEvent`, `FloatingSide` / `FloatingAlign`, `DateAdapter` / `TimeCapableDateAdapter`, `SegmentType`, and the roving / menu / segment coordination types surfaced through the `FOR_*_CONTEXT` tokens) are now re-exported from each primitive's own entry point, so advanced-composition consumers import them from the entry they already use instead of the no-semver-guarantees `forty-cdk/core` barrel.

### Fixed

- **SSR** — server-side rendering no longer runs browser-only side effects (floating positioning, focus traps, timers) during the initial render.
- **Menu / Menubar / Context Menu / Navigation Menu** — context-menu now binds the trigger id for the menu's `aria-labelledby` and adds a pointer long-press fallback for touch; menubar gets orientation-aware trigger keys, anchored/cycling typeahead, and a guarded hover-keepalive detach; navigation-menu scopes Escape to focus within the nav; menu skips return-focus on outside-interaction closes and stops Space from activating an item mid-typeahead.
- **Combobox** — ignores keydown during IME composition; inline-completes against the active option; focuses the trigger before Tab-closing in the picker anatomy; corrects virtualized `aria-posinset` / `aria-setsize`.
- **Select** — purges removed options from the snapshot; scrolls the selected option into view on open; dev-throws on `selectionFollowsFocus` + virtualization; `onFocusOut` now checks the wrapper rather than the trigger.
- **Listbox / Tree** — dev-throw on `selectionFollowsFocus` + virtualization; tree keeps a tab stop when selection points to an unrendered node, and fixes virtualized resume, the multi-select guard, and drag handles.
- **Radio Group** — four-cursor arrow navigation and readonly focus move; keeps a tab stop when the selected radio is disabled.
- **Tooltip / Hover Card** — Escape dismissal, a touch guard, and shared scroll-dismiss.
- **Toast** — announces via pre-existing live regions instead of creating its own.
- **Table** — grid header-row ARIA, page-move keys, and a composite tab stop.
- **Pagination** — reconciles the current page against the count via `effectivePage`.
- **Scroll Area** — focusable viewport so keyboard scrolling works.
- **Virtualization** — fixes the row-content Space/Enter seam and `scrollMargin`.
- **Drag & Drop** — connected auto-scroll, lifted Home/End, and flick; cancels the drag when the lifted item is destroyed; core pointerId filtering, swipe hygiene, and settle duration.
- **Slider** — `touch-action` on the thumb/resizer and a step-rounded clamp.
- **Stepper** — `role="presentation"` on the item in interactive mode.
- **Field** — error docs, `aria-describedby` composition, and slot counting.
- **Form primitives** — focus-on-error rollout across the form family.
- **File Upload** — enforces `accept` on drop and emits `filesRejected`.
- **Number Input** — parses percent input back to the fraction; guards name double-submit and step precision; core now parses negatives written with U+2212 / a fullwidth minus.
- **Date Field / Date Picker** — don't clamp mid-typing compositions; don't leak transient time nulls or the sentinel date.
- **Date Range Field / Time Range Field** — reflect `data-invalid` when the endpoints are out of order.
- **OTP Input** — reconciles the input on blur after an external reset.
- **Dialog** — exempts the backdrop from the dismissable layer.
- **Overlay Manager** — guards the synchronous tick against `NG0101`.
- **Focus Trap** — skips CSS-hidden elements when trapping focus.
- **Typeahead (core)** — diacritics-insensitive matching.

## [0.6.0] - 2026-07-02

### Added

- **Table** — opt-in double-click auto-fit on the column resizer sizes a column to its widest data cell. `fitIncludesHeader` (paired with `[forTableColumnLabel]`) makes the fit also account for the header label width, and `fitToContent()` is exposed via `exportAs` for programmatic use.
- **Toast** — toast viewports now coexist with an open modal dialog / drawer instead of being trapped behind it. `ForToastDefaults.overModal` (`'peer'` | `'inert'`) chooses, per scope, whether toasts stay interactive above the modal or become inert while it is open.
- **Tooltip** — dismisses on pointer press (a new `'press'` close reason for instant teardown) and now opens on focus only for keyboard focus, not pointer focus.
- **Virtualization** — `ForVirtualReorder` brings keyboard- and pointer-driven windowed drag-reorder to plain `*forVirtualFor` lists.
- **Drag & Drop** — a single drag gesture can scrub-reorder onto far, not-yet-rendered virtualized rows by holding Shift near the viewport edge to window through the list.

### Fixed

- **Listbox** — a listbox rendered with a pre-seeded selection no longer triggers an `NG0950` error on first render.

## [0.5.0] - 2026-06-25

### Added

- **DatePicker** — `ForDateRangePicker` (`[forDateRangePicker]`): the form-capable range root, implementing `FormValueControl<CalendarDateRange<D> | null>`, so a date range inside a form auto-wires with `[formField]` instead of being hand-wired through the plain `[(range)]` model exposed by `ForDatePicker[selectionMode="range"]`.
- **DateRangeField** — new `forty-cdk/date-range-field` entry point. Headless, segmented, spin-editable date **range** input: two labelled `role="group"` endpoints (start / end) of locale-ordered spinbutton segments nested in one outer group, implementing `FormValueControl<CalendarDateRange<D> | null>`. The committed value stays `null` until both endpoints are fully entered and ordered (`start <= end`); a half-entered or out-of-order range never reaches the form.
- **TimeRangeField** — new `forty-cdk/time-range-field` entry point. The time-of-day analog of DateRangeField: two endpoints of spinbutton time segments anchored on a DST-stable sentinel date, implementing the same `FormValueControl<CalendarDateRange<D> | null>` contract. Requires a time-capable adapter (`provideInternationalizedDateTimeAdapter()` or `provideNativeDateAdapter()`) and throws a descriptive error if a day-only adapter is active.

### Fixed

- **Tooltip** — dismisses when an ancestor scrolls, without lingering at the stale position or flickering back open.
- **Hover Card** — dismisses on ancestor scroll without lingering or reopen flicker, matching the tooltip's behavior.
- **Combobox** — the active option is now scrolled into view after the content portal mounts, so opening an editable combobox with a pre-selected value reveals that option instead of leaving it off-screen.
- **Drag & Drop** — a drag stands down when the initiating `pointerdown` was already `defaultPrevented`, so it cooperates with consumers that handle the pointer first.

## [0.4.0] - 2026-06-24

### Added

- **Tree** — `ForTreeNodeDrag` drag announcements are now i18n-configurable, so the live-region messages for lift, move, drop, and cancel can be localized through the defaults provider.
- **Listbox** — `ForListboxReorder` drag announcements are now i18n-configurable, matching the tree's localizable live-region messages.

### Fixed

- **Tree** — a vetoed (canceled) drop now keeps its invalid-drop announcement instead of being silently swallowed, so the screen reader still reports that the drop was rejected.
- **Table** — the column resizer now measures the header cell via dependency injection rather than DOM traversal, making the measured width robust to wrapper markup.

### Performance

- **Drag & Drop** — pointer-move resolution is coalesced to a single animation frame, cutting redundant drop-target recomputation during fast drags.

## [0.3.0] - 2026-06-23

### Added

- **Breakpoints** — new headless, signal-first viewport breakpoint observer. Configure the breakpoint map once with `provideForBreakpoints` (defaulting to the Tailwind scale) and read reactive `Signal<boolean>` queries anywhere via `injectBreakpoints()`. It is a reactive utility, not a UI primitive — no DOM, ARIA, or template — and is zoneless- and SSR-safe.
- **Listbox** — `ForListboxReorder` coordinator makes listbox options keyboard- and pointer-reorderable on top of selection, reusing the shared drag-drop transport.
- **Combobox** — the overlay's `sideOffset` and `collisionPadding` are now tunable through the defaults provider, so a consumer scope can override the positioning without re-binding the inputs at every call site.

### Changed

- **BREAKING — per-primitive import surface.** `forty-cdk` now ships as per-primitive secondary entry points (the `@angular/cdk` model). Import each primitive from its own subpath — `import { ForButton } from 'forty-cdk/button'`, `import { ForDialog } from 'forty-cdk/dialog'` — and shared infrastructure from `forty-cdk/core`. The single `forty-cdk` barrel no longer re-exports the primitives, so a bundler code-splits each route down to only the primitives it imports instead of pulling the whole library through one module. Migration: rewrite every `from 'forty-cdk'` import to the matching `forty-cdk/<primitive>` subpath (the `@internationalized/date` adapters stay at `forty-cdk/internationalized-date`, the virtualization core at `forty-cdk/virtualization`).

## [0.2.0] - 2026-06-22

### Added

- **Tooltip** — imperative `show()` / `hide()` methods for programmatic control beyond hover and focus. `show()` respects `openDelay` and the `disabled` / `showOnOverflow` gates; `hide()` respects `closeDelay` and disarms the hoverable-content grace bridge. `[(open)]` stays the instant, unconditional escape hatch.
- **Toast** — `animateLeave` programmatic exit-animation hook, so a toast dismissed from code can play its leave animation instead of tearing down synchronously.
- **Drag & Drop** — new `[forFreeDrag]` free-drag primitive: a boundary-confined draggable with `lockAxis`, `disabled`, a restorable two-way `[(position)]`, and an optional `rootElement` drag handle.
- **Drag & Drop** — `"mixed"` drop orientation for wrapping grids, reordering by both row and column.

### Fixed

- **Search** — clearing now resets the native input value, not just the model, so the field box is visibly emptied.

## [0.1.0] - 2026-06-21

First minor release. From this version on, `forty-cdk` follows a `0.MINOR.PATCH`
scheme while pre-1.0: feature and breaking changes bump the minor (`0.x.0`),
bugfixes bump the patch (`0.x.y`). This keeps the npm caret (`^0.1.0`) flowing
patches automatically while holding back across a minor that may carry breaking
changes.

### Added

- **Breadcrumbs** — new headless primitive for breadcrumb trails, following the WAI-ARIA breadcrumb pattern.
- **Search** — new headless search-field primitive.
- **Pagination** — new headless pagination primitive.
- **FileUpload** — new headless file-upload primitive, including directory (folder) upload support.
- **Button** — new `ForButton` interaction primitive, backed by shared focus-visible / pressed / hovered interaction-state helpers.
- **Tooltip** — `showOnOverflow` and `hoverableContent` options.
- **Listbox / Select / Combobox** — `PageUp` / `PageDown` keyboard navigation.
- **Textarea** — opt-in autosize on `ForTextarea`.
- **Table** — `firstClickDirection` on sortable column headers, and the virtualization `range` is now exposed on `ForTableVirtualized`.
- **DatePicker / TimePicker** — an `anchor` part for positioning against the field box, and `FOR_TIME_VALUE_SOURCE` is exported so wrappers can supply the time value.
- **Tree** — drop-indicator hook for tree-node drag & drop.
- **A11y** — `data-reduced-motion` hook on tooltip and popover.

### Changed

- **BREAKING — Virtualization moved to the `forty-cdk/virtualization` secondary entry point.** The windowing core (`injectVirtualizer`), the declarative `[forVirtualViewport]` + `*forVirtualFor` layer, infinite-scroll detection (`injectInfiniteScroll`), the `[forTableVirtualized]` companion, and their related types / context now ship from `forty-cdk/virtualization` instead of the main `forty-cdk` entry point. This isolates `@tanstack/virtual-core` to its own bundle chunk, so apps that don't virtualize — and lazy routes that don't, even when a sibling route in the same app does — no longer pull it into the shared `forty-cdk` chunk. **Migration:** update imports of `injectVirtualizer`, `ForVirtualViewport`, `ForVirtualFor`, `injectInfiniteScroll`, `ForTableVirtualized` (and their related types) from `'forty-cdk'` to `'forty-cdk/virtualization'`. No API shapes changed.
- **Table** — `ForTableColumnReorder`'s wrapped drop list now defaults to a horizontal orientation.

### Fixed

- **Tooltip** — a tap no longer opens the tooltip on touch.
- **Combobox** — the active descendant no longer re-scrolls when options are appended, and hover is suppressed during keyboard-driven scrolling.
- **Table** — the column resizer's `aria-valuenow` is now derived from the measured column width.
- **Drag & Drop** — `dragDisabled` now fences the live-sort placeholder.
- **NumberInput** — fractional stepping (e.g. a `0.1` step) no longer emits floating-point artifacts such as `0.30000000000000004`; emitted values are now rounded to the step's precision, matching the slider.

## [0.0.4] - 2026-06-19

### Added

- **Table / DataGrid** — new headless primitive implementing the WAI-ARIA Grid and Treegrid patterns. A single role-as-mode core (`table` / `grid` / `treegrid`) provides structure, roles, and sticky headers; grid mode adds 2D keyboard navigation with roving tabindex; and the anatomy layers on row selection (a shared `SelectionModel`), sortable column headers (`aria-sort` + `sortChange`), column resizing, column / row reordering, expandable hierarchical rows in treegrid mode, and row virtualization with keyboard navigation past the rendered window.
- **Virtualization** — new headless windowing core (`injectVirtualizer`), a declarative `[forVirtualViewport]` + `*forVirtualFor` layer, and infinite-scroll detection. Combobox, Listbox, Select, and Tree gain opt-in virtualized windowing on top of the shared core.
- **Tree** — tree-node drag & drop for reordering and re-parenting nodes.
- **Drawer** — modal, region-scoped overlay that traps focus and locks body scroll within a container element.
- **Drag & Drop** — boundary constraints and an axis lock for pointer drag.
- **Carousel** — i18n hook for localizing the default slide and indicator labels.

### Changed

- **Angular** — minimum supported peer version raised from `^22.0.0` to `^22.0.1`.
- **@tanstack/virtual-core** — added as an auto-installed, tree-shakeable runtime dependency backing the new virtualization core.

### Fixed

- **Floating** — `transform-origin` and `data-side` / `data-align` are now retained through `animate.leave`, so anchored overlays keep their exit-animation origin and direction.
- **HoverCard** — a `closeDelay` of `0` no longer flickers open / closed when the pointer crosses overlapping content.
- **Drag & Drop** — the synthetic click that follows a pointer drag is now suppressed, so dropping no longer fires the dragged item's click handler.

## [0.0.3] - 2026-06-17

### Added

- **Stepper** — new headless primitive following the WAI-ARIA Tabs pattern, with a positional-index anatomy, a `pending` / `active` / `completed` / `error` `data-state` family, manual or automatic activation, Signal Forms step-completion gating, a `ForStepperProgress` part (`role="progressbar"`), and a completed-all content slot.
- **Drag & Drop** — new primitive for keyboard- and pointer-driven sortable lists and cross-list transfer, with a default drag preview, a `[forDragHandle]` part, consumer `ng-template` preview / placeholder, auto-scroll near container edges, a live-sort placeholder that follows the drop index, and opt-in FLIP reflow + drop-settle animations.
- **TimePicker** — new `ForTimePicker` slot-based listbox time picker; DST-safe and date-preserving.
- **Tree** — checkbox-selection anatomy with cascade tri-state selection, plus an expand-to-reveal helper for consumer-owned filtering.
- **Calendar** — direct month / year navigation, a view-switching month / year picker, and month / year `<select>` convenience directives.
- **Dialog / Drawer** — programmatic backdrops now animate on close; the drawer can portal into a container element, and the dialog's `[forDialogBackdrop]` is container-aware.
- **Floating** — `clipUntilPositioned` threads through anchored overlays, with a clip-path enter-baseline opt-out.

### Changed

- **BREAKING — outputs renamed to avoid colliding with native DOM events:** `ForDialog`, `ForDrawer`, and `ForToast` `(close)` → `(dismiss)`; `ForDrawer` `(drag)` → `(dragMove)`; `ForMenuItem`, `ForMenuCheckboxItem`, and `ForMenuRadioItem` `(select)` → `(activate)`; `ForPaneResizer` `(resize)` → `(resizing)`.

### Fixed

- **Drawer** — the snap-point close threshold now scales to the lowest snap point.
- **Toggle** — dropped an invalid `aria-orientation` from `ForToggleGroup`.
- **Tree** — item registration is deferred to `afterNextRender`, fixing an `NG0950` when a re-mounted node (e.g. after a filter clears) is read before its `value` input is bound.
- **Overlays** — `translate` is retained through `animate.leave`, and portal teardown is deferred so portaled overlays can play their exit animation.

## [0.0.2] - 2026-06-14

### Added

- **Carousel** — new headless primitive following the WAI-ARIA carousel pattern, with autoplay and a pause-on-interaction rotation control, pointer drag / swipe navigation, and end-snap trimming via `containScroll`.
- **Calendar / DatePicker** — date-range selection mode.
- **Combobox** — `trigger` part with a popup / list split, an `anchor` part for field-box positioning, and the picker now highlights the selected option on open.
- **Select / Combobox** — `anchor` part for field-box positioning.
- **Menu** — highlight follows the pointer on hover.
- **Dialog / Drawer** — vetoable dismiss hooks on the programmatic managers.
- **Tooltip / HoverCard / Popover** — positioning options exposed through their `*Defaults` providers.
- **Popover / Disclosure** — per-trigger `disabled`.
- Explicit root reference for anchored-overlay triggers, for select / combobox / date-picker triggers, and for stamped context-menu triggers.
- Single-value field bridge (`@angular/forms/signals`) for selection primitives.
- `hostDirectives` configs plus a wrapping guide for the form primitives.

### Changed

- **BREAKING — Dialog / Drawer:** the programmatic managers now play overlay enter / exit animations, so dismissal is no longer a synchronous teardown — the overlay stays mounted until its exit animation settles.
- **BREAKING — Combobox:** the picker's search query now resets when the picker closes and no longer commits the highlighted option as a label on close.

### Fixed

- **disabled reflection** — native `disabled` is now reflected non-destructively across the library, preserving consumer-set attributes.
- **ids** — consumer-set static `id` host bindings are preserved (tooltip trigger, `[id]` bindings library-wide).
- **Combobox** — input value syncs to the query on close; tolerant label-cache fold for static options.
- **number-input / slider** — value is excluded from form submission inside a disabled `[forFieldset]`.
- **pane-resizer** — `resizeCommit` only emits after a drag crosses the dead-zone.
- **overlay-shell** — modal-owned overlays stay interactive.
- **Menu / DropdownMenu** — no `data-highlighted` on pointer-open auto-focus; per-trigger `disabled` keeps the consumer attribute.
- **ContextMenu** — keyboard-synthesized `contextmenu` modality; trigger root resolved via a context token.
- **otp-input** — `ariaLabel` is reflected onto the injected input.
- Indicator parents are resolved via a token rather than the concrete class.

### Performance

- **Select** — reactive option label (drops the `afterEveryRender` `textContent` snapshot); selected labels / option resolved through a keyed map (O(N+M)).
- **Combobox** — `cachedOptions()` is memoized to avoid a per-read merge + sort.
- **focus-trap** — focusable list is cached and invalidated via a `MutationObserver`.
- **Tree** — visible-handle list is memoized to avoid per-navigation allocation.

## [0.0.1] - 2026-06-10

Initial public release. `forty-cdk` ships headless / styleless Angular UI
primitives with WAI-ARIA accessibility built in — state, behavior, focus
management, and keyboard interaction are provided; styling is left entirely to
the consumer.

Built for Angular 22: every primitive is standalone, `OnPush`, signal-based, and
works under `provideZonelessChangeDetection()`. Form-value primitives integrate
through Signal Forms (`@angular/forms/signals`) rather than
`ControlValueAccessor`. `@angular/forms` and `@internationalized/date` are
optional peer dependencies; `@floating-ui/dom` is a regular dependency used for
overlay positioning. `"sideEffects": false` lets bundlers drop unused
primitives.

### Added

- **Disclosure & layout** — accordion, disclosure, tabs, separator, aspect-ratio, scroll-area, pane-resizer, toolbar.
- **Overlays** — dialog, drawer, popover, tooltip, hover-card, toast.
- **Menus** — menu, menubar, dropdown-menu, context-menu, navigation-menu.
- **Form controls** — field, fieldset, input, switch, checkbox, radio-group, select, combobox, listbox, slider, toggle, number-input, otp-input.
- **Date & time** — calendar, date-field, date-picker, time-field.
- **Display** — avatar, progress, meter, tree.
- `forty-cdk/internationalized-date` secondary entry point exposing the `@internationalized/date` adapters for the date and time primitives.

[Unreleased]: https://github.com/tutkli/forty-cdk/compare/v0.48.0...HEAD
[0.48.0]: https://github.com/tutkli/forty-cdk/compare/v0.47.0...v0.48.0
[0.47.0]: https://github.com/tutkli/forty-cdk/compare/v0.46.0...v0.47.0
[0.46.0]: https://github.com/tutkli/forty-cdk/compare/v0.45.1...v0.46.0
[0.45.1]: https://github.com/tutkli/forty-cdk/compare/v0.45.0...v0.45.1
[0.45.0]: https://github.com/tutkli/forty-cdk/compare/v0.44.0...v0.45.0
[0.44.0]: https://github.com/tutkli/forty-cdk/compare/v0.43.0...v0.44.0
[0.43.0]: https://github.com/tutkli/forty-cdk/compare/v0.42.0...v0.43.0
[0.42.0]: https://github.com/tutkli/forty-cdk/compare/v0.41.1...v0.42.0
[0.41.1]: https://github.com/tutkli/forty-cdk/compare/v0.41.0...v0.41.1
[0.41.0]: https://github.com/tutkli/forty-cdk/compare/v0.40.0...v0.41.0
[0.40.0]: https://github.com/tutkli/forty-cdk/compare/v0.39.0...v0.40.0
[0.39.0]: https://github.com/tutkli/forty-cdk/compare/v0.38.0...v0.39.0
[0.38.0]: https://github.com/tutkli/forty-cdk/compare/v0.37.0...v0.38.0
[0.37.0]: https://github.com/tutkli/forty-cdk/compare/v0.36.0...v0.37.0
[0.36.0]: https://github.com/tutkli/forty-cdk/compare/v0.35.0...v0.36.0
[0.35.0]: https://github.com/tutkli/forty-cdk/compare/v0.34.0...v0.35.0
[0.34.0]: https://github.com/tutkli/forty-cdk/compare/v0.33.0...v0.34.0
[0.33.0]: https://github.com/tutkli/forty-cdk/compare/v0.32.0...v0.33.0
[0.32.0]: https://github.com/tutkli/forty-cdk/compare/v0.31.0...v0.32.0
[0.31.0]: https://github.com/tutkli/forty-cdk/compare/v0.30.0...v0.31.0
[0.30.0]: https://github.com/tutkli/forty-cdk/compare/v0.29.0...v0.30.0
[0.29.0]: https://github.com/tutkli/forty-cdk/compare/v0.28.0...v0.29.0
[0.28.0]: https://github.com/tutkli/forty-cdk/compare/v0.27.0...v0.28.0
[0.27.0]: https://github.com/tutkli/forty-cdk/compare/v0.26.0...v0.27.0
[0.26.0]: https://github.com/tutkli/forty-cdk/compare/v0.25.2...v0.26.0
[0.25.2]: https://github.com/tutkli/forty-cdk/compare/v0.25.1...v0.25.2
[0.25.1]: https://github.com/tutkli/forty-cdk/compare/v0.25.0...v0.25.1
[0.25.0]: https://github.com/tutkli/forty-cdk/compare/v0.24.1...v0.25.0
[0.24.1]: https://github.com/tutkli/forty-cdk/compare/v0.24.0...v0.24.1
[0.24.0]: https://github.com/tutkli/forty-cdk/compare/v0.23.0...v0.24.0
[0.23.0]: https://github.com/tutkli/forty-cdk/compare/v0.22.0...v0.23.0
[0.22.0]: https://github.com/tutkli/forty-cdk/compare/v0.21.1...v0.22.0
[0.21.1]: https://github.com/tutkli/forty-cdk/compare/v0.21.0...v0.21.1
[0.21.0]: https://github.com/tutkli/forty-cdk/compare/v0.20.0...v0.21.0
[0.20.0]: https://github.com/tutkli/forty-cdk/compare/v0.19.0...v0.20.0
[0.19.0]: https://github.com/tutkli/forty-cdk/compare/v0.18.0...v0.19.0
[0.18.0]: https://github.com/tutkli/forty-cdk/compare/v0.17.0...v0.18.0
[0.17.0]: https://github.com/tutkli/forty-cdk/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/tutkli/forty-cdk/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/tutkli/forty-cdk/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/tutkli/forty-cdk/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/tutkli/forty-cdk/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/tutkli/forty-cdk/compare/v0.11.1...v0.12.0
[0.11.1]: https://github.com/tutkli/forty-cdk/compare/v0.11.0...v0.11.1
[0.11.0]: https://github.com/tutkli/forty-cdk/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/tutkli/forty-cdk/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/tutkli/forty-cdk/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/tutkli/forty-cdk/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/tutkli/forty-cdk/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/tutkli/forty-cdk/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/tutkli/forty-cdk/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/tutkli/forty-cdk/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/tutkli/forty-cdk/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/tutkli/forty-cdk/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/tutkli/forty-cdk/compare/v0.0.4...v0.1.0
[0.0.4]: https://github.com/tutkli/forty-cdk/compare/v0.0.3...v0.0.4
[0.0.3]: https://github.com/tutkli/forty-cdk/compare/v0.0.2...v0.0.3
[0.0.2]: https://github.com/tutkli/forty-cdk/compare/v0.0.1...v0.0.2
[0.0.1]: https://github.com/tutkli/forty-cdk/releases/tag/v0.0.1
