---
title: Select
group: primitives
archetype: [overlay, form-control]
apgUrl: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/
---

# Select

A custom select: a trigger that opens a portaled listbox popup to pick one or many options, with groups and separators.

It implements the select-only combobox pattern (`role="combobox"` on the trigger, `role="listbox"` on the surface, `role="option"` on items) and the `FormValueControl<readonly T[]>` interface from `@angular/forms/signals`.

`[forSelect]` is generic over the option value type `T` (default `string`). Bind primitive ids for the simple case or full objects for richer models. The directive infers `T` from `[(value)]` and `[forSelectOption][value]`. See [Object values](#object-values) for the object-mode contract.

> New to overlays in forty-cdk? [Your first overlay](../../../docs/your-first-overlay.md) walks a Popover from empty markup to styled-and-animated and explains the `@if` / open-state model and the portal → global CSS rule.

## When to choose

- **Select**: a trigger that opens a portaled `role="listbox"` popup. There is no text entry: the value comes from the options, and typing only jumps to a matching one (typeahead). Choose it when the option set is short enough to scan.
- **[Combobox](../combobox/README.md)**: the same popup behind an editable `<input>`, where typing filters the list as the user goes. Choose it when the list is long enough that scanning it is the slow part.
- **[Listbox](../listbox/README.md)**: an in-page list under roving tabindex, with the same option semantics but no overlay and no trigger. Choose it when the choices should stay visible.
- **[Dropdown Menu](../dropdown-menu/README.md)**: when the surface runs commands rather than holding a value. A menu is not a form control.

## Anatomy

```html
<div forSelect #select="forSelect" [(value)]="value" placeholder="Pick a fruit">
  <button forSelectTrigger>
    <span forSelectValue></span>
  </button>

  <!-- @if (select.open()) { -->
  <div forSelectContent>
    <div forSelectGroup>
      <div forSelectGroupLabel>Fruit</div>
      <button forSelectOption value="apple">
        <span forSelectIndicator>✓</span>
        Apple
      </button>
      <button forSelectOption value="banana">Banana</button>
    </div>

    <hr forSelectSeparator />

    <button forSelectOption value="other">Other</button>
  </div>
  <!-- } -->
</div>
```

`[forSelectAnchor]` (optional) wraps a decorated field box so the listbox positions against it instead of the trigger. See [Anchoring to a field box](#anchoring-to-a-field-box).

## Examples

Open the listbox from the trigger, move with the arrow keys and commit with `Enter`. Until something is chosen, the `[forSelectValue]` inside the trigger keeps `data-placeholder`.

```ts
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  ForSelect,
  ForSelectContent,
  ForSelectGroup,
  ForSelectGroupLabel,
  ForSelectIndicator,
  ForSelectOption,
  ForSelectSeparator,
  ForSelectTrigger,
  ForSelectValue,
} from 'forty-cdk/select';

interface Option {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

@Component({
  selector: 'app-select-default-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ForSelect,
    ForSelectTrigger,
    ForSelectValue,
    ForSelectContent,
    ForSelectOption,
    ForSelectIndicator,
    ForSelectGroup,
    ForSelectGroupLabel,
    ForSelectSeparator,
  ],
  template: `
    <div
      forSelect
      #select="forSelect"
      class="select-field"
      [(value)]="value"
      placeholder="Pick your stack"
    >
      <button forSelectTrigger aria-label="Tech stack" type="button" class="select-trigger">
        <span forSelectValue></span>
        <svg class="select-chevron" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="m19.5 8.25-7.5 7.5-7.5-7.5"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      @if (select.open()) {
        <div forSelectContent class="select-content" animate.enter="select-pop-in">
          <div forSelectGroup>
            <div forSelectGroupLabel class="select-group-label">Frontend</div>
            @for (opt of frontend; track opt.value) {
              <button
                forSelectOption
                type="button"
                class="select-option"
                [value]="opt.value"
                [disabled]="opt.disabled ?? false"
              >
                <span forSelectIndicator class="select-indicator">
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
                {{ opt.label }}
              </button>
            }
          </div>

          <hr forSelectSeparator class="select-separator" />

          <div forSelectGroup>
            <div forSelectGroupLabel class="select-group-label">Backend</div>
            @for (opt of backend; track opt.value) {
              <button
                forSelectOption
                type="button"
                class="select-option"
                [value]="opt.value"
                [disabled]="opt.disabled ?? false"
              >
                <span forSelectIndicator class="select-indicator">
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
                {{ opt.label }}
              </button>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class SelectDefaultExample {
  protected readonly frontend: readonly Option[] = [
    { value: 'angular', label: 'Angular' },
    { value: 'react', label: 'React' },
    { value: 'vue', label: 'Vue' },
    { value: 'svelte', label: 'Svelte', disabled: true },
  ];

  protected readonly backend: readonly Option[] = [
    { value: 'node', label: 'Node.js' },
    { value: 'deno', label: 'Deno' },
    { value: 'bun', label: 'Bun' },
  ];

  protected readonly value = signal<readonly string[]>([]);
}
```

### Multi select

With `multiple` set, open the list and pick a few tags: each click toggles one in or out and the list stays open, while the trigger shows what you picked. `Tab`, `Escape` or a click outside closes it. [Multi mode](#multi-mode) adds the range keys, such as `Shift`+arrow and `Ctrl`/`Cmd`+`A`.

### macOS-style item alignment

With `position="item-aligned"`, open the list: Germany, the preselected country, opens right over the trigger, with the other countries above and below it. Pick another and reopen to see the list shift so your new pick sits under the trigger. [macOS-style alignment](#macos-style-alignment) lists the inputs this mode ignores and the available-height variable.

### Object values & typeahead

`forSelect` is generic over `T`: bind whole objects to `[forSelectOption][value]`, match them by a stable key with `[compareWith]`, and serialize what a native form submits with `[itemToFormValue]`. Typeahead mirrors native `<select>`. With the listbox open, printable keys jump to the first match.

### Signal Forms

`forSelect` implements `FormValueControl<readonly T[]>` from `@angular/forms/signals`, so a single `[formField]` binding wires the value, validation status and touched flag both ways, with no `ControlValueAccessor`. The field is required and reflects `data-invalid` / `data-touched` after a blur without a choice.

```html
<div forSelect [formField]="form.color">
  <button forSelectTrigger class="select-trigger">
    <span forSelectValue placeholder="Color"></span>
  </button>
  …
</div>
```

### Virtualized (5,000 options)

Adding `forSelectVirtualized` with `[totalCount]` switches `ForSelect` to the virtualized activedescendant model: `[forSelectContent]` becomes the single `Tab` stop and the active option is tracked by `aria-activedescendant`, so rows recycle as the listbox scrolls. The window is rendered with the library's `injectVirtualizer` core.

## API

Only the positioning inputs every anchored root inherits are tabulated for this primitive so far. See the feature sections below for the other inputs and their prose descriptions.

### `ForSelect` positioning inputs

| Property              | Type                                    | Description                                                                                                                                                                           |
| --------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `side`                | `input<FloatingSide>`                   | Anchor side (`'top'` / `'right'` / `'bottom'` / `'left'`). Falls back to `provideForSelectDefaults`.<br>**Default:** `'bottom'`                                                       |
| `align`               | `input<FloatingAlign>`                  | Alignment along `side` (`'start'` / `'center'` / `'end'`). Falls back to `provideForSelectDefaults`.<br>**Default:** `'start'`                                                        |
| `sideOffset`          | `input<number>`                         | Gap (px) between the anchor and the content along the main axis. Falls back to `provideForSelectDefaults`.<br>**Default:** `4`                                                        |
| `alignOffset`         | `input<number>`                         | Gap (px) along the cross axis (parallel to `side`).<br>**Default:** `0`                                                                                                               |
| `avoidCollisions`     | `input<boolean>`                        | When `true`, `flip` and `shift` keep the content inside the viewport. Set `false` for strict positioning where overflow is acceptable.<br>**Default:** `true`                         |
| `collisionPadding`    | `input<number>`                         | Padding (px) for the `flip` / `shift` / `size` collision middlewares. Falls back to `provideForSelectDefaults`.<br>**Default:** `8`                                                   |
| `sticky`              | `input<'partial' \| 'always' \| false>` | `'always'` keeps the requested placement even when the content leaves the viewport. `'partial'` and `false` let `shift` slide it back into view.<br>**Default:** `'partial'`          |
| `hideWhenDetached`    | `input<boolean>`                        | When `true`, the content carries `data-detached` while the anchor has scrolled out of every clipping ancestor, so CSS can hide it.<br>**Default:** `false`                            |
| `clipUntilPositioned` | `input<boolean>`                        | Clips the content until its first position resolves, so it never flashes at the viewport corner. Set `false` so an `animate.enter` plays from its first frame.<br>**Default:** `true` |

All nine are no-ops in modal mode, and every one but `collisionPadding` is a no-op with `position="item-aligned"`; see [macOS-style alignment](#macos-style-alignment) and [Modal touch presentation](#modal-touch-presentation).

### Data attributes

| Piece                  | Attribute          | Values                     |
| ---------------------- | ------------------ | -------------------------- |
| `[forSelect]`          | `data-state`       | `open` \| `closed`         |
| `[forSelect]`          | `data-disabled`    | present \| absent          |
| `[forSelect]`          | `data-readonly`    | present \| absent          |
| `[forSelect]`          | `data-touched`     | present \| absent          |
| `[forSelect]`          | `data-dirty`       | present \| absent          |
| `[forSelect]`          | `data-pending`     | present \| absent          |
| `[forSelect]`          | `data-invalid`     | present \| absent          |
| `[forSelectTrigger]`   | `data-state`       | `open` \| `closed`         |
| `[forSelectTrigger]`   | `data-disabled`    | present \| absent          |
| `[forSelectTrigger]`   | `data-readonly`    | present \| absent          |
| `[forSelectValue]`     | `data-placeholder` | present \| absent          |
| `[forSelectContent]`   | `data-state`       | `open` \| `closed`         |
| `[forSelectContent]`   | `data-orientation` | `vertical` \| `horizontal` |
| `[forSelectOption]`    | `data-state`       | `checked` \| `unchecked`   |
| `[forSelectOption]`    | `data-disabled`    | present \| absent          |
| `[forSelectOption]`    | `data-highlighted` | present \| absent          |
| `[forSelectIndicator]` | `data-state`       | `checked` \| `unchecked`   |
| `[forSelectSeparator]` | `data-orientation` | `horizontal` \| `vertical` |

`data-highlighted` marks the active option: the one the pointer is over, else the keyboard's (shared vocabulary with the listbox / menu / combobox primitives; see [Pointer highlight](#pointer-highlight)). In popper mode `[forSelectContent]` also carries the positioner markers `data-side` / `data-align` / `data-placement` (and `data-detached` while `hideWhenDetached` is active); in `item-aligned` mode it carries `data-position="item-aligned"` instead. See [Styling floating content](../../../docs/styling-floating-content.md).

## Scoped defaults

`provideForSelectDefaults` configures positioning and keyboard defaults for an injector subtree, either at the application root or in any component's `providers` array. Partial overrides inherit unspecified keys from the parent scope (or the library fallbacks at the root).

| Key                     | Library fallback | Meaning                                                                                                                                                                                                                                                                    |
| ----------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `side`                  | `'bottom'`       | Anchor side for selects that don't set `side` themselves.                                                                                                                                                                                                                  |
| `align`                 | `'start'`        | Alignment along `side` for selects that don't set `align` themselves.                                                                                                                                                                                                      |
| `sideOffset`            | `4`              | Main-axis gap (px) for selects that don't set `sideOffset` themselves.                                                                                                                                                                                                     |
| `collisionPadding`      | `8`              | Collision-middleware padding (px) for selects that don't set it themselves.                                                                                                                                                                                                |
| `loop`                  | `true`           | Whether arrow navigation wraps past the first / last enabled option, for selects that don't set `loop` themselves.                                                                                                                                                         |
| `selectionFollowsFocus` | `false`          | Single mode only: whether a keyboard focus move (arrow navigation or a typeahead match) also selects the focused option while the listbox is open, for selects that don't set `selectionFollowsFocus` themselves. See [Selection follows focus](#selection-follows-focus). |

Per-instance inputs always win over the scope defaults. A virtualized select does not inherit `selectionFollowsFocus` from the scope: selection cannot follow an `aria-activedescendant` move that resolves off-window, so the key leaves it alone, multi-select or not. Only a `[selectionFollowsFocus]` bound on the element itself is rejected, by a dev-mode error from the first keyboard move. `side` / `align` / `sideOffset` are no-ops under `position="item-aligned"`, where only `collisionPadding` is honored, and every one of the four placement keys is a no-op in modal mode. See [macOS-style alignment](#macos-style-alignment) and [Modal touch presentation](#modal-touch-presentation).

<!-- snippet: fragment -->

```ts
import { provideForSelectDefaults } from 'forty-cdk/defaults';

// Every select in the app opens above its trigger, aligned to the end edge
bootstrapApplication(App, {
  providers: [provideForSelectDefaults({ side: 'top', align: 'end' })],
});

// component-level override layers on top, per key
@Component({
  providers: [provideForSelectDefaults({ sideOffset: 0 })],
  ...
})
class CompactToolbar {}
```

## Mount/visibility convention

`[forSelectContent]` follows the floating-overlay convention: the consumer's signal drives `@if`, the directive emits dismiss events (forwarded by the root primitive) when it wants to be unmounted. No `[hidden]`. The trigger's own click toggles the same signal: `[forSelect]` exposes `open` as a `model<boolean>`, so two-way binding works out of the box.

## Initial focus on open

When the listbox mounts, focus lands per the trigger's hint:

- **Click / Enter / Space / ArrowDown** → focuses the currently-selected option, falling back to the first enabled option when no selection exists.
- **ArrowUp** → focuses the currently-selected option, or the last enabled option when no selection exists.
- **Home / End** → focuses the first / last enabled option, whatever is selected.

Override programmatically with `forSelect.overlay.openOverlay('first' | 'last' | 'selected')`. The same targets hold on the [virtualized path](#virtualization), where they land `aria-activedescendant` instead of DOM focus.

Once the listbox has been positioned, the option that received focus is scrolled into view, so an open on the last option of a long list reveals it inside a `max-height: var(--for-floating-available-height)` surface.

## Pointer highlight

Moving the pointer over an enabled option hands it `data-highlighted`, so exactly one option is ever decorated no matter which device the user reached for. This matches the feel of `[forCombobox]`, `[forListbox]` and the menu family. Style that one attribute; you do not need a separate `:hover` rule (and combining both is what puts two rows in a highlighted state at once).

Four properties of the pointer channel:

- **It never selects and never moves DOM focus**, not even with `selectionFollowsFocus` set, because that input commits on every _keyboard_ focus move and hovering is not one. The pointer's own click still activates, and the multi-select range anchor `Shift+Space` spans from is untouched.
- **The keyboard takes it back on the next move.** In the default path the highlight falls back to the DOM-focused option, so the first arrow / typeahead move drops the pointer highlight; in the virtualized path (`[forSelectVirtualized]` with `totalCount` set) hover moves `aria-activedescendant` itself, so the highlight and the option `Enter` activates never disagree there.
- **Moving the pointer off `[forSelectContent]` releases it.** In the default path the highlight goes back to the DOM-focused option (the one `Enter` activates), so an open listbox never keeps a row decorated with the cursor somewhere else on the page. Crossing between two adjacent options is not a leave: the highlight moves straight from one to the other without blinking off. In the virtualized path the pointer's claim persists, because there it _is_ `aria-activedescendant` and dropping it would leave the listbox with no active option.
- **A programmatic scroll cannot hijack it.** Opening the listbox scrolls the option that received focus into view, and keyboard navigation scrolls the active one. Either can slide a different option under a stationary cursor and make the browser fire a synthetic `pointermove` for it. Moves arriving in a short window after such a scroll are ignored, so the focused option keeps the highlight a mouse-opened listbox gives it (see [Initial focus on open](#initial-focus-on-open)).

A hover on a disabled option is ignored, and the highlight falls back to the focused option if the hovered one is disabled or unmounted while the cursor rests on it.

## Anchoring to a field box

By default the listbox is positioned against `[forSelectTrigger]`. When the trigger lives inside a decorated field box (padding, a prefix icon, a clear / chevron button), anchoring to the inner button makes the panel narrower than the visible field and offset from its edge. Wrap the field box in `[forSelectAnchor]` so floating-ui positions (and sizes, via `--for-floating-anchor-width`) the listbox against the box instead:

```html
<div forSelect #select="forSelect" [(value)]="value">
  <div forSelectAnchor class="field-box">
    <icon name="search" />
    <button forSelectTrigger>
      <span forSelectValue placeholder="Pick a fruit"></span>
    </button>
    <button class="clear" (click)="value.set([])">×</button>
  </div>
  @if (select.open()) {
  <div forSelectContent style="width: var(--for-floating-anchor-width)">
    <button forSelectOption value="apple">Apple</button>
    <button forSelectOption value="banana">Banana</button>
  </div>
  }
</div>
```

`[forSelectAnchor]` changes **only** positioning. The trigger keeps `aria-haspopup` / `aria-expanded` / `aria-controls`, the click toggle, focus return on close, and its exemption from outside-pointer dismissal. Without an anchor the listbox falls back to the trigger, so existing markup is unaffected. It wins over a surrounding field's [`[forFieldAnchor]`](../field/README.md#positioning-anchor). A `[forSelect]` accepts one `[forSelectAnchor]`, and a second one warns in dev mode.

## Triggers stamped from outside-declared templates

Angular resolves `ng-template` DI at the template's **declaration** site, not where it is stamped. A `[forSelectTrigger]` declared in a template outside the root throws the orphan error even when the template is rendered inside the root via `ngTemplateOutlet`. For that case the selector attribute accepts the root reference as a value, `routerLink`-style. Grab it with `#root="forSelect"` and pass it through the outlet context. The bare valueless attribute keeps resolving via DI.

```html
<div forSelect #root="forSelect" [(value)]="value">
  <ng-container *ngTemplateOutlet="trig; context: { root }" />
  @if (root.open()) {
  <div forSelectContent>…</div>
  }
</div>

<ng-template #trig let-root="root">
  <button [forSelectTrigger]="root">
    <span forSelectValue placeholder="Pick a fruit"></span>
  </button>
</ng-template>
```

## macOS-style alignment

`[forSelect]` defaults to `position="popper"`, the standard floating-ui anchored placement (`side` / `align` / `sideOffset` / `alignOffset` with `flip` + `shift` collision handling). Set `position="item-aligned"` to switch to the macOS-native algorithm: the listbox overlays the trigger so the **selected option's vertical center** lines up with the **trigger's vertical center**. The visual effect is that opening the menu doesn't shift the eye: the selected value stays in place, and the rest of the options expand around it. Better UX for short lists with a known selected value (country / language / role pickers).

When nothing is selected, the algorithm falls back to the first enabled option. Horizontally the listbox's inline-start edge lines up with the trigger's, which is its right edge under `dir="rtl"`. The listbox is clamped inside the viewport with `collisionPadding` on every edge; if the listbox is taller than the viewport the directive snaps it to the padding line and scrolls the selected option into view via `scrollIntoView({ block: 'nearest' })`.

```html
<div
  forSelect
  #select="forSelect"
  [(value)]="country"
  position="item-aligned"
  [collisionPadding]="10"
>
  <button forSelectTrigger class="select-trigger">
    <span forSelectValue placeholder="Country"></span>
  </button>
  @if (select.open()) {
  <div forSelectContent class="select-content">
    <button forSelectOption class="select-item" value="es">Spain</button>
    <button forSelectOption class="select-item" value="fr">France</button>
    <button forSelectOption class="select-item" value="de">Germany</button>
  </div>
  }
</div>
```

The directive sets the shared `--for-floating-available-height` on the content host so consumers can clamp the visible height in CSS (the same property and the same `max-height` recipe as `position="popper"`; in item-aligned mode the value is the viewport height minus `collisionPadding` on both edges rather than the anchor-relative space):

```css
.select-content {
  max-height: var(--for-floating-available-height);
  overflow-y: auto;
}
```

When `position="item-aligned"`, the following inputs are **no-ops**: `side`, `align`, `sideOffset`, `alignOffset`, `avoidCollisions`, `sticky`, `hideWhenDetached`, `clipUntilPositioned`. Only `collisionPadding` (default `8`) is honored. It drives both the viewport clamp and the available-height variable. The content gets `data-position="item-aligned"` so consumers can target it with CSS, and keeps it through the close so a leave animation scoped to it still matches; in popper mode the attribute is absent and the `data-side` / `data-align` / `data-placement` markers from `injectFloating` apply instead.

The default stays `popper` so existing consumers' visuals don't shift on upgrade. Opt in per primitive when the macOS feel is what you want.

## Modal touch presentation

`[forSelect]` defaults to a **non-modal anchored popover**. On small / touch screens the established pattern (native mobile pickers) is a centered modal surface that's easier to tap. Set `modal` to route `[forSelectContent]` through the modal shell `[forDialog]` uses (a **trapped / inert / scroll-locked** surface) instead of the anchored popover. The form-value wiring is unchanged: `[(value)]`, `name`, and the `selected()` accessor keep working exactly as in popover mode.

```html
<div
  forSelect
  [(value)]="value"
  [(open)]="open"
  name="country"
  [modal]="isCoarsePointer()"
  ariaLabel="Country"
>
  <button forSelectTrigger class="select-trigger">
    <span forSelectValue placeholder="Country"></span>
  </button>
  @if (open()) {
  <div forSelectContent>
    <button forSelectOption class="select-item" value="es">Spain</button>
    <button forSelectOption class="select-item" value="fr">France</button>
  </div>
  }
</div>
```

The consumer drives the mode. Bind `[modal]="isCoarsePointer()"` (e.g. from a `(pointer: coarse)` media query) to switch presentation by device. The library does **not** auto-switch on viewport or pointer.

What modal mode changes:

- **Focus** is trapped inside the surface (Tab / Shift+Tab cycle through the options; they no longer commit-and-advance the way the anchored listbox does). The rest of the page is `inert` while open, and body scroll is locked.
- **Initial focus** still lands on the selected option (then first / last enabled), via the shared focus algorithm.
- **`data-modal`** is reflected on the surface for styling. `aria-modal` is deliberately **not** emitted: the surface keeps `role="listbox"`, which does not support the property ([ARIA 1.2 §aria-modal](https://www.w3.org/TR/wai-aria-1.2/#aria-modal) gates it to `dialog` / `alertdialog`), so the attribute would announce nothing while tripping `aria-allowed-attr`. Modality comes from the `inert` background the shell applies.
- **Dismiss** (`dismissible`), **return-focus** (`returnFocus`), `ariaLabel`, and the `(autoFocusOnOpen)` / `(autoFocusOnClose)` veto hooks all behave the same as popover mode.

The mode is read **once** when `[forSelectContent]` mounts (the two shells are structurally different; switching at runtime would need a remount, and the surface mounts lazily via `@if (open())`, well after `modal` settles). Every **anchored-positioning input is a no-op** in modal mode: `position` (`popper` / `item-aligned`), `side`, `align`, `sideOffset`, `alignOffset`, `sticky`, `hideWhenDetached`, `avoidCollisions`, `collisionPadding`, `clipUntilPositioned`.

> **Not** a swipe / snap-point sheet. This is the batteries-included _modal_ presentation of a value field. The draggable bottom-sheet (snap points, swipe-to-dismiss) is a different use case. For that, compose a `ForListbox` inside a `ForDrawer` by hand. It loses the form-value wiring, which is why it isn't an internal mode here.

## Selection follows focus

Single-mode only. Set `selectionFollowsFocus` to also commit `[(value)]` as arrow navigation or a typeahead match moves focus, which is useful for "live preview" UX. Default off; APG calls it optional and recommends caution.

```html
<div forSelect selectionFollowsFocus [(value)]="theme">…</div>
```

## Dismiss events

Each dismiss reason emits a vetoable event from `[forSelect]`. Call `preventDefault()` on the event to keep the listbox open.

| Output                 | When                                                                         |
| ---------------------- | ---------------------------------------------------------------------------- |
| `(escapeKeyDown)`      | Escape pressed while listbox is open.                                        |
| `(pointerDownOutside)` | Pointer-down outside both trigger and content.                               |
| `(focusOutside)`       | Focus moves outside both trigger and content.                                |
| `(interactOutside)`    | Either of the two above (single output for consumers that don't care which). |

## Auto-focus events

`(autoFocusOnOpen)` / `(autoFocusOnClose)` fire just before the listbox sends focus to the selected option (open) or returns it to the trigger (close). Both deliver a `VetoableEvent`. Call `preventDefault()` on the veto to skip the imperative focus move. The listbox stays mounted; only the focus move is vetoed. These are output-shape because Select always routes close transitions through `[(open)]` (via the implicit `openChange` emitter). Dialog and Drawer take callback-shape inputs for the same pair instead: either can be closed by a direct `open.set(false)` that bypasses the `(dismiss)` output entirely, so their close hook has to be a stored function reference that still runs during teardown.

## Object values

Real apps usually have richer option models, such as `{ id, name, ... }`, where the comparison key differs from what you'd serialize for a form. `[forSelect]` is generic over `T` to support that without forcing the consumer to stringify and re-hydrate.

Three inputs configure the object behaviour. Defaults make string mode work unchanged:

| Input               | Default                                                            | Purpose                                                                                                                                                                                                                                 |
| ------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `[compareWith]`     | `(a, b) => a === b`                                                | How two items compare. Override for object values so selection locates by id (or any stable key).                                                                                                                                       |
| `[itemToFormValue]` | `(item) => typeof item === 'string' ? item : JSON.stringify(item)` | Serialize an item for the hidden input. Override to emit a per-item id (or any wire format your backend wants).                                                                                                                         |
| `[itemToLabel]`     | `undefined`                                                        | Resolve a selected item's display label without the listbox mounted. Supply it when a pre-set object value must render before the listbox is ever opened (see below). Typeahead matches it too, for every option without a `textValue`. |

`[itemToFormValue]` feeds the hidden inputs of a legacy `<form action="…">` flow: set `[name]`, and `[forSelect]` mirrors `[(value)]` into one `<input type="hidden">` per selected value (0 or 1 in single mode, one per value in multi mode). String values land verbatim, and object values default to `JSON.stringify` until `[itemToFormValue]` says otherwise. A native reset of the owning `<form>` returns `value` to what it held when the select first rendered, and the hidden inputs follow. A bound `[required]` blocks native submission while nothing is selected, as a native required control does: an unnamed, visually hidden `<input required>` fails constraint validation, `form:invalid` matches, and when the browser reports the form, focus moves to the trigger.

The visible option label normally comes from the rendered `textContent`, so there's no separate label function: `[forSelectValue]` renders the matching option's text.

### Pre-set object values and the `@if (open())` pattern

`[forSelectValue]` reads the selected option's label from the rendered option's `textContent`. With the recommended `@if (select.open())` markup the listbox stays unmounted until first opened, so an object value set **before** the user opens the listbox has no option to read from. In that case `[forSelectValue]` shows the serialized form value (`[itemToFormValue]`, e.g. an id) as a last-resort fallback until the listbox is opened once.

Supply `[itemToLabel]` to resolve the label directly from the value, independent of the mounted options. It then renders correctly on first paint and never flickers from the id to the real label:

```html
<div
  forSelect
  #select="forSelect"
  [(value)]="city"
  [compareWith]="byId"
  [itemToFormValue]="toId"
  [itemToLabel]="toName"
  placeholder="Pick a city"
>
  <button forSelectTrigger>
    <span forSelectValue></span>
  </button>
  @if (select.open()) {
  <div forSelectContent>
    @for (c of cities(); track c.id) {
    <button forSelectOption [value]="c">{{ c.name }}</button>
    }
  </div>
  }
</div>
```

<!-- snippet: fragment -->

```ts
readonly toName = (c: City) => c.name;
```

When `[itemToLabel]` is set it is authoritative for every selected value (single and multi mode), so the rendered label is identical whether or not the listbox has been opened. String-value selects render the value verbatim and never need it.

Keeping `[forSelectContent]` mounted (dropping the `@if`) also gets the option `textContent` for free, but it is not a supported shape and it warns in dev mode: mount **is** the open state for this surface, so a permanently mounted listbox never runs `animate.enter` / `animate.leave`, and its dismissible layer stays active while closed. That layer keeps claiming Escape and outside pointer-downs from whatever is actually open. Use `[itemToLabel]`.

```html
<div
  forSelect
  #select="forSelect"
  [(value)]="city"
  [compareWith]="byId"
  name="city"
  [itemToFormValue]="toId"
  placeholder="Pick a city"
>
  <button forSelectTrigger class="select-trigger">
    <span forSelectValue></span>
  </button>
  @if (select.open()) {
  <div forSelectContent>
    @for (c of cities; track c.id) {
    <button forSelectOption class="select-item" [value]="c">{{ c.name }}</button>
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

readonly city = signal<readonly City[]>([]);
readonly cities = signal<readonly City[]>([
  { id: 'paris', name: 'Paris' },
  { id: 'berlin', name: 'Berlin' },
]);

readonly byId = (a: City, b: City) => a.id === b.id;
readonly toId = (c: City) => c.id;
```

Multi mode uses the same two inputs, with `[(value)]` as a `readonly City[]` and option clicks toggling entries in/out by `compareWith`.

## Virtualization

For selects with thousands of options, add `[forSelectVirtualized]` to the `[forSelect]` element and bind its `[totalCount]` to enable the **virtualized activedescendant focus model** backed by `injectVirtualizer`. `ForSelectVirtualized` is exported from `forty-cdk/select`, so add it to your component's `imports` next to `ForSelect`. The non-virtualized path (no directive, or no `[totalCount]`) is byte-for-byte unchanged, and a select without the directive never bundles the virtualized navigation engine.

### Focus-model switch

| Mode                             | Tab stop / focus                                   | Active-option tracking                                  |
| -------------------------------- | -------------------------------------------------- | ------------------------------------------------------- |
| Non-virtualized (default)        | real DOM focus on each `[forSelectOption]`         | DOM `:focus` + `data-highlighted`                       |
| Virtualized (`[totalCount]` set) | DOM focus on `[forSelectContent]` (`tabindex="0"`) | `aria-activedescendant` on content + `data-highlighted` |

In both paths the pointer takes `data-highlighted` over too (see [Pointer highlight](#pointer-highlight)).

### `ForSelectVirtualized`

Placed on the same element as `[forSelect]` (`exportAs: 'forSelectVirtualized'`).

| Member                 | Type                        | Description                                                                                                                                                                                                                     |
| ---------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `[totalCount]`         | `number`                    | Full source length. Switches to the virtualized path and populates `aria-setsize` on every rendered option. Leave unset for the default DOM-focus path.                                                                         |
| `[visibleRange]`       | `readonly [number, number]` | Inclusive-exclusive rendered window provided by `injectVirtualizer`'s `.range()`.                                                                                                                                               |
| `[selectedIndex]`      | `number`                    | Absolute index of the committed option in the full source. Consulted on open to scroll an off-window, never-rendered selection into view. Bind from your value→index lookup. Reveal hint only: `[(value)]` stays authoritative. |
| `[dataVersion]`        | `unknown`                   | Bind any value that changes when the data is re-sorted or refreshed without its length changing, so navigation never lands on a stale off-window entry. Leave unset when the data only ever changes length.                     |
| `(scrollToIndex)`      | `number`                    | Emitted when navigation reaches an off-screen option. Pass to `injectVirtualizer`'s `scrollToIndex()`.                                                                                                                          |
| `invalidateSnapshot()` | method                      | The imperative twin of `[dataVersion]`: call it after a same-length refresh you cannot express through the input. No-op while `totalCount` is unset.                                                                            |

Each rendered `[forSelectOption]` also binds `[posInSet]` (`number`), its zero-based absolute index in the full source, which the virtualized path requires.

### Navigation flow

Arrow / Home / End keys are handled by `[forSelectContent]` (not the individual options) in the virtualized path. The content delegates to an internal navigator that walks `moveIndex` against the full `totalCount`, using the persisted position snapshot to handle disabled options outside the rendered window. When navigation lands outside the current window, `(scrollToIndex)` fires with the target index; once the option mounts the bridge effect resolves the pending activedescendant.

On open, `[forSelectContent]` seeds `aria-activedescendant` per the trigger's hint. `Home` / `End`, and `ArrowUp` with nothing selected, seed the first / last enabled option, emitting `(scrollToIndex)` when it lies outside the rendered window. Every other open seeds the committed option and scrolls it into view when its position is known: in the rendered window, previously rendered (in the snapshot), or supplied via `[selectedIndex]`. An off-window committed value that was never rendered and has no `[selectedIndex]` falls back to focusing the first enabled option; when nothing is selected it also focuses the first enabled option.

### Example with `injectVirtualizer`

```html
<div
  forSelect
  forSelectVirtualized
  #select="forSelect"
  [(value)]="value"
  [totalCount]="items.length"
  [visibleRange]="v.range()"
  [selectedIndex]="selectedIndex()"
  (scrollToIndex)="v.scrollToIndex($event, { align: 'auto' })"
>
  <button forSelectTrigger>
    <span forSelectValue placeholder="Pick an item"></span>
  </button>
  @if (select.open()) {
  <div forSelectContent #scroll style="overflow:auto; max-height:300px; position:relative">
    <div [style.height.px]="v.totalSize()" style="position:relative">
      @for (vi of v.virtualItems(); track vi.key) {
      <button
        forSelectOption
        [value]="items[vi.index]!.id"
        [posInSet]="vi.index"
        [style.transform]="'translateY(' + vi.start + 'px)'"
        style="position:absolute; left:0; right:0"
      >
        {{ items[vi.index]!.label }}
      </button>
      }
    </div>
  </div>
  }
</div>
```

<!-- snippet: fragment -->

```ts
readonly scrollRef = viewChild<ElementRef<HTMLElement>>('scroll');
readonly scrollElement = computed(() => this.scrollRef()?.nativeElement ?? null);
readonly v = injectVirtualizer({
  count: computed(() => this.items.length),
  estimateSize: () => 36,
  scrollElement: this.scrollElement,
});
```

### Intentional limitations

- **No multi-select range modifiers in the virtualized path.** Shift+Arrow, Shift+Space, Ctrl+A, and Ctrl+Shift+Home/End are not implemented, because range operations require knowledge of every intermediate position, which is unavailable in a windowed render. Pressing one of these combinations on a virtualized multi-select select (`[multiple]` + `[forSelectVirtualized]` with `[totalCount]`) throws in dev mode rather than silently doing nothing, so the unsupported path surfaces during development; production builds no-op. Per-option toggling via Enter, Space, or click works normally.
- **Typeahead reaches only positions the window has rendered at least once.** The search runs over the persisted position snapshot rather than the live options, so an option the virtualizer has since unmounted is still reachable. The match moves `aria-activedescendant` to it and emits `(scrollToIndex)` so your virtualizer brings it back. A position the window has **never** rendered carries no text the library can match: the keystroke is consumed, the buffer grows, and nothing moves. The shape that triggers it is a first open of a `[totalCount]="10000"` select where the user types before scrolling, and a `[dataVersion]` bump or `ForSelectVirtualized.invalidateSnapshot()` narrows the reachable set back to the current window. Arrow / `Home` / `End` / `PageUp` / `PageDown` navigation reaches every position regardless (it walks absolute indices, not text), so that is the workaround for a target the user cannot type their way to; rendering a larger window widens the reachable set.
- **Cold-open committed-index resolution.** On the very first open, if the committed value has never been rendered (the option has never scrolled into the window), the position snapshot is empty and `[forSelect]` falls back to focusing the first enabled option. This mirrors the `[forSelectValue]` / `[itemToLabel]` cold-cache limitation: supply `[itemToLabel]` to render the label and open the listbox once to prime the snapshot.

## Single mode (default)

Click an option to replace the selection and close. `[(value)]` keeps 0 or 1 element. Read the sole value through the read-only `selected: Signal<T | null>` accessor (the form contract keeps `value` as `readonly T[]`; `selected()` is `value()[0]` or `null`).

A single-select form field is modeled as the same `readonly T[]`, kept at length ≤ 1, and bound with `[formField]` directly, so single mode needs no adapter. A `FieldTree<T | null>` cannot bind here; map to that shape at the edge that needs it. See [the selection value-type contract](../../../docs/selection-value-type-contract.md).

`[(value)]` is the selection (form state) and is always the consumer's. Open state is separate: `[forSelect]` owns it as a `model<boolean>`, so the `@if` gating the content reads it straight off the directive instance. `[forSelect]` is `exportAs: 'forSelect'`. Expose it with a template reference variable (`#select="forSelect"`) and gate `[forSelectContent]` on `select.open()`. The trigger toggles it; Escape, Tab, and outside-pointer flip it back. You need neither a separate `open` signal nor `[(open)]`. Bind `[(open)]="mySignal"` only when the component class needs to read or drive open state itself (open it programmatically, persist it, or react to it elsewhere).

## Multi mode

Set `multiple` and bind `[(value)]` to a `string[]`. Click an option to toggle it in/out while the listbox stays open. Tab, Escape, or outside-pointer close it.

In the default (non-virtualized) path the full APG range keyboard works while the listbox is open, matching `ForListbox`: **Shift+Arrow** moves focus and toggles the destination option, **Shift+Space** selects the contiguous range from the anchor (the last clicked / activated option) to the focused option, **Ctrl/Cmd+A** selects all enabled options (deselecting them when all are already selected, while a selected disabled or unrendered option stays selected), and **Ctrl+Shift+Home / End** extends the selection to the first / last option. These range modifiers are not available in the [virtualized path](#virtualization).

```html
<div forSelect #select="forSelect" multiple [(value)]="tags">
  <button forSelectTrigger class="select-trigger">
    <span forSelectValue placeholder="Pick tags…"></span>
  </button>
  @if (select.open()) {
  <div forSelectContent>
    <button forSelectOption class="select-item" value="ng">Angular</button>
    <button forSelectOption class="select-item" value="ts">TypeScript</button>
    <button forSelectOption class="select-item" value="rx">RxJS</button>
  </div>
  }
</div>
```

## Keyboard

### Trigger (closed)

- **Click / Enter / Space**: open (focus selected, else first).
- **ArrowDown**: open (focus selected, else first).
- **ArrowUp**: open (focus selected, else last).
- **Home / End**: open (focus first / last enabled option).
- **Typeahead** _(single mode only)_: printable keys select the matching enabled option immediately without opening, mirroring native `<select>`, which skips disabled options too. Options match as they do on the open listbox (see below). The lookup goes through a cached snapshot of options (the live registry is empty while `[forSelectContent]` is unmounted); the cache is populated the first time the listbox opens, so closed-state typeahead is available after the user has interacted with the listbox at least once.

### Listbox (open)

- **ArrowDown / ArrowUp**: move focus to next / previous enabled option, wrapping by default.
- **Home / End**: jump to first / last enabled option.
- **PageUp / PageDown**: jump to first / last enabled option.
- **Enter / Space**: activate the focused option (native `<button>` semantics). Single mode selects and closes, while multi mode toggles and stays open.
- **Shift+ArrowDown / Shift+ArrowUp** _(multi mode, non-virtualized)_: move focus to the next / previous enabled option **and** toggle it. Non-wrapping. Does not move the range anchor.
- **Shift+Space** _(multi mode, non-virtualized)_: select the contiguous range from the anchor (last clicked / activated option) to the focused option, preserving selection outside the span. Falls back to selecting just the focused option when no anchor exists.
- **Ctrl/Cmd+A** _(multi mode, non-virtualized)_: select every enabled option, or deselect them when all enabled options are already selected (toggle). A selected disabled or unrendered option stays selected either way.
- **Ctrl+Shift+Home / Ctrl+Shift+End** _(multi mode, non-virtualized)_: extend the selection from the focused option to the first / last option and move focus to that edge.
- **Escape**: close without changing selection. Returns focus to the trigger.
- **Tab / Shift+Tab**: commit the focused option (single mode only; multi-mode keeps the existing selection) and let the browser advance focus to the next / previous focusable, mirroring native `<select>`. The directive does **not** `preventDefault`, so form workflows keep flowing through tab order. A Tab that leaves the listbox from anything that is not an option (your own control inside it, or the listbox itself when every option is disabled) closes it without committing and continues from the trigger: `Tab` moves on to the control after it, `Shift+Tab` lands on the trigger.
- **Typeahead**: single printable characters move focus to the first option whose text starts with the buffered string. Disabled options are skipped. An option's text is its `[forSelectOption][textValue]` when set, else `[itemToLabel]` of its value when the root has one, else its accessible text. Set `textValue` when the option renders a leading flag, icon or count (`textValue="France"` on `🇫🇷 France`); the label `[forSelectValue]` shows is unaffected.

## Accessibility

Implements the [WAI-ARIA select-only combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/).

- **Name the trigger.** `role="combobox"` takes its name from the author only, never from the value or placeholder it shows, and the root's `ariaLabel` names the `role="listbox"` popup rather than the trigger. Wrap the select in `[forField]` with a `[forLabel]`, which lands `aria-labelledby` on the trigger, or put an `aria-label` / `aria-labelledby` on `[forSelectTrigger]`. Without a root `ariaLabel` the listbox takes the same name as the trigger.
- Apply each option directive to a `<button>` so Space / Enter activation come from native button behavior. The listbox doesn't intercept them.
- Disabled options keep `tabindex="-1"` and `aria-disabled="true"` (per APG): still reachable by a screen reader, but click and keyboard activation are no-ops, and a mouse press on one leaves focus where it was, so arrow keys and typeahead carry on from the option that had it. An option disabled while it holds focus keeps the arrow keys, Home / End, PageUp / PageDown and typeahead, and `Tab` from it commits nothing.
- A mouse press on the listbox surface that lands on no focusable element (padding, a `[forSelectGroupLabel]`, a `[forSelectSeparator]`) is cancelled, so focus stays on the option that had it and the arrow keys keep working. A press on an option still focuses it in every browser. A press on your own `<button>` inside the surface is left to the browser, and macOS Safari and Firefox do not focus a `<button>` on a press.
- `[forSelectSeparator]` is skipped by navigation and typeahead. It is always presentational: `role="none"` and no `aria-orientation`, because a `role="listbox"` may only own `option` / `group` children (`aria-required-children`). `data-orientation` is always stamped for styling. When the split must be announced, wrap the options on each side in a `[forSelectGroup]` with a `[forSelectGroupLabel]`.
- `[forSelectGroup]` is purely advisory grouping: options inside still register flatly with the root, so navigation flows through groups without interruption.
- The trigger is exempt from the dismissible layer's outside-pointer checks, so a click on the trigger while the listbox is open routes through `(click)` (toggle) instead of double-firing as an outside dismissal.
- **`data-highlighted=""`** is reflected on the active `[forSelectOption]` (the hovered one, else the focused one) so consumers can paint a uniform focus ring shared with the listbox / menu / combobox primitives. It follows the pointer as well as the keyboard (see [Pointer highlight](#pointer-highlight)), so it is the one hook to style rather than pairing it with `:hover`.
- **Open highlights the selected option regardless of how the listbox was opened, which intentionally diverges from the menu family.** Initial focus on open lands on the currently-selected option (see [Initial focus on open](#initial-focus-on-open)), and `data-highlighted` follows that focus, so a mouse-opened Select renders the selected option highlighted. This is deliberate: the highlight **marks the current value**, it does not fake a "preselection" that isn't there. It contrasts with the `[forMenu*]` items, whose `data-highlighted` is intent-driven (a pointer open focuses the first item **without** highlighting it), because a menu has no "current value" to mark. `[forListbox]` shows neither effect: it's an embedded roving surface with no open-driven programmatic focus, so its highlight only ever derives from the roving active option.

## Styling

forty-cdk ships no styles: put your own class on each piece and key your CSS off the `data-*` attributes listed under [Data attributes](#data-attributes), not off the `for*` selectors ([Styling forty-cdk](../../../docs/styling.md) explains why).

### CSS custom properties

`[forSelectContent]` is portaled to `document.body` and exposes its resolved geometry as custom properties (set on the content host). Which ones are present depends on `position`:

| Custom property                           | Type / range        | `position` | Meaning                                                                                                                                                                                                                                                       |
| ----------------------------------------- | ------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--for-floating-anchor-width`             | px                  | both       | Trigger width. Size the content to match with `width: var(--for-floating-anchor-width)`.                                                                                                                                                                      |
| `--for-floating-anchor-height`            | px                  | both       | Trigger height.                                                                                                                                                                                                                                               |
| `--for-floating-available-width`          | px                  | `popper`   | Space available to the content along the inline axis (from floating-ui's `size` middleware).                                                                                                                                                                  |
| `--for-floating-available-height`         | px                  | both       | Maximum block-size before collision. Clamp with `max-height: var(--for-floating-available-height)`. In `popper` the anchor-relative space from floating-ui's `size` middleware; in `item-aligned` the viewport height minus `collisionPadding` on both edges. |
| `--for-floating-content-transform-origin` | `<origin>` keywords | `popper`   | `transform-origin` matching the resolved side / align, so a `scale` enter animation pivots from the trigger.                                                                                                                                                  |

> `[forSelectContent]` is portaled to `document.body`, so a scoped component style sheet will not reach it. Style it with **global CSS** or pass a class the consumer keeps global. The anchored-positioning markers and shared positioner variables (`--for-floating-anchor-width` / `-height`, `--for-floating-available-width` / `-height`, `--for-floating-content-transform-origin`) live on the portaled host too, and `--for-floating-available-height` is published in both modes. See [Styling floating content](../../../docs/styling-floating-content.md) for the full list.

```css
.select-trigger svg {
  transition: transform 150ms ease;
}
.select-trigger[data-state='open'] svg {
  transform: rotate(180deg);
}

.select-item[data-highlighted] {
  background: var(--accent);
}
.select-item:not([data-disabled]):hover {
  cursor: pointer;
}
```

## Wrapping in a design system

[Wrapping form primitives](../../../docs/wrapping-form-primitives.md) documents both supported wrapper patterns: `hostDirectives` with the exported `FOR_SELECT_HOST_DIRECTIVE_INPUTS` / `FOR_SELECT_HOST_DIRECTIVE_OUTPUTS` name tuples, and subclassing. A virtualized wrapper adds `ForSelectVirtualized` as a second `hostDirectives` entry and re-exposes its surface with `FOR_SELECT_VIRTUALIZED_HOST_DIRECTIVE_INPUTS` / `FOR_SELECT_VIRTUALIZED_HOST_DIRECTIVE_OUTPUTS`.
