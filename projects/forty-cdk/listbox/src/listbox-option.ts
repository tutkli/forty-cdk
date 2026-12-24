import {
  booleanAttribute,
  computed,
  Directive,
  ElementRef,
  inject,
  InjectionToken,
  input,
  type InputSignal,
} from '@angular/core';

import {
  accessibleTextContent,
  assertInputBound,
  cancelDefault,
  claimKey,
  focusAfterPress,
  hostButtonType,
  isUnset,
  type DisabledRovingItemKeyOptions,
  handleDisabledRovingItemKey,
  navigateFromRovingItem,
  registerHandle,
  hostId,
  injectPointerMove,
  preventPointerFocus,
  resolveListNavigation,
  unsetInput,
  type Unset,
} from 'forty-cdk/core';
import { injectListboxContext } from './listbox-context';

/**
 * Injection key `[forListboxOptionIndicator]` and `[forListboxOptionCheckbox]` use to resolve their parent
 * option, decoupled from the concrete `ForListboxOption` class.
 * `ForListboxOption` provides itself under this token, so a design system
 * wrapping the option by subclassing re-points it at the subclass with a
 * single provider (`{ provide: FOR_LISTBOX_OPTION, useExisting: MyListboxOption }`)
 * and the indicator keeps resolving — see `docs/wrapping-form-primitives.md`.
 */
export const FOR_LISTBOX_OPTION = new InjectionToken<ForListboxOption>('FOR_LISTBOX_OPTION');

/**
 * One option inside a `ForListbox`. Apply on a `<button type="button">` so
 * Space / Enter activation come from native button behavior — printable keys
 * fall through to the parent listbox for typeahead matching.
 *
 * Generic over the option value type `T` (default `string`). Inferred from
 * the `[value]` binding so consumers can pass either primitive ids or full
 * objects (`[value]="lang"` infers `T = Language`); the parent `[forListbox]`
 * must be parameterized over the same `T`. The parent's
 * `[compareWith]` decides how options are matched against the
 * committed selection.
 *
 * Hovering an enabled option hands it `data-highlighted`, so pointer and
 * keyboard feed one highlight and exactly one option is ever decorated. Hover
 * never moves DOM focus and never selects — the pointer's own click activates —
 * and moving the pointer off the listbox hands the highlight back to the
 * keyboard's option.
 */
@Directive({
  selector: '[forListboxOption]',
  exportAs: 'forListboxOption',
  providers: [{ provide: FOR_LISTBOX_OPTION, useExisting: ForListboxOption }],
  host: {
    role: 'option',
    '[attr.type]': 'buttonType()',
    '[id]': 'id()',
    '[attr.aria-selected]': 'selected() ? "true" : "false"',
    '[attr.aria-disabled]': 'effectiveDisabled() ? "true" : null',
    '[attr.aria-setsize]': 'ariaSetSize()',
    '[attr.aria-posinset]': 'ariaPosInSet()',
    '[attr.tabindex]': 'tabindex()',
    '[attr.data-state]': 'selected() ? "checked" : "unchecked"',
    '[attr.data-highlighted]': 'highlighted() ? "" : null',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '(click)': 'onClick()',
    '(focus)': 'onFocus()',
    '(keydown)': 'onKeyDown($event)',
    '(pointerdown)': 'onPointerDown($event)',
  },
})
export class ForListboxOption<T = string> {
  private readonly buttonType = hostButtonType();

  readonly #group = injectListboxContext<T>('ForListboxOption');
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  /**
   * Stable identifier serialized into `[(value)]` and the hidden input.
   * Defaults to `string` for back-compat; bind an object to specialize the
   * parent `[forListbox]` over a richer `T`. The parent's
   * `[compareWith]` decides how options are matched against the
   * committed selection.
   *
   * Mandatory — an unbound option throws in dev mode.
   */
  readonly value: InputSignal<T | Unset> = input(unsetInput<T>());
  /**
   * Whether the option can be activated. A disabled option stays rendered and announced, is
   * skipped by arrow navigation and typeahead, and a mouse press on it leaves focus where it was.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Zero-based absolute position of this option in the full source data.
   * Required in the virtualized path — the listbox uses it to build the
   * position snapshot and to emit `aria-posinset` (which is `posInSet + 1`).
   * Leave unset (default `null`) outside the virtualized path.
   */
  readonly posInSet = input<number | null>(null);

  /**
   * Override the string typeahead matches this option against. Defaults to `''`, which falls back
   * to the option's accessible text — an `aria-hidden` subtree is already excluded. Set this when
   * announced text still shouldn't bleed into the match — e.g. `textValue="France"` for an option
   * rendered as `🇫🇷 France`.
   */
  readonly textValue = input<string>('');

  readonly id = hostId('for-listbox-option');

  readonly selected = computed(() => {
    const value = this.value();
    return isUnset(value) ? false : this.#group.isSelected(value);
  });

  /**
   * True when this option is the active candidate — the one the pointer is over,
   * else the keyboard's. In the roving-tabindex path the keyboard channel is the
   * DOM-focused option; in the activedescendant paths (virtualized, or driven by
   * a `[forListboxController]`) it is `aria-activedescendant`, which hover moves
   * too, so the highlight and the
   * option `Enter` activates never disagree there. Reflected as
   * `data-highlighted` so consumers can style it uniformly with the other
   * primitives.
   */
  readonly highlighted = computed(() => {
    const activeId = this.#group.activeDescendantId();
    if (activeId !== null) {
      return activeId === this.id();
    }
    return this.#group.isOptionHighlighted(this.#host.nativeElement);
  });

