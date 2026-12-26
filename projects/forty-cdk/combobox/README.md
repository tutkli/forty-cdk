---
title: Combobox
group: primitives
archetype: [overlay, form-control]
apgUrl: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
---

# Combobox

An editable input paired with a filterable listbox popup, supporting single or multi selection with chips.

> New to overlays in forty-cdk? [Your first overlay](../../../docs/your-first-overlay.md) walks a Popover from empty markup to styled-and-animated and explains the `@if` / open-state model and the portal → global CSS rule.

Headless: `role="combobox"` on the input, `role="listbox"` on the surface, `role="option"` on items, plus `aria-activedescendant` so DOM focus stays in the input. Implements the `FormValueControl<readonly T[]>` interface from `@angular/forms/signals`.

Supports both single (default) and multi-select. Multi mode renders the selected values as chips next to the input.

Two anatomies share the same core:

- **Editable** _(default)_: the input is the visible field, the floating anchor, and the keyboard owner; `[forComboboxContent]` is the listbox. This is the APG editable combobox.
- **Picker**: a `[forComboboxTrigger]` `<button>` keeps showing the committed selection while the search input lives **inside** the panel (a "combobox with trigger" picker). Add a `[forComboboxList]` so the popup can hold an input without violating ARIA owned-elements. See [Picker anatomy](#picker-anatomy).

`[forCombobox]` is generic over the option value type `T` (default `string`). Bind primitive ids for the simple case or full objects for richer models. The directive infers `T` from `[(value)]` and `[forComboboxOption][value]`. See [Object values](#object-values) for the object-mode contract.

## When to choose

- **Combobox**: an editable `<input>` that filters a `role="listbox"` popup as the user types, with `aria-activedescendant` keeping DOM focus in the field.
- **[Select](../select/README.md)**: the same popup with a non-editable trigger. Choose it when the value must come from the options and typing is only typeahead.
- **[Listbox](../listbox/README.md)**: an in-page list of options, always visible, with no overlay and no field.

The picker anatomy blurs the line on purpose: a `[forComboboxTrigger]` button shows the committed value while the search input lives inside the panel. Reach for it when the collapsed control should read like a Select but the list still needs filtering.

## Anatomy

The editable (default) anatomy is an `<input>` that filters a portaled listbox in place:

```html
<div forCombobox #combobox="forCombobox" [(query)]="query" [(value)]="value">
  <input forComboboxInput placeholder="Search…" />
  <button forComboboxClear>×</button>

  <!-- @if (combobox.open()) { -->
  <div forComboboxContent>
    <div forComboboxOption [value]="item.id" [label]="item.label">
      <span forComboboxIndicator>✓</span>
      {{ item.label }}
    </div>
    <div forComboboxEmpty>No matches.</div>
  </div>
  <!-- } -->
</div>
```

**Editable + list (no trigger).** Wrapping the options in a `[forComboboxList]` without adding a `[forComboboxTrigger]` is a supported shape, and the a11y-clean way to add non-option pieces (`[forComboboxEmpty]`, `[forComboboxStatus]`, `[forComboboxAction]`) to the editable anatomy. Because content carries `role="listbox"` (which may only own `option` / `group` children), moving the options into `[forComboboxList]` makes those pieces siblings of the listbox instead of invalid listbox children. Content becomes role-less and the list owns the listbox role. The role split keys off `hasList`, the focus model off `trigger()`, so focus still stays on the input the whole time:

```html
<div forComboboxContent>
  <div forComboboxList>
    <div forComboboxOption [value]="item.id" [label]="item.label">{{ item.label }}</div>
  </div>
  <div forComboboxEmpty>No matches.</div>
</div>
```

A `[forComboboxAction]` **requires** this shape (see [Action items](#action-items)).

> **Editable-anatomy caveat.** For the common case of options plus only a `[forComboboxEmpty]` / `[forComboboxStatus]` message (the bare anatomy above, no `[forComboboxList]`), the message sits directly inside `[forComboboxContent]`. This is still supported and does not throw, but it leaves the `role="status"` message as an owned child of `role="listbox"`, a minor `aria-required-owned` compromise; wrap the options in a `[forComboboxList]` (the "editable + list" shape) when you want the strictly-clean tree.

The picker anatomy adds a `[forComboboxTrigger]` `<button>` showing the committed selection, with the search input and a `[forComboboxList]` (`role="listbox"`) nested inside the popup (see [Picker anatomy](#picker-anatomy)). Multi mode wraps the chips + input in `[forComboboxChips]` (see [Multi mode](#multi-mode)). Optional `[forComboboxAnchor]`, `[forComboboxStatus]`, `[forComboboxGroup]` / `[forComboboxGroupLabel]`, and `[forComboboxSeparator]` pieces are covered in their own sections below.

## Examples

Type to filter, move the highlight with the arrow keys and commit with `Enter`. The highlighted option carries `data-highlighted`, and the filtering itself stays yours.

```ts
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  ForCombobox,
  ForComboboxClear,
  ForComboboxContent,
  ForComboboxEmpty,
  ForComboboxIndicator,
  ForComboboxInput,
  ForComboboxOption,
} from 'forty-cdk/combobox';

const COUNTRIES = [
  'Argentina',
  'Australia',
  'Brazil',
  'Canada',
  'Chile',
  'China',
  'France',
  'Germany',
  'India',
  'Italy',
  'Japan',
  'Mexico',
  'Spain',
  'United Kingdom',
  'United States',
] as const;

@Component({
  selector: 'app-combobox-default-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ForCombobox,
    ForComboboxInput,
    ForComboboxContent,
    ForComboboxOption,
    ForComboboxIndicator,
    ForComboboxEmpty,
    ForComboboxClear,
  ],
  template: `
    <div forCombobox #combobox="forCombobox" class="combobox" [(query)]="query" [(value)]="value">
      <div class="combobox-single">
        <input
          forComboboxInput
          aria-label="Country search"
          class="combobox-input combobox-input--boxed"
          placeholder="Search countries…"
        />
        <button forComboboxClear class="combobox-clear combobox-clear--inset" aria-label="Clear">
          ×
        </button>
      </div>

      @if (combobox.open()) {
        <div forComboboxContent class="combobox-content" animate.enter="combobox-pop-in">
          @for (country of filtered(); track country) {
            <div forComboboxOption [value]="country" [label]="country" class="combobox-option">
              <span forComboboxIndicator class="combobox-indicator">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="m4.5 12.75 6 6 9-13.5"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.75"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </span>
              {{ country }}
            </div>
          }
          <div forComboboxEmpty class="combobox-empty">No countries match "{{ query() }}".</div>
        </div>
      }
    </div>
  `,
})
export class ComboboxDefaultExample {
  protected readonly query = signal('');
  protected readonly value = signal<readonly string[]>([]);

  protected readonly filtered = computed<readonly string[]>(() => {
    const q = this.query().toLowerCase().trim();
    return q === '' ? COUNTRIES : COUNTRIES.filter((c) => c.toLowerCase().includes(q));
  });
}
```

### Multi-select with chips

Pass `multiple` and render the committed values as chips inside `[forComboboxChips]`. Each chip has a remove button; `Backspace` from the empty input jumps to the last chip, and `←` / `→` navigate between them.

### Inline autocomplete

Type `ger`: the list narrows to Germany and the input completes to `Germany`, with the appended `many` selected so your next keystroke replaces it. `Backspace` removes the completion without bringing it back. The demo uses `autocompleteMode='both'`; [Autocomplete modes](#autocomplete-modes) compares it with the other three.

### Action item (create on the fly)

A pinned `[forComboboxAction]` is a `role=button` affordance, not an option, so it never lands in `value()`, `aria-setsize` or `aria-posinset`. It emits `(activate)` on click / `Enter` / `Space`, and `Tab` reaches it in one keypress regardless of list length; `Escape` or an outside click still dismiss.

### Picker (trigger + in-panel search)

Click the `[forComboboxTrigger]` button, type into the search field inside the panel and pick a country: the button shows it and takes focus back. Reopen it and the search starts empty, with your pick checked. [Picker anatomy](#picker-anatomy) covers the `[forComboboxList]` part this also needs, the focus hand-off and the anchor order.

### Binding whole objects

`forCombobox` is generic over `T`. Bind the whole object to `[forComboboxOption][value]` and configure three hooks: `[compareWith]` to match by a stable key, `[itemToStringLabel]` for the visible label, and `[itemToFormValue]` to serialize what a native form submits. `value()` holds the full object.

### Virtualized (1,000 options)

The primitive never owns the scroll container, so it virtualizes with any windowing strategy. The demo uses a dependency-free one. The consumer renders only the visible window, adds `forComboboxVirtualized` to the combobox, and wires its `[totalCount]` and `[visibleRange]` plus `[forComboboxOption][posInSet]`; `(scrollToIndex)` fires when navigation targets a row outside the window.

## API

Only the positioning inputs every anchored root inherits are tabulated for this primitive so far. See the feature sections below for the other inputs and their prose descriptions.

### `ForCombobox` positioning inputs

| Property              | Type                                    | Description                                                                                                                                                                           |
| --------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `side`                | `input<FloatingSide>`                   | Anchor side (`'top'` / `'right'` / `'bottom'` / `'left'`). Falls back to `provideForComboboxDefaults`.<br>**Default:** `'bottom'`                                                     |
| `align`               | `input<FloatingAlign>`                  | Alignment along `side` (`'start'` / `'center'` / `'end'`). Falls back to `provideForComboboxDefaults`.<br>**Default:** `'start'`                                                      |
| `sideOffset`          | `input<number>`                         | Gap (px) between the anchor and the content along the main axis. Falls back to `provideForComboboxDefaults`.<br>**Default:** `4`                                                      |
| `alignOffset`         | `input<number>`                         | Gap (px) along the cross axis (parallel to `side`).<br>**Default:** `0`                                                                                                               |
| `avoidCollisions`     | `input<boolean>`                        | When `true`, `flip` and `shift` keep the content inside the viewport. Set `false` for strict positioning where overflow is acceptable.<br>**Default:** `true`                         |
| `collisionPadding`    | `input<number>`                         | Padding (px) for the `flip` / `shift` / `size` collision middlewares. Falls back to `provideForComboboxDefaults`.<br>**Default:** `8`                                                 |
| `sticky`              | `input<'partial' \| 'always' \| false>` | `'always'` keeps the requested placement even when the content leaves the viewport. `'partial'` and `false` let `shift` slide it back into view.<br>**Default:** `'partial'`          |
| `hideWhenDetached`    | `input<boolean>`                        | When `true`, the content carries `data-detached` while the anchor has scrolled out of every clipping ancestor, so CSS can hide it.<br>**Default:** `false`                            |
| `clipUntilPositioned` | `input<boolean>`                        | Clips the content until its first position resolves, so it never flashes at the viewport corner. Set `false` so an `animate.enter` plays from its first frame.<br>**Default:** `true` |

The content anchors to the field box when a `[forComboboxAnchor]` is present; see [Anchoring to a field box](#anchoring-to-a-field-box).

### Data attributes

| Piece                    | Attribute          | Values                                                              |
| ------------------------ | ------------------ | ------------------------------------------------------------------- |
| `[forCombobox]`          | `data-state`       | `open` \| `closed`                                                  |
| `[forCombobox]`          | `data-disabled`    | present / absent                                                    |
| `[forCombobox]`          | `data-readonly`    | present / absent                                                    |
| `[forCombobox]`          | `data-touched`     | present / absent                                                    |
| `[forCombobox]`          | `data-dirty`       | present / absent                                                    |
| `[forCombobox]`          | `data-pending`     | present / absent                                                    |
| `[forCombobox]`          | `data-invalid`     | present / absent                                                    |
| `[forComboboxTrigger]`   | `data-state`       | `open` \| `closed`                                                  |
| `[forComboboxTrigger]`   | `data-disabled`    | present / absent                                                    |
| `[forComboboxTrigger]`   | `data-readonly`    | present / absent                                                    |
| `[forComboboxInput]`     | `data-state`       | `open` \| `closed`                                                  |
| `[forComboboxInput]`     | `data-disabled`    | present / absent                                                    |
| `[forComboboxToggle]`    | `data-state`       | `open` \| `closed`                                                  |
| `[forComboboxToggle]`    | `data-disabled`    | present / absent                                                    |
| `[forComboboxContent]`   | `data-state`       | `open` \| `closed`                                                  |
| `[forComboboxOption]`    | `data-state`       | `checked` \| `unchecked` (membership in `value()`, both modes)      |
| `[forComboboxOption]`    | `data-highlighted` | present / absent (the current `aria-activedescendant`)              |
| `[forComboboxOption]`    | `data-disabled`    | present / absent                                                    |
| `[forComboboxAction]`    | `data-highlighted` | present / absent (the action currently holds DOM focus)             |
| `[forComboboxAction]`    | `data-disabled`    | present / absent                                                    |
| `[forComboboxIndicator]` | `data-state`       | `checked` \| `unchecked` (mirrors the parent option)                |
| `[forComboboxChip]`      | `data-value`       | the chip's serialized value (verbatim string, or `itemToFormValue`) |
| `[forComboboxChip]`      | `data-disabled`    | present / absent                                                    |
| `[forComboboxSeparator]` | `data-orientation` | `horizontal` \| `vertical`                                          |

Focus stays on the `<input>` the whole time the listbox is open, so options never get `:focus`. `data-highlighted` is the canonical hook for styling the keyboard-active option. A mouse press anywhere on the popup that lands on no focusable element (padding, a group label, an empty or status row) does not move focus either, so typing and the arrow keys keep working after it; the trade-off is that popup text cannot be selected with the mouse, as in a native combobox. A press on a `[forComboboxAction]` still focuses it in every browser. A press on your own `<button>` inside the popup is left to the browser, and macOS Safari and Firefox do not focus a `<button>` on a press.

## Scoped defaults

`provideForComboboxDefaults` configures combobox defaults for an injector subtree, either at the application root or in any component's `providers` array. Partial overrides inherit unspecified keys from the parent scope (or the library fallbacks at the root).

| Key                   | Library fallback                   | Meaning                                                                                                                                                                                         |
| --------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `side`                | `'bottom'`                         | Anchor side for comboboxes that don't set `side` themselves.                                                                                                                                    |
| `align`               | `'start'`                          | Alignment along `side` for comboboxes that don't set `align` themselves. `start` and `end` follow the writing direction.                                                                        |
| `sideOffset`          | `4`                                | Main-axis gap (px) for comboboxes that don't set `sideOffset` themselves.                                                                                                                       |
| `collisionPadding`    | `8`                                | Collision-middleware padding (px) for comboboxes that don't set it themselves.                                                                                                                  |
| `openHighlight`       | `'first'`                          | Where the editable anatomy's highlight lands on open (`'first'` or `'selected'`), for comboboxes that don't set `openHighlight` themselves. See [Open / close behavior](#open--close-behavior). |
| `restoreQueryOnClose` | `false`                            | Whether an editable combobox rewrites `query` when the listbox closes without a pick (the selected label in single mode, `''` in multi mode), for comboboxes that don't set it themselves.      |
| `loop`                | `true`                             | Whether arrow navigation wraps past the first / last enabled option, for comboboxes that don't set `loop` themselves.                                                                           |
| `toggleAriaLabel`     | `'Show options'`                   | Accessible name of a `[forComboboxToggle]` that sets no `[ariaLabel]`.                                                                                                                          |
| `chipsAriaLabel`      | `'Selected items'`                 | Accessible name of a multi-mode `[forComboboxChips]` group that sets no `[ariaLabel]`.                                                                                                          |
| `clearAriaLabel`      | `'Clear'`                          | Accessible name of a `[forComboboxClear]` that sets no `[ariaLabel]`.                                                                                                                           |
| `chipRemoveLabel`     | `` (label) => `Remove ${label}` `` | Builds the accessible name of every `[forComboboxChipRemove]` from its chip's resolved option label. The piece takes no per-instance `[ariaLabel]`, so this key is the only way to change it.   |

Per-instance inputs always win over the scope defaults. `toggleAriaLabel`, `chipsAriaLabel` and `clearAriaLabel` accept a string or a function returning one; the library calls the function each time it renders the name, so a function that reads a language signal keeps the name in the current language. See [Localizing default text](../shared/README.md#localizing-default-text).

```ts
import { type ApplicationConfig } from '@angular/core';
import { provideForComboboxDefaults } from 'forty-cdk/defaults';

export const appConfig: ApplicationConfig = {
  providers: [
    provideForComboboxDefaults({
      openHighlight: 'selected',
      clearAriaLabel: 'Clear selection',
      chipRemoveLabel: (label) => `Remove ${label} from the selection`,
    }),
  ],
};
```

## Mount/visibility convention

`[forComboboxContent]` follows the floating-overlay convention: the consumer's signal drives `@if`, the directive emits dismiss events when it wants to be unmounted. No `[hidden]`. The visible input lives outside the overlay; only the listbox surface portals.

An open combobox with neither `[forComboboxContent]` nor `[forComboboxList]` mounted warns in dev mode (`FORCDK-CORE-014`). A `[forComboboxList]` mounted on its own counts as the surface, which is the shape for a combobox embedded in a panel it does not own, such as a popover's: bind the combobox's `open` to the panel's open signal and render the input and the list inside that panel's `@if`. The input's `aria-controls` names the list and Escape on the input closes it; outside presses are the enclosing panel's to handle, because no `[forComboboxContent]` pushes a dismissible layer.

## Anchoring to a field box

By default the listbox is positioned against `[forComboboxInput]`. When the input lives inside a decorated field box (padding, a prefix icon, a clear button, or the multi-mode chip cluster), anchoring to the bare `<input>` makes the panel narrower than the visible field and offset from its edge. Wrap the field box in `[forComboboxAnchor]` so floating-ui positions (and sizes, via `--for-floating-anchor-width`) the listbox against the box instead:

```html
<div forCombobox #combobox="forCombobox" [(query)]="query" [(value)]="value">
  <div forComboboxAnchor class="field-box">
    <icon name="search" />
    <input forComboboxInput placeholder="Search a fruit…" />
    <button class="clear" (click)="combobox.clear()">×</button>
  </div>
  @if (combobox.open()) {
  <div forComboboxContent style="width: var(--for-floating-anchor-width)">
    @for (it of filtered; track it.id) {
    <div forComboboxOption [value]="it.id" [label]="it.label">{{ it.label }}</div>
    }
  </div>
  }
</div>
```

`[forComboboxAnchor]` changes **only** positioning. The input keeps `aria-controls` / `aria-expanded` / `aria-activedescendant`, all keyboard interaction, and its exemption from outside-pointer dismissal. Without an anchor the listbox falls back to the input, so existing markup is unaffected. It wins over a surrounding field's [`[forFieldAnchor]`](../field/README.md#positioning-anchor). Each `[forCombobox]` takes one `[forComboboxAnchor]`, and a second one warns in dev mode. In multi mode, wrap `[forComboboxChips]` (which already wraps the chips + input) to anchor against the full chip cluster.

## Toggle button

An editable combobox often carries a chevron button next to the input, as in the APG's [editable combobox examples](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/). Put `[forComboboxToggle]` on a real `<button>`:

```html
<div forCombobox #combobox="forCombobox" [(query)]="query" [(value)]="value">
  <div forComboboxAnchor class="field-box">
    <input forComboboxInput placeholder="Search a fruit…" />
    <button forComboboxToggle>▾</button>
  </div>
  @if (combobox.open()) {
  <div forComboboxContent>
    @for (it of filtered; track it.id) {
    <div forComboboxOption [value]="it.id" [label]="it.label">{{ it.label }}</div>
    }
  </div>
  }
</div>
```

A press closes an open listbox, or opens a closed one with the committed selection highlighted (the first enabled option when nothing is selected) and moves focus into the input. The press never takes focus itself, so an input that already has focus keeps it and the combobox is not marked touched. The button is exempt from the listbox's outside-pointer dismissal, so one press is one `(openChange)`.

Unlike `[forComboboxTrigger]`, a toggle keeps the editable anatomy: `commitOnSelect` still copies the picked label into the input, and `query` survives a close. The button is out of the Tab sequence (`tabindex="-1"`) because the input already owns the keyboard, reflects `aria-expanded` and `aria-controls` (the listbox, while open), and carries native `disabled` from the combobox's effective disabled. Its accessible name defaults to `'Show options'`; override it per instance with `[ariaLabel]`, or for the scope with `provideForComboboxDefaults({ toggleAriaLabel })`.

## Picker anatomy

The default (editable) anatomy is a text field that filters in place. A **picker** (a "combobox with trigger") is the other common shape: a button shows the committed selection (label + icon), and clicking it opens a panel whose search input filters a list. Reach for it when the closed control should read as "the selected thing", not as an editable field.

Add two parts:

- **`[forComboboxTrigger]`**: a real `<button>` outside the `@if (open())`. It opens the panel, becomes the default positioning anchor, and is where focus returns on close. It carries `role="combobox"` and announces the form state (`aria-required`, `aria-invalid`, `aria-busy`, `aria-readonly`), because while the panel is closed it is the only focusable part of the field. Give it a label: a combobox is not named by its text.
- **`[forComboboxList]`**: the `role="listbox"` element nested inside `[forComboboxContent]`, next to the input. It owns the options and the labelled role; `[forComboboxContent]` becomes the `role="dialog"` the trigger opens, named by the trigger.

```html
<div forCombobox #combobox="forCombobox" [(value)]="value" [(query)]="query" [(open)]="open">
  <span id="country-label">Country</span>
  <button forComboboxTrigger aria-labelledby="country-label country-value">
    <span id="country-value">{{ selectedLabel() }}</span>
  </button>
  @if (combobox.open()) {
  <div forComboboxContent>
    <input forComboboxInput placeholder="Search…" />
    <div forComboboxList>
      @for (item of filtered(); track item.id) {
      <div forComboboxOption [value]="item.id" [label]="item.label">{{ item.label }}</div>
      }
    </div>
    <div forComboboxEmpty>No matches.</div>
  </div>
  }
</div>
```

Why the list part is required, not optional: a `role="listbox"` may only own `option` / `group` children (`aria-required-owned-elements`). Nesting the input inside a listbox would be invalid, so the listbox role moves to `[forComboboxList]` and the input sits beside it inside the dialog surface. Put non-option chrome (`[forComboboxInput]`, `[forComboboxEmpty]`, `[forComboboxStatus]`) inside `[forComboboxContent]` but **outside** `[forComboboxList]`.

**Focus hand-off.** Registering a trigger opts the combobox into the standard trigger-anchored focus model: on open, focus moves into the input (the search field inside the panel); on close, focus returns to the trigger. Both moves are vetoable via `(autoFocusOnOpen)` / `(autoFocusOnClose)` on `[forCombobox]`, and the return is gated by `[returnFocus]` (default `true`). Two closes skip the return, and emit no `(autoFocusOnClose)` either: an **outside-interaction close**, meaning a pointer-down or focus-out that lands outside the panel, leaves focus where the interaction moved it, and a `Tab` out leaves it where the browser advanced it. `Tab` from the last control in the panel continues from the trigger, and `Shift+Tab` from the first lands on it. Escape stays owned by the input. See [Focus & the `(autoFocusOnOpen)` / `(autoFocusOnClose)` hooks](#focus--the-autofocusonopen--autofocusonclose-hooks).

**A trigger that registers late still owns the hand-off.** The trigger does not have to be declared before `[forComboboxContent]`, and does not have to exist when the panel first mounts. You can project it through `<ng-content>` from a wrapper, put it under a `@defer`, or gate it on an `@if` over loaded data. One caveat: focus moving _into_ the panel is a mount-time event, so a trigger that arrives while the panel is **already open** does not retroactively pull focus out of wherever you left it. From that moment on it does own the return focus, `(autoFocusOnClose)` and the Escape fallback, and the next open moves focus into the input as usual.

**Trigger keyboard.** Click / Enter / Space toggle (open moves focus into the input). ArrowDown and ArrowUp open with the committed selection highlighted; with nothing selected, ArrowDown lands on the first enabled option and ArrowUp on the last.

**Anchor preference.** With a trigger present the panel anchors to it by default. An explicit `[forComboboxAnchor]` still wins (explicit anchor → trigger → input), so you can wrap a decorated trigger box and anchor against it.

**Picking which anatomy.** Use the editable anatomy for type-to-filter text fields and tag inputs (the input is always visible). Use the picker anatomy for select-like pickers where the closed state shows a chosen value and search is an in-panel affordance. Everything else works identically in both: filtering (the consumer's job), `[(value)]` / `[(query)]`, object values, multi mode and virtualization.

**Transient query.** In the picker anatomy the in-panel `[forComboboxInput]` is a _transient filter_, not the value display: the committed selection lives on the `[forComboboxTrigger]`. So the combobox resets `query` to `''` every time the panel closes, and single-mode activation never copies the option label into `query` (the editable anatomy's `commitOnSelect` is effectively off here). Reopen the panel and the search starts empty with the full option list, the previously-picked option carrying `data-state="checked"`. `commitOnSelect` governs the **editable** anatomy only; to keep a typed filter across reopen in the picker, drive `query` yourself from `(openChange)`.

**Triggers stamped from outside-declared templates.** Angular resolves `ng-template` DI at the template's **declaration** site, not where it is stamped. A `[forComboboxTrigger]` declared in a template outside the root throws the orphan error even when the template is rendered inside the root via `ngTemplateOutlet`. For that case the selector attribute accepts the root reference as a value, `routerLink`-style. Grab it with `#root="forCombobox"` and pass it through the outlet context. The bare valueless attribute keeps resolving via DI.

```html
<div forCombobox #root="forCombobox" [(value)]="value" [(query)]="query">
  <ng-container *ngTemplateOutlet="trig; context: { root }" />
  @if (root.open()) {
  <div forComboboxContent>…</div>
  }
</div>

<ng-template #trig let-root="root">
  <span id="country-label">Country</span>
  <button [forComboboxTrigger]="root" aria-labelledby="country-label country-value">
    <span id="country-value">{{ selectedLabel() }}</span>
  </button>
</ng-template>
```

## Action items

A combobox popup often needs an entry that is an **action**, not a value:
"Create new …", "Manage tags …", "Clear all". Semantically these are
`role="button"` actions, not `role="option"` selections, so `[forComboboxAction]`
renders one that stays out of the option/value collection entirely.

`[forComboboxAction]` **requires a `[forComboboxList]`**: content carries
`role="listbox"` in the editable anatomy, so a `role="button"` placed directly
inside it would be an invalid listbox child (`aria-required-owned`). Wrap the
options in a `[forComboboxList]` so the action becomes a sibling of the listbox.
An action rendered without a `[forComboboxList]` throws `[forty-cdk/combobox]` at
runtime. This is the "editable + list" shape (no `[forComboboxTrigger]` needed).

```html
<div forCombobox #combobox="forCombobox" [(query)]="query" [(value)]="value">
  <input forComboboxInput placeholder="Search…" />
  @if (combobox.open()) {
  <div forComboboxContent>
    <button forComboboxAction (activate)="createNew(query())">Create "{{ query() }}"</button>
    <div forComboboxList>
      @for (it of filtered; track it.id) {
      <div forComboboxOption [value]="it.id" [label]="it.label">{{ it.label }}</div>
      }
    </div>
  </div>
  }
</div>
```

An action:

- **never touches `value` / `options()`.** It registers in a collection separate
  from options, so `options()`, `aria-setsize`, and `aria-posinset` are
  unaffected and activation emits `(activate)` instead of mutating `[(value)]`. The
  consumer decides what happens and whether to close the popup afterwards. In the
  editable anatomy a close from `(activate)` returns focus to the input, unless
  your handler already moved it out of the popup.
- **is `role="button"`, not `role="option"`.** Assistive tech announces it as an
  action, not as one of N choices.
- **is reached by Tab, not the arrow keys** (see below), so it stays reachable no
  matter how long (or how virtualized) the option list is.

Use `[forComboboxAction]` for a pinned side-effect. For an entry that _does_
select (an "Add new" row that adds an item and commits it to `value`), use a
plain `[forComboboxOption]` (see the static options under [Examples](#examples)).

### Focus & keyboard (model A)

While the popup is open, **Tab / Shift+Tab** cycle DOM focus around the ring
`[input, …enabled actions]` (in DOM order, wrapping both ways) **without
dismissing** the popup. Options stay arrow-navigated via `aria-activedescendant`;
actions stay Tab-focused. The two models never mix. This keeps a pinned action
reachable in a bounded number of keypresses regardless of the option count, which
a bottom-pinned option cannot guarantee under infinite scroll.

Because focus is trapped in the input↔actions ring while open, **Escape** (or an
outside pointer) is how you leave: Escape from an action closes the popup and
returns focus to the input (editable anatomy) or the `[forComboboxTrigger]`
(picker anatomy). Activation is **click / Enter / Space** and routes to `(activate)`
only. With no action registered, Tab keeps its default "close and let Tab flow on"
behaviour, so existing comboboxes are unchanged.

Actions live inside `[forComboboxContent]` and beside `[forComboboxList]` (never
inside it, in either anatomy), so they are naturally "inside" the outside-pointer /
outside-focus dismissal checks, exactly like the input.

### Action item API

| Member       | Type           | Notes                                                                                                            |
| ------------ | -------------- | ---------------------------------------------------------------------------------------------------------------- |
| `[disabled]` | `boolean`      | Drops the action out of the focus ring (it keeps `tabindex="-1"`), reflects `aria-disabled`, ignores activation. |
| `(activate)` | `output<void>` | Fired on click / Enter / Space. Never mutates `[(value)]`.                                                       |

`[forComboboxAction]` host-binds `role="button"`, `type="button"` (on a native
`<button>` host only, leaving any other element with no `type`), a primitive-managed
`tabindex`, `aria-disabled` (when disabled), and reflects `data-highlighted`
while it holds DOM focus + `data-disabled` when disabled.

> **Out of scope (v1):** grouped action clusters / multiple action zones,
> submenu-style nested actions, and actions that mutate `value` (use a plain
> `[forComboboxOption]`).

## Self-hiding pieces

`[forComboboxClear]` (nothing to clear) and `[forComboboxEmpty]` (options exist) hide themselves with an inline `display: none` in addition to the `hidden` attribute that removes them from the accessibility tree. Because the inline style beats any author selector rule, you can give these pieces a custom `display` (e.g. `display: inline-flex` for an icon) without a `.x[hidden] { display: none }` workaround. The directive's `display: none` still wins while the piece is hidden, and your `display` applies once it shows.

## Two models, separately tracked

The combobox separates **what the user is typing** from **what's been committed**:

- `[(query)]: string` is the visible text the user is editing.
- `[(value)]: readonly string[]` is the committed selection. Single mode keeps 0 or 1 element; multi mode keeps any number.
- `selectedItem: Signal<T | null>` is a read-only single-select convenience view of `value`: the sole selected item, or `null` when none / many are selected. Lets single-select consumers skip `value()[0]`. (Distinct from `selected`, which pairs every value with its resolved label for chip rendering.)

They diverge while the user types and resync on activation:

- Click / Enter on an option:
  - **Single mode** → `value` becomes `[option.value]`. If `commitOnSelect` is on (default), `query` is overwritten with the option's label. Listbox closes.
  - **Multi mode** → option's value is toggled in/out of `value`. If `commitOnSelect` is on (default), `query` is **cleared** so the user can search the next item. Listbox stays open.
- Clear button → both reset.
- `clearOnQueryChange` (off by default, **single mode only**): flip on to drop `value` automatically whenever the query is edited (useful when the user editing means "I'm picking a new one").
- `restoreQueryOnClose` (off by default): flip on to rewrite the input when the listbox closes without a pick, putting the selected label back in single mode and clearing the typed filter in multi mode. See [`restoreQueryOnClose`](#restorequeryonclose).

### `commitOnSelect`: single vs multi

The same boolean drives two different behaviours because what counts as "committing the selection" differs by mode. In **single mode** the query is the displayed label of the picked item, so committing means _copying the label_. In **multi mode** the query is the next-item search field, so committing means _clearing it_ to prepare for the next pick. Concrete state walks (starting from `query=""`, `value=[]`):

```text
Single, commitOnSelect=true (default)
  user types "ap"        → query="ap"  value=[]
  user activates "Apple" → query="Apple" value=["apple"]   ← label copied, listbox closes

Single, commitOnSelect=false
  user types "ap"        → query="ap"  value=[]
  user activates "Apple" → query="ap"  value=["apple"]     ← query untouched, listbox closes

Multi, commitOnSelect=true (default)
  user types "ap"        → query="ap"  value=[]
  user activates "Apple" → query=""    value=["apple"]     ← query cleared, listbox stays open
  user types "ba"        → query="ba"  value=["apple"]
  user activates "Banana"→ query=""    value=["apple","banana"]

Multi, commitOnSelect=false
  user types "ap"        → query="ap"  value=[]
  user activates "Apple" → query="ap"  value=["apple"]     ← query untouched, listbox stays open
```

Disable `commitOnSelect` when your filter logic compares against `query` directly and the listbox should keep showing the just-narrowed set after activation, instead of resetting to "everything matches the picked label".

### `restoreQueryOnClose`

In the editable anatomy, closing the listbox leaves `query` as the user left it, so typing "ap" over a committed "Banana" and pressing Escape keeps showing "ap". With `[restoreQueryOnClose]="true"`, a single-select combobox restores the selected option's label on every close that is not a pick (Escape, an outside press, Tab, a `[forComboboxToggle]` press, `closeOverlay()`), and clears the input when nothing is selected. The input keeps focus on Escape, and the restored text reaches it even while focused. A pick still follows `commitOnSelect`.

```text
Single, restoreQueryOnClose=true
  user activates "Banana" → query="Banana" value=["banana"]
  user types "ap"         → query="ap"     value=["banana"]
  user presses Escape     → query="Banana" value=["banana"]   ← label restored, listbox closes
```

The label is the one `selected()` resolves: the option's own label once it has rendered, `[itemToStringLabel]` before that (a value bound before the listbox ever opened).

In multi mode the input is the search field for the next chip rather than a display of the value, so there is no label to restore: the same closes clear the typed filter instead, and an option press keeps the listbox open as before.

```text
Multi, restoreQueryOnClose=true
  user activates "Banana" → query=""   value=["banana"]   ← listbox stays open
  user types "ap"         → query="ap" value=["banana"]
  user presses Escape     → query=""   value=["banana"]   ← filter cleared, listbox closes
```

The picker anatomy ignores the input, since it already clears its in-panel filter on every close. Enable it for the whole scope with `provideForComboboxDefaults({ restoreQueryOnClose: true })`.

## Multi mode

Pass `multiple` and let the consumer render chips inside `[forComboboxChips]`. The primitive's `selected()` computed returns `{ value, label }` pairs ready for `@for`:

```html
<div forCombobox multiple [(value)]="tags" [(query)]="query" [(open)]="open">
  <div forComboboxChips>
    @for (chip of selected(); track chip.value) {
    <span forComboboxChip [value]="chip.value">
      {{ chip.label }}
      <button forComboboxChipRemove>×</button>
    </span>
    }
    <input forComboboxInput placeholder="Add tags…" />
  </div>

  @if (open()) {
  <div forComboboxContent>
    @for (it of filtered(); track it.id) {
    <div forComboboxOption [value]="it.id" [label]="it.label">{{ it.label }}</div>
    }
  </div>
  }
</div>
```

In multi mode, options with `aria-selected="true"` keep appearing in the listbox by default. `aria-selected` lets screen readers announce them as already-picked. To hide already-selected entries, the consumer filters them out of the rendered set themselves.

### Chip keyboard

Chips are intentionally **out of the Tab cycle**: Tab from outside lands on the input, not on a chip. The user reaches chips via the input's Backspace heuristic; once focused, ArrowLeft/Right + Backspace/Delete drive everything (the ArrowLeft / ArrowRight roles swap under `dir="rtl"` so they always follow the visual order):

| Key on chip            | Action (LTR)                                                                              |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| **ArrowLeft**          | Focus previous chip; bounces if first.                                                    |
| **ArrowRight**         | Focus next chip; if last, hop to the input.                                               |
| **Backspace / Delete** | Remove this chip + focus the previous chip (or the input if it was the only / last chip). |
| **Escape**             | Return focus to the input.                                                                |

On a `readonly` combobox the chips keep the arrow keys and Escape, and Backspace / Delete remove nothing.

In RTL the chip cluster lays out right-to-left, so **ArrowRight** moves to the visually-next chip (DOM-previous) and **ArrowLeft** moves to the visually-previous one (DOM-next, hopping to the input at the leftmost visual edge).

`[forComboboxChipRemove]` is a click-only target (also out of Tab cycle) with auto-generated `aria-label="Remove <chip label>"`. The name is computed per chip, so the piece takes no `[ariaLabel]` input and ignores a static `aria-label` attribute. Localize it centrally by overriding the scope's builder:

<!-- snippet: fragment -->

```ts
@Component({
  providers: [provideForComboboxDefaults({ chipRemoveLabel: (label) => `Quitar ${label}` })],
})
```

### Multi-mode Backspace heuristic

When the input is empty (no query) and the user presses Backspace, focus jumps to the last chip. A second Backspace there removes it. While typing (input non-empty), Backspace falls through to the native delete-char.

## Open / close behavior

| Behavior                                | Default | Override                                                         |
| --------------------------------------- | ------- | ---------------------------------------------------------------- |
| Open on focus                           | `false` | `[openOnFocus]="true"`                                           |
| Open on query                           | `true`  | `[openOnQuery]="false"`                                          |
| Auto-highlight first option             | `true`  | `[autoHighlight]="false"` to require arrowing to an option first |
| Commit label / clear query on select    | `true`  | `[commitOnSelect]="false"`                                       |
| Clear value on query edit (single only) | `false` | `[clearOnQueryChange]="true"`                                    |
| Highlight the selection on open         | `first` | `openHighlight="selected"`                                       |
| Restore label / clear query on close    | `false` | `[restoreQueryOnClose]="true"`                                   |

`openHighlight` decides where the editable anatomy's highlight lands when the listbox opens from focus, click, ArrowDown / ArrowUp or `openOverlay()` without an argument. With `'selected'`, a single-select combobox showing "Spain" reopens on "Spain" rather than on the first option; with nothing selected, ArrowDown still lands on the first option and ArrowUp on the last. Opening from a typed query always highlights the first match, because the list is a filter result there, and the picker anatomy always opens on the selection. With [virtualization](#virtualization) the selection is not honoured: an open that would land on it highlights the first rendered enabled option instead. Both inputs take their default from the scope: `provideForComboboxDefaults({ openHighlight: 'selected', restoreQueryOnClose: true })`.

## Autocomplete modes

The `autocompleteMode` input mirrors the WAI-ARIA `aria-autocomplete` property:

- **`'none'`**: input is a free-text query; no completion.
- **`'list'`** _(default)_: listbox shows filtered options; input shows verbatim what the user typed.
- **`'inline'`**: the rest of the first matching label is auto-completed into the input as selected text; no listbox popup.
- **`'both'`**: listbox opens _and_ the input is auto-completed, combining `'list'` and `'inline'`.

Inline completion preserves the user's typed prefix as unselected and selects the appended remainder, so the next keystroke replaces the selection (matching native browser autofill behavior). Backspace deletes the selection without re-completing, so the user can always shorten the query.

The completed text is a suggestion: `query()` keeps the typed prefix until the user accepts it, and accepting writes the full label into `query` (emitting `(queryChange)`). These gestures accept a pending completion:

- **Tab**, before the listbox closes and focus moves on.
- **Enter** when no option is activated (the listbox is closed, or open with nothing highlighted).
- A caret move that keeps the completed text: **ArrowLeft** / **ArrowRight**, and **Home** / **End** while the listbox is closed. While it is open, Home and End move the highlight instead and the completion stays pending.
- A **click** in the input, and **blur**.

Typing replaces the suggestion, Backspace removes it, and Escape on an open listbox closes it and restores the typed prefix. Accepting never opens the listbox, so a completion accepted on blur does not reopen a popup the same click dismissed.

> **Pure `'inline'` needs a warm cache.** `'inline'` never opens the popup (per APG, `aria-autocomplete="inline"` has no listbox), so in the default `@if (open())` anatomy no `[forComboboxOption]` ever renders and the label cache starts cold. A first keystroke into a combobox that has never been opened completes against nothing; inline completion only works once the options have rendered at least once (the user opened the popup via ArrowDown or `[openOnFocus]`, warming the cache). If completion must work from the very first keystroke, use `'both'`, which opens the popup, so the options render and the cache warms. Leaving `[forComboboxContent]` permanently mounted instead is not a supported shape and warns in dev mode: mount **is** the open state for this surface, so it never runs `animate.enter` / `animate.leave`, and its dismissible layer stays active while closed.

## Dismiss events

Each dismiss reason emits a vetoable event from `[forCombobox]`. Call `preventDefault()` on the event to keep the listbox open.

| Output                 | When                                                              |
| ---------------------- | ----------------------------------------------------------------- |
| `(escapeKeyDown)`      | Escape pressed while the listbox is open and the input has focus. |
| `(pointerDownOutside)` | Pointer-down outside both input and content.                      |
| `(focusOutside)`       | Focus moves outside both input and content.                       |
| `(interactOutside)`    | Either of the two above.                                          |

## Focus & the `autoFocusOnOpen` / `autoFocusOnClose` hooks

The two anatomies have different focus models:

- **Editable anatomy**: the input retains focus the entire time the listbox is open and on close; the active option is tracked via `aria-activedescendant`, never via `.focus()`. The one automatic move is back to the input, when a close unmounts the popup while focus is inside it (a `[forComboboxAction]` whose `(activate)` closes the popup), gated by `[returnFocus]`. `(autoFocusOnOpen)` / `(autoFocusOnClose)` never fire. If you need to move focus elsewhere, do it from your own keydown handler. The combobox won't fight you.
- **Picker anatomy**: focus moves into the input on open and returns to the `[forComboboxTrigger]` on close, exactly like the other trigger-anchored overlays (`[forPopover]`, `[forDropdownMenu]`, `[forSelect]`). Both moves emit a vetoable event on `[forCombobox]`; call `preventDefault()` to keep focus where it is:

| Output               | When                                        | `preventDefault()` effect   |
| -------------------- | ------------------------------------------- | --------------------------- |
| `(autoFocusOnOpen)`  | Just before focus enters the input on open. | Focus stays on the trigger. |
| `(autoFocusOnClose)` | Just before focus returns to the trigger.   | Focus stays where it is.    |

Return focus is also gated by `[returnFocus]` (default `true`). It is skipped, and `(autoFocusOnClose)` is not emitted, after an outside-interaction close (a pointer-down or focus-out outside the panel, which leaves focus where it moved) and after a Tab close (Tab already advanced focus past the closing panel). Escape, a pick and programmatic closes still return focus.

## Object values

Real apps usually have richer option models (`{ id, label, ... }`) where the user-facing label and the comparison key differ, plus extra fields the consumer wants on selection. `[forCombobox]` is generic over `T` to support that without forcing the consumer to stringify and re-hydrate.

Three inputs configure the object behaviour. Defaults make string mode work unchanged:

| Input                 | Default                                                            | Purpose                                                                                                         |
| --------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `[compareWith]`       | `(a, b) => a === b`                                                | How two items compare. Override for object values so selection / removal locate by id (or any stable key).      |
| `[itemToStringLabel]` | `(item) => String(item)`                                           | Render an item as a string. Drives `commitOnSelect` writes into the input and the chip-label fallback.          |
| `[itemToFormValue]`   | `(item) => typeof item === 'string' ? item : JSON.stringify(item)` | Serialize an item for the hidden input. Override to emit a per-item id (or any wire format your backend wants). |

```html
@let q = query().toLowerCase(); @let filtered = cities().filter((c) =>
c.name.toLowerCase().includes(q));

<div
  forCombobox
  [(query)]="query"
  [(value)]="value"
  [(open)]="open"
  [compareWith]="byId"
  [itemToStringLabel]="toName"
  name="city"
  [itemToFormValue]="toId"
>
  <input forComboboxInput placeholder="Search a city…" />
  @if (open()) {
  <div forComboboxContent>
    @for (c of filtered; track c.id) {
    <div forComboboxOption [value]="c">{{ c.name }}</div>
    }
  </div>
  }
</div>
```

<!-- snippet: fragment -->

```ts
interface City {
  id: string;
  name: string;
}

readonly query = signal('');
readonly value = signal<readonly City[]>([]);
readonly open = signal(false);
readonly cities = signal<readonly City[]>([
  { id: 'paris', name: 'Paris' },
  { id: 'berlin', name: 'Berlin' },
]);

readonly byId = (a: City, b: City) => a.id === b.id;
readonly toName = (c: City) => c.name;
readonly toId = (c: City) => c.id;
```

The same three inputs cover multi mode + chips: bind `<span forComboboxChip [value]="chip.value">` to the object and the chip's resolved `label()` falls back through `itemToStringLabel` when the option cache is cold (e.g. chips rendered before the listbox has opened).

## Virtualization

For very large option sets (1k+) the consumer can render only the visible window and let the directive coordinate navigation across the full source. The wiring lives on `ForComboboxVirtualized` (`[forComboboxVirtualized]`, `exportAs: 'forComboboxVirtualized'`), placed on the same element as `[forCombobox]` and imported from `forty-cdk/combobox` next to `ForCombobox`. Non-virtualized usage is unchanged, and a combobox without the directive never bundles the virtualized navigation engine.

| `ForComboboxVirtualized` member             | Purpose                                                                                                                                                                  |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `[totalCount]: number \| undefined`         | Length of the **filtered** source array. Drives `aria-setsize` and lets navigation walk past the rendered window. Leave `undefined` (default) for non-virtualized lists. |
| `[visibleRange]: [start, end) \| undefined` | Inclusive-exclusive index range currently rendered in the DOM. Pulled from your virtualizer's `getVirtualItems()`.                                                       |
| `[dataVersion]: unknown`                    | Bind any value that changes when the source is re-sorted or refreshed without its length changing, so navigation never lands on a stale off-window entry.                |
| `(scrollToIndex)`                           | Emitted when arrow keys (or Home / End) need to land on an option whose absolute index falls outside `visibleRange()`. Wire to the virtualizer's `scrollToIndex(idx)`.   |
| `invalidateSnapshot()`                      | The imperative twin of `[dataVersion]`, for a same-length refresh you cannot express through the input. No-op while `totalCount` is unset.                               |

Each rendered option also binds `[forComboboxOption][posInSet]`, its absolute index in the source array. It is required when virtualizing: the directive keeps option data keyed by this index so it survives unmount.

How navigation flows when virtualizing:

1. The user presses **End** while the visible window is `[0, 20)` and the source has 1000 items.
2. The directive computes the next index (999) against `totalCount`. It's outside `visibleRange`, so the directive emits `(scrollToIndex)=999` and remembers 999 as the pending pos.
3. Your virtualizer scrolls; the directive's `@for` mounts the option for index 999.
4. As soon as that option registers (at the matching `posInSet`), the directive seeds `aria-activedescendant` to its id.

Opening seeds the highlight from the rendered window only: the first rendered enabled option, or the last for an ArrowUp with nothing selected. An open that would land on the committed selection (`openHighlight="selected"`, the picker anatomy, `[forComboboxToggle]`) lands on the first rendered enabled option too, because the selection may sit outside the window and the directive cannot know its index.

Inline autocomplete matches against the most recently rendered window overlaid with the position snapshot, so completion against off-screen labels still works. `selected().label` reads a separate, selection-keyed cache instead. That cache is bounded by the selection, so the label of a selected option survives close / re-open and any number of query rebuilds, but it is **not** resolved from the position snapshot: a value that enters the selection while its option is outside the rendered window (a `[(value)]` write restoring a saved selection, say) falls back to `[itemToStringLabel]` until that option renders once. Supply `[itemToStringLabel]` whenever the selection can be seeded from outside the list.

```html
<div
  forCombobox
  forComboboxVirtualized
  [(query)]="query"
  [(value)]="value"
  [(open)]="open"
  [totalCount]="filtered().length"
  [visibleRange]="v.range()"
  (scrollToIndex)="v.scrollToIndex($event, { align: 'auto' })"
>
  <input forComboboxInput placeholder="Search 100k items…" />
  @if (open()) {
  <div forComboboxContent #scroll style="overflow: auto; max-height: 320px">
    <div [style.height.px]="v.totalSize()" style="position: relative">
      @for (vi of v.virtualItems(); track vi.key) {
      <div
        forComboboxOption
        [value]="filtered()[vi.index]!.id"
        [label]="filtered()[vi.index]!.label"
        [posInSet]="vi.index"
        [style.transform]="'translateY(' + vi.start + 'px)'"
        style="position: absolute; left: 0; right: 0"
      >
        {{ filtered()[vi.index]!.label }}
      </div>
      }
    </div>
  </div>
  }
</div>
```

<!-- snippet: fragment -->

```ts
readonly query = signal('');
readonly value = signal<readonly string[]>([]);
readonly open = signal(false);
// `filtered()` is the consumer's own filtered source array (see "Filtering is the consumer's job").

readonly scrollRef = viewChild<ElementRef<HTMLElement>>('scroll');
readonly scrollElement = computed(() => this.scrollRef()?.nativeElement ?? null);
readonly v = injectVirtualizer({
  count: computed(() => this.filtered().length),
  estimateSize: () => 36,
  scrollElement: this.scrollElement,
});
```

This uses the library's own [`injectVirtualizer`](../virtualization/README.md) core: `v.virtualItems()` is the windowed slice, `v.totalSize()` the spacer height, `v.range()` feeds `[visibleRange]`, and `v.scrollToIndex(idx)` brings an absolute index into view. The scroll container belongs to the consumer's virtualizer, not the directive (here `[forComboboxContent]` is the scroll element).

`[totalCount]` is also the result count the message pieces read: `[forComboboxStatus]`'s `count()` reports it rather than the size of the rendered window, so `{{ status.count() }} results.` announces the full count once and stays put while the window scrolls, and `[forComboboxEmpty]` stays hidden while a window with results has not rendered yet.

When `[forComboboxVirtualized]` is absent or its `[totalCount]` is omitted, the combobox falls back to `options().length` and behaves exactly as before: `aria-setsize` is left to the platform default and navigation never emits `(scrollToIndex)`.

> **Disabled options off-screen.** The directive learns an option's `disabled` only when it's been rendered at least once. While the consumer can pre-mark disabled rows with their own filter (most apps do), arrow nav cannot skip an off-screen disabled option it has never seen: it will land on it, the option will mount, and the next arrow press skips. Mark disabled rows in the source array if this matters.

> **Listbox virtualization** ships the same contract: `[forListbox]` defaults to roving tabindex (DOM focus on the actual option element) and switches to the `aria-activedescendant` model when you add `[forListboxVirtualized]` with `[totalCount]`. See the [Listbox README "Virtualization"](../listbox/README.md#virtualization) section.

## Writing direction

`[forCombobox]` exposes a `dir: 'ltr' | 'rtl' | null` input (default `null`: inherited from the nearest `[dir]` ancestor or `<html dir>`, falling back to `'ltr'`). It drives:

- **Chip keyboard navigation**: ArrowLeft / ArrowRight roles swap so they follow the visual order of the chip cluster, not the DOM order. See _Chip keyboard_ above.
- **Default popover placement**: `align` defaults to `'start'` and `side` to `'bottom'`. `start` and `end` resolve against the writing direction, so the default anchors the listbox to the visually-leading edge of the input in both LTR and RTL, and a consumer-provided `[align]` follows the direction the same way. `provideForComboboxDefaults({ align, side })` sets either for a whole scope.

The native `<input>` handles caret movement and BiDi from the document's CSS `direction` already, so there's nothing extra to do for the typed text itself.

## Filtering is the consumer's job

The primitive is headless: it does **not** filter the registered options. The consumer reads `[forCombobox][(query)]`, applies whatever match logic they want, and renders the filtered subset with `@for`. Each rendered `[forComboboxOption]` registers itself; the listbox tracks the live set automatically.

```html
@let q = query().toLowerCase(); @let filtered = items.filter(it =>
it.label.toLowerCase().includes(q));

<div forCombobox #combobox="forCombobox" [(query)]="query" [(value)]="value">
  <input forComboboxInput placeholder="Search a fruit…" />
  @if (combobox.open()) {
  <div forComboboxContent>
    @for (it of filtered; track it.id) {
    <div forComboboxOption [value]="it.id" [label]="it.label">{{ it.label }}</div>
    }
    <div forComboboxEmpty>No matches.</div>
  </div>
  }
</div>
```

`[(query)]` (the typed text) and `[(value)]` (the committed selection / form state) are the consumer's. Open state is separate: `[forCombobox]` owns it as a `model<boolean>`, and since the directive is `exportAs: 'forCombobox'` you can read it straight off a template reference variable (`#combobox="forCombobox"`) and gate `[forComboboxContent]` on `combobox.open()`. Focus / query / arrow keys flip it; Escape, Tab, and outside-pointer flip it back. You need no separate `open` signal and no `[(open)]`. Bind `[(open)]="mySignal"` (as the multi / object / virtualization examples do) only when the component class needs to read or drive open state itself.

### Static options alongside the `@for`

A sentinel option (an "Add new…" action, a "No results" row, a pinned default) can be rendered **statically** above or below the `@for` list. It does not need to be folded into the filtered collection:

```html
<div forComboboxContent>
  <div forComboboxOption [value]="addSentinel" [label]="'Add new…'">Add new…</div>
  @for (it of filtered; track it.id) {
  <div forComboboxOption [value]="it.id" [label]="it.label">{{ it.label }}</div>
  }
</div>
```

Static and `@for`-rendered options share the same registry, navigation order (DOM order), filtering, and label cache. This is right when the entry _selects_ (adds to `value` and commits). For a pinned entry that is a pure side-effect and must **not** land in `value` ("Create new…", "Manage tags…"), reach for [`[forComboboxAction]`](#action-items) instead.

## Signal Forms

`[forCombobox]` implements `FormValueControl<readonly T[]>`. Pair with `[formField]` for auto-wiring with `@angular/forms/signals`:

```html
<div forCombobox [formField]="form.country">
  <input forComboboxInput />
  …
</div>
```

A Signal Forms reset (`form().reset()` or `form.country().reset(value)`) rewrites `query` too, so the input never keeps text the reset value does not hold. In the editable single-select anatomy with `commitOnSelect`, the input shows the label of the selection the reset leaves, and it is empty when that selection is. In multi mode, in the picker anatomy and without `commitOnSelect`, the reset empties it.

For a legacy `<form action="…">` flow, set `[name]`, and the directive mirrors `[(value)]` into N `<input type="hidden">` siblings (one per array entry; zero when empty). String values land verbatim in the hidden input; object values default to `JSON.stringify` (override via `[itemToFormValue]`, see below). A native reset of the owning `<form>` returns `value` and `query` to what they held when the combobox first rendered, and the input shows that query again. With `[required]` bound, an empty combobox blocks native submission the way a native `<select required>` does: the directive mounts one unnamed, visually hidden `<input required tabindex="-1" aria-hidden="true">` beside the hidden inputs, so the browser's constraint validation fails and `form:invalid` matches. When the browser reports the form, focus moves to the input, or to the trigger in the picker anatomy. That input submits nothing, is skipped while the combobox is disabled, and is satisfied once a value is selected, whatever the query holds.

A single-select field is modeled as the same `readonly T[]`, kept at length ≤ 1, and bound with `[formField]` directly, so single mode needs no adapter. A `FieldTree<T | null>` cannot bind here; map to that shape at the edge that needs it. See [the selection value-type contract](../../../docs/selection-value-type-contract.md).

## Keyboard

Focus stays in the input throughout: arrow keys move the listbox's _active descendant_ (the highlighted option), not DOM focus.

| Key                                          | Action                                                                                                                                    |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **ArrowDown**                                | Open listbox + move activedescendant to next enabled option (or first when none; the selection under `openHighlight="selected"`).         |
| **ArrowUp**                                  | Open listbox + move activedescendant to previous enabled option (or last when none; the selection under `openHighlight="selected"`).      |
| **Home** _(open)_                            | Move activedescendant to first enabled option.                                                                                            |
| **End** _(open)_                             | Move activedescendant to last enabled option.                                                                                             |
| **PageUp** _(open)_                          | Move activedescendant to first enabled option.                                                                                            |
| **PageDown** _(open)_                        | Move activedescendant to last enabled option.                                                                                             |
| **Enter** _(open)_                           | Activate the activedescendant (single: replace + close; multi: toggle + stay open).                                                       |
| **Escape** _(open)_                          | Close the listbox. Focus stays in the input.                                                                                              |
| **Tab** _(open, no action)_                  | Close the listbox and let Tab flow to the next focusable. In the picker anatomy Tab continues from the trigger and Shift+Tab lands on it. |
| **Tab / Shift+Tab** _(open, action present)_ | Move focus around the input↔actions ring without dismissing (see [Action items](#action-items)).                                          |
| **Backspace** _(empty input, multi only)_    | Focus the last chip; a second Backspace there removes it.                                                                                 |
| **ArrowLeft / ArrowRight**                   | Move the caret, accepting a pending inline completion.                                                                                    |
| Printable keys                               | Update `query`. With `'inline'` / `'both'` autocomplete, complete the rest of the first match into the input as selected text.            |

With `'inline'` / `'both'` autocomplete, Tab, Enter with no option activated, and Home / End while closed also accept a pending completion (see [Autocomplete modes](#autocomplete-modes)).

Hovering an option also makes it the activedescendant, so mouse and keyboard intent stay synchronized. For a short window after the directive scrolls an option into view (arrow navigation, the auto-highlight seed after the list changes, and the reveal on open), a hover is ignored, so an option the scroll slides under a resting cursor cannot take the highlight.

## Accessibility

Implements the [WAI-ARIA Combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).

- **Name the input.** `role="combobox"` takes its name from the author, and a placeholder is only a fallback that disappears once the user types. The root's `ariaLabel` names the listbox, not the input. Give `[forComboboxInput]` a `<label for>`, an `aria-label` or an `aria-labelledby`, or wrap the combobox in `[forField]` with a `[forLabel]`. In the picker anatomy, label `[forComboboxTrigger]` the same way, for example `aria-labelledby` pointing at a visible label and at the element showing the value.
- Apply the input directive to an actual `<input>`: the browser's caret and selection semantics are what make inline autocomplete work, and screen readers expect a real text field for `role="combobox"`.
- `role="listbox"` lives on `[forComboboxContent]` in the editable anatomy and on `[forComboboxList]` in the picker anatomy; the input's `aria-controls` targets whichever carries it. In the picker anatomy the popup surface (`[forComboboxContent]`) is a `role="dialog"` with the same name as the trigger (a static `aria-label` or `aria-labelledby` on the surface wins), so it can hold the input next to the list without an `aria-required-owned-elements` violation. The "editable + list" shape, with no trigger, leaves it role-less.
- `aria-multiselectable="true"` (multi mode) and the labelled role (`aria-label` / `aria-labelledby`, pointing at the input) sit on whichever element carries `role="listbox"`: content in the editable anatomy, the list in the picker anatomy.
- `[forComboboxTrigger]` (picker anatomy) is a real `<button>` with `role="combobox"`, reflecting `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls` (the dialog surface, while open), an `id` (a static one is kept), and native `disabled` from the combobox's effective disabled. It also reflects `aria-required`, `aria-invalid`, `aria-busy` and `aria-readonly` (truthy-only) from the root, so a closed picker announces a required, failing or validating field: the input carrying the same state only exists while the panel is open. It keeps the role while the dialog is open, next to the `role="combobox"` search input inside it. The popup is a dialog rather than a listbox because focus moves into the search input inside it. It is exempt from the popup's outside-pointer dismissal layer, like the input.
- `[forComboboxContent]` and `[forComboboxList]` cancel a `mousedown` that would otherwise move focus onto the surface or blur the input, so a press between options leaves focus in the input. A press on a focusable descendant is let through.
- `[forComboboxToggle]` (editable anatomy) is a real `<button>` with `tabindex="-1"`, a localizable `aria-label`, `aria-expanded`, `aria-controls` (the listbox, while open) and native `disabled`. It cancels `mousedown` so focus stays in the input, and it is exempt from the outside-pointer dismissal layer.
- `[forComboboxClear]` has `tabindex="-1"` and a localizable `aria-label`. It cancels `mousedown` too, and is exempt from the outside-pointer dismissal layer, so clearing an open listbox leaves it open with focus in the input and the combobox untouched.
- In single mode, `aria-selected="true"` follows the activedescendant (the option Enter would activate). In multi mode it follows membership in `value()`, so every selected option carries `aria-selected="true"` simultaneously.
- `data-state="checked" | "unchecked"` always reflects membership in `value()`, so consumers can paint a checkmark icon with pure CSS regardless of mode.
- `data-highlighted=""` marks the option that is the current `aria-activedescendant`. Because focus stays on the `<input>`, there is no `:focus` on the option to style. `data-highlighted` is the canonical CSS hook.
- Disabled options keep the host `aria-disabled="true"`. Click and hover (activedescendant pinning) are no-ops on disabled options.
- `[forComboboxSeparator]` is skipped by keyboard navigation. It is always presentational: `role="none"` and no `aria-orientation`, because it sits inside the `role="listbox"` (the content in the editable anatomy, the list in the picker anatomy), which may only own `option` / `group` children. `data-orientation` is always stamped for styling. When the split must be announced, wrap the options on each side in a `[forComboboxGroup]` with a `[forComboboxGroupLabel]`.
- `[forComboboxGroup]` is purely advisory grouping: options inside still register flatly with the root, so navigation flows through groups without interruption.
- `[forComboboxEmpty]` announces its message politely when filtering removes all matches, and again whenever its text changes while it is shown. It goes through `LiveAnnouncer` and carries no `role`, so do not add `role="status"` or `aria-live` to it: the message would be read twice.
- `[forComboboxStatus]` carries `role="status"` and nothing else. The role already implies `aria-live="polite"` and `aria-atomic="true"`, so its text is announced, whole, each time it changes.
- Non-option pieces (`[forComboboxAction]`, and ideally `[forComboboxEmpty]` / `[forComboboxStatus]`) belong inside `[forComboboxContent]` but **outside** `[forComboboxList]`, because `role="listbox"` may only own `option` / `group` children (`aria-required-owned-elements`). Wrapping the options in a `[forComboboxList]` (the "editable + list" shape) makes those pieces siblings of the listbox. `[forComboboxAction]` **requires** a `[forComboboxList]` and throws `[forty-cdk/combobox]` without one; `[forComboboxEmpty]` / `[forComboboxStatus]` stay lenient in the bare editable anatomy (documented compromise, see the [editable-anatomy caveat](#anatomy)).
- The input element is exempt from the listbox's outside-pointer dismissal layer, so a click on the input while the listbox is open routes through `(click)` (toggle / focus open) instead of double-firing as an outside dismissal.

## Styling

forty-cdk ships no styles: put your own class on each piece and key your CSS off the `data-*` attributes listed under [Data attributes](#data-attributes), not off the `for*` selectors ([Styling forty-cdk](../../../docs/styling.md) explains why).

### CSS custom properties

`[forComboboxContent]` is portaled to `document.body` and gets its position resolved by floating-ui. The resolved geometry is exposed as custom properties on the content host (cleared on close):

| Custom property                           | Type / range        | Meaning                                                                                                        |
| ----------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------- |
| `--for-floating-anchor-width`             | px                  | Anchor (input / wrapper) width. Match the listbox to the input with `width: var(--for-floating-anchor-width)`. |
| `--for-floating-anchor-height`            | px                  | Anchor height.                                                                                                 |
| `--for-floating-available-width`          | px                  | Space available along the inline axis (floating-ui `size` middleware). Clamp with `max-width`.                 |
| `--for-floating-available-height`         | px                  | Space available along the block axis. Clamp with `max-height`.                                                 |
| `--for-floating-content-transform-origin` | `<origin>` keywords | `transform-origin` matching the resolved side / align, so a `scale` enter animation pivots from the input.     |

> `[forComboboxContent]` is portaled to `document.body`, so it lives outside your component's view-encapsulated styles. Style it with global CSS (or a class you pass through) and the shared positioner properties above. See [Styling floating content](../../../docs/styling-floating-content.md) for the full positioner-variable list and the portal styling rules.

```css
.combobox-option[data-highlighted] {
  background: var(--accent);
}

.combobox-option:not([data-disabled]) {
  cursor: pointer;
}
```

## Wrapping in a design system

[Wrapping form primitives](../../../docs/wrapping-form-primitives.md) documents both supported wrapper patterns: `hostDirectives` with the exported `FOR_COMBOBOX_HOST_DIRECTIVE_INPUTS` / `FOR_COMBOBOX_HOST_DIRECTIVE_OUTPUTS` name tuples, and subclassing. A virtualized wrapper adds `ForComboboxVirtualized` as a second `hostDirectives` entry and re-exposes its surface with `FOR_COMBOBOX_VIRTUALIZED_HOST_DIRECTIVE_INPUTS` / `FOR_COMBOBOX_VIRTUALIZED_HOST_DIRECTIVE_OUTPUTS`.
