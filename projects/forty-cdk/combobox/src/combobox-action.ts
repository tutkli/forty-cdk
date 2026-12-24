import {
  afterNextRender,
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import {
  cancelDefault,
  claimKey,
  focusAfterPress,
  fortyError,
  hostButtonType,
  hostId,
  isImeComposing,
  registerHandle,
} from 'forty-cdk/core';
import { injectComboboxContext } from './combobox-context';

/**
 * A non-selecting **action** affordance pinned inside a `[forComboboxContent]`
 * (or beside `[forComboboxList]` in the picker anatomy) — "Create new…",
 * "Manage tags…", "Clear all", etc. Apply on a `<button>` (or any element);
 * the directive carries `role="button"` so it reads and behaves as an action,
 * never as one of the listbox's options. On a native `<button>` host it also
 * forces `type="button"` — through a host binding, so a consumer `type="submit"`
 * is overridden and activating the action never submits a surrounding `<form>`;
 * any other host element gets no `type` attribute, which is not valid there.
 *
 * Unlike `[forComboboxOption]`, an action:
 *
 * - does **not** register with the option / value collection, so it never
 *   appears in `value()`, `aria-setsize`, or `aria-posinset`;
 * - emits an `(activate)` output on activation (click / Enter / Space) and
 *   **never** mutates `[(value)]`;
 * - is reached by keyboard through Tab, not the option arrow navigation — see
 *   the focus model below.
 *
 * **Focus & keyboard (model A).** While the popup is open, Tab / Shift+Tab
 * cycle DOM focus around the ring `[input, ...enabled actions]` (in DOM order,
 * wrapping both ways) **without dismissing** the popup, so a pinned action is
 * reachable in a bounded number of keypresses regardless of how long the option
 * list is (or whether it is virtualized). Escape and outside-pointer still
 * dismiss; on Escape from an action, focus returns to the input (editable
 * anatomy) or the `[forComboboxTrigger]` (picker anatomy). Options stay
 * arrow-navigated via `aria-activedescendant` — the two models never mix.
 *
 * Because the action lives inside the portaled `[forComboboxContent]`, it is
 * naturally "inside" the outside-pointer / outside-focus dismissal checks, just
 * like the input.
 *
 * The action must be a sibling of the listbox, never a child of it: in the
 * editable anatomy `[forComboboxContent]` carries `role="listbox"`, which may
 * only own `option` / `group` children, so the options are wrapped in a
 * `[forComboboxList]` and the action sits beside it under the (now role-less)
 * content.
 *
 * ```html
 * <div forComboboxContent>
 *   <button forComboboxAction (activate)="createNew(query())">
 *     Create "{{ query() }}"
 *   </button>
 *   <div forComboboxList>
 *     @for (item of filtered(); track item.id) {
 *       <div forComboboxOption [value]="item">{{ item.name }}</div>
 *     }
 *   </div>
 * </div>
 * ```
 */
@Directive({
  selector: '[forComboboxAction]',
  exportAs: 'forComboboxAction',
  host: {
    role: 'button',
    '[attr.type]': 'buttonType()',
    '[id]': 'id()',
    tabindex: '-1',
    '[attr.aria-disabled]': 'disabled() ? "true" : null',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.data-highlighted]': 'focused() ? "" : null',
    '(click)': 'onClick()',
    '(keydown)': 'onKeyDown($event)',
    '(focus)': 'focused.set(true)',
    '(blur)': 'focused.set(false)',
  },
})
export class ForComboboxAction {
  private readonly buttonType = hostButtonType();

  readonly #ctx = injectComboboxContext('ForComboboxAction');
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  /**
   * Disable the action. A disabled action drops out of the focus ring (Tab and
   * Shift+Tab skip it, and it keeps `tabindex="-1"` so the native Tab order
   * never reaches it either), reflects `aria-disabled="true"` +
   * `data-disabled=""`, and ignores activation.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Fired on click / Enter / Space. Purely a side-effect hook — it **never**
   * mutates `[(value)]`, so the form model and `options()` are untouched. The
   * consumer decides what happens (create an item, open a dialog, …) and whether
   * to close the popup afterwards. In the editable anatomy, closing it from here
   * returns focus to the input unless the handler already moved focus out of
   * the popup; the picker anatomy returns it to the `[forComboboxTrigger]` as on
   * any close.
   */
  readonly activate = output<void>();

  /** Stable id for the host, used as the ring key. Adopts a consumer-set static `id`. */
  readonly id = hostId('for-combobox-action');

  /** True while the action holds DOM focus — reflected as `data-highlighted`. */
  private readonly focused = signal(false);

  readonly #handle = {
    host: this.#host.nativeElement,
    id: this.id,
    disabled: this.disabled,
  };

  constructor() {
    registerHandle(
      this.#handle,
      (h) => this.#ctx.registerAction(h),
      (h) => this.#ctx.unregisterAction(h),
    );

    afterNextRender(() => {
      if (!this.#ctx.hasList()) {
        throw fortyError({
          code: 'FORCDK-COMBOBOX-001',
          message:
            '[forComboboxAction] must sit inside a [forComboboxContent] that also contains a ' +
            '[forComboboxList].',
          cause:
            'In the editable anatomy [forComboboxContent] carries role="listbox", so a ' +
            'role="button" action placed directly inside it is an invalid listbox child ' +
            '(aria-required-owned).',
          fix: 'Wrap the options in a <div forComboboxList> so the action becomes a sibling of the listbox.',
        });
      }
    });
  }

  private onClick(): void {
    if (this.#isInert()) {
      return;
    }
    focusAfterPress(this.#host.nativeElement);
    this.activate.emit();
  }

  private onKeyDown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'Enter':
      case ' ':
        if (this.disabled()) {
          return;
        }
        if (claimKey(event) && !this.#isInert()) {
          this.activate.emit();
        }
        break;

      case 'Tab':
        if (!this.#ctx.open()) {
          return;
        }
        if (claimKey(event)) {
          this.#ctx.moveActionFocus(this.id(), event.shiftKey ? 'prev' : 'next');
        }
        break;

      case 'Escape':
        if (this.disabled() || isImeComposing(event)) {
          return;
        }
        cancelDefault(event);
        event.stopPropagation();
        this.#ctx.emitEscapeKeyDown(event);
        if (!this.#ctx.open() && this.#ctx.trigger() === null) {
          this.#ctx.input()?.focus();
        }
        break;
    }
  }

  #isInert(): boolean {
    return this.disabled() || this.#ctx.effectiveDisabled();
  }
}