  private readonly ariaSetSize = computed<string | null>(() => {
    const total = this.#group.totalCount();
    return total === undefined ? null : String(total);
  });

  private readonly ariaPosInSet = computed<string | null>(() => {
    if (this.#group.totalCount() === undefined) {
      return null;
    }
    const pos = this.posInSet();
    return pos === null ? null : String(pos + 1);
  });

  readonly effectiveDisabled = computed(() => this.disabled() || this.#group.effectiveDisabled());

  private readonly tabindex = computed<-1 | 0>(() => {
    if (this.effectiveDisabled()) {
      return -1;
    }
    const rovingTabindex = this.#group.optionTabindex(this.#host.nativeElement);
    if (rovingTabindex !== null) {
      return rovingTabindex;
    }
    return this.#group.isFirstFocusableOption(this.#host.nativeElement) ? 0 : -1;
  });

  /**
   * Reactive typeahead text exposed on the handle — {@link textValue} when set, else the trimmed
   * `textContent` of the host, minus any `aria-hidden` indicator glyph. The root folds it into its
   * virtualized position snapshot instead of reading `textContent` from inside a `computed` of its
   * own. `textContent` is not a signal, so a text-only change with no value change does not
   * refresh the snapshot entry.
   */
  readonly #effectiveLabel = computed(
    () => this.textValue() || accessibleTextContent(this.#host.nativeElement).trim(),
  );

  constructor() {
    assertInputBound(this.value, 'listbox', '[forListboxOption]', 'value');
    const handle = {
      host: this.#host.nativeElement,
      value: this.value,
      label: this.#effectiveLabel,
      textValue: this.textValue,
      disabled: this.effectiveDisabled,
      id: this.id,
      posInSet: this.posInSet,
    };
    registerHandle(
      handle,
      (h) => this.#group.registerOption(h),
      (h) => this.#group.unregisterOption(h),
    );
    preventPointerFocus(() => this.effectiveDisabled() || this.#group.pressKeepsFocus());
    injectPointerMove(() => this.onPointerMove());
  }

  private onClick(): void {
    if (this.effectiveDisabled()) {
      return;
    }
    if (!this.#group.pressKeepsFocus()) {
      focusAfterPress(this.#host.nativeElement);
    }
    if (this.#group.readonly()) {
      this.#group.notifyOptionClick(this.id());
      return;
    }
    this.#group.activate(this.value());
    this.#group.notifyOptionClick(this.id());
  }

  private onPointerDown(event: PointerEvent): void {
    if (!this.#group.pressKeepsFocus()) {
      return;
    }
    event.preventDefault();
  }

  private onFocus(): void {
    if (this.effectiveDisabled()) {
      return;
    }
    this.#group.setActiveOption(this.#host.nativeElement);
  }

  private onPointerMove(): void {
    if (this.effectiveDisabled()) {
      return;
    }
    this.#group.highlightFromPointer(this.#host.nativeElement, this.id());
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (this.effectiveDisabled()) {
      handleDisabledRovingItemKey(event, this.#keyOptions());
      return;
    }

    // APG-recommended multi-select range modifiers. Single-mode falls through
    // to plain navigation so Shift+Arrow / Ctrl+A behave like their unmodified
    // counterparts (or no-op).
    if (this.#group.multiple()) {
      // Ctrl/Cmd+A — select all enabled (toggle if all already selected).
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey) {
        if (event.key === 'a' || event.key === 'A') {
          cancelDefault(event);
          this.#group.selectAll();
          return;
        }
      }

      // Ctrl+Shift+Home / Ctrl+Shift+End — extend selection to first/last.
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey) {
        if (event.key === 'Home') {
          cancelDefault(event);
          this.#group.selectFromCurrentToEdge(this.#host.nativeElement, 'first');
          return;
        }
        if (event.key === 'End') {
          cancelDefault(event);
          this.#group.selectFromCurrentToEdge(this.#host.nativeElement, 'last');
          return;
        }
      }

      // Shift+Space — contiguous range from anchor to current.
      if (event.shiftKey && event.key === ' ') {
        if (claimKey(event)) {
          this.#group.selectRangeToFocused(this.#host.nativeElement);
        }
        return;
      }

      // Shift+Arrow — move focus AND toggle the destination option.
      if (event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const action = resolveListNavigation(event, {
          orientation: this.#group.orientation(),
          dir: this.#group.dir(),
        });
        if (action === 'next' || action === 'prev') {
          cancelDefault(event);
          this.#group.extendByArrow(this.#host.nativeElement, action);
          return;
        }
      }
    }

    if (navigateFromRovingItem(event, this.#keyOptions())) {
      return;
    }
    this.#group.handleTypeahead(event);
  }

  #keyOptions(): DisabledRovingItemKeyOptions {
    return {
      groupDisabled: this.#group.effectiveDisabled(),
      orientation: this.#group.orientation(),
      dir: this.#group.dir(),
      pageKeys: true,
      navigate: (action) => this.#group.navigate(this.#host.nativeElement, action),
      typeahead: (e) => this.#group.handleTypeahead(e),
    };
  }
}
