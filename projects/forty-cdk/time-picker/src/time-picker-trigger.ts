import { computed, Directive, ElementRef, inject, input } from '@angular/core';

import {
  cancelDefault,
  hostButtonType,
  reflectDisabled,
  registerHandle,
  hostId,
  leavesControl,
} from 'forty-cdk/core';
import {
  type ForTimePickerContext,
  injectTimePickerTriggerContext,
  TIME_PICKER_TRIGGERS,
} from './time-picker-context';

/**
 * Combobox button that opens the time picker listbox. Apply on a `<button>` so
 * Space / Enter dispatch native click events that toggle via `(click)`.
 *
 * Wires APG select-only combobox attributes: `role="combobox"`,
 * `aria-haspopup="listbox"`, `aria-expanded`, and `aria-controls` pointing to
 * the listbox. The button is exempt from the listbox's dismissible layer so
 * clicks on it toggle without dismissal racing.
 *
 * Disabling: the native `disabled` attribute is the single reflection channel
 * — no `aria-disabled` is emitted, because on a real single-purpose `<button>`
 * trigger the native attribute already conveys the state to assistive
 * technology, and it is what suppresses activation here. The
 * `role="combobox"` override does not change that: the HTML `disabled`
 * attribute maps to the unavailable state regardless of the ARIA role. It is
 * reflected non-destructively — the directive only removes the attribute when
 * it set it itself — and `data-disabled=""` stays as the styling hook. The
 * remaining form-control state (`aria-readonly` / `aria-required` /
 * `aria-invalid` / `aria-busy`) is unaffected, and the read-only state carries
 * its own `data-readonly=""` styling hook — `readonly` is not a valid attribute
 * of `<button>`, so a `data-*` channel is the only one available there.
 *
 * With the root's `anatomy="field"` the projected `[forTimeField]` is the
 * control and carries the value, the label and the validity, so the trigger is
 * a plain button that opens the listbox: no `role="combobox"` and none of the
 * form-control `aria-*` state, while `aria-haspopup="listbox"`,
 * `aria-expanded` and `aria-controls` stay. Give it an accessible name of its
 * own (`aria-label="Choose a time"`).
 *
 * Keyboard:
 * - **Click / Enter / Space** — toggle (open focuses the selected slot, or first).
 * - **ArrowDown** — open + focus selected slot (or first).
 * - **ArrowUp** — open + focus selected slot (or last when none selected).
 * - **Home** — open + focus the first enabled slot.
 * - **End** — open + focus the last enabled slot.
 * - **Typeahead** — printable keys commit the next enabled slot whose text starts with the typed
 *   prefix without opening the listbox, mirroring `[forSelectTrigger]`. Ignored while disabled or
 *   read-only.
 */
@Directive({
  selector: '[forTimePickerTrigger]',
  exportAs: 'forTimePickerTrigger',
  host: {
    '[attr.type]': 'buttonType()',
    '[attr.role]': 'fieldAnatomy() ? null : "combobox"',
    '[id]': 'id()',
    '[attr.aria-haspopup]': '"listbox"',
    '[attr.aria-expanded]': 'ctx().open() ? "true" : "false"',
    '[attr.aria-controls]': 'ctx().open() ? ctx().overlay.contentId() : null',
    '[attr.aria-readonly]': '!fieldAnatomy() && ctx().effectiveReadonly() ? "true" : null',
    '[attr.aria-required]': '!fieldAnatomy() && ctx().required() ? "true" : null',
    '[attr.aria-invalid]': '!fieldAnatomy() && ctx().invalid() ? "true" : null',
    '[attr.aria-busy]': '!fieldAnatomy() && ctx().pending() ? "true" : null',
    '[attr.data-state]': 'ctx().open() ? "open" : "closed"',
    '[attr.data-disabled]': 'ctx().effectiveDisabled() ? "" : null',
    '[attr.data-readonly]': 'ctx().effectiveReadonly() ? "" : null',
    '(click)': 'onClick()',
    '(keydown)': 'onKeyDown($event)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class ForTimePickerTrigger<D = unknown> {
  private readonly buttonType = hostButtonType();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  /**
   * Optional explicit reference to the `[forTimePicker]` root, named after the
   * selector `routerLink`-style. The bare valueless attribute keeps resolving
   * the enclosing root via DI; pass the root explicitly
   * (`[forTimePickerTrigger]="root"`, with `#root="forTimePicker"`) when the
   * trigger is declared in an `ng-template` stamped inside the root.
   */
  readonly forTimePickerTrigger = input<ForTimePickerContext<D> | ''>('');

  readonly #resolved = injectTimePickerTriggerContext<D>(this.forTimePickerTrigger);
  private readonly ctx = this.#resolved.ctx;

  private readonly id = hostId('for-time-picker-trigger');

  private readonly fieldAnatomy = computed(() => this.ctx().anatomy?.() === 'field');

  constructor() {
    const triggers = inject(TIME_PICKER_TRIGGERS);
    registerHandle(
      { host: this.#host.nativeElement, id: this.id, root: this.#resolved.root },
      (handle) => triggers.add(handle),
      (handle) => triggers.remove(handle),
    );
    reflectDisabled(computed(() => this.ctx().effectiveDisabled()));
  }

  private onClick(): void {
    this.#activate();
    this.ctx().overlay.toggle('selected');
  }

  /** Make this trigger the one the listbox anchors to, is labelled by and returns focus to. */
  #activate(): void {
    if (!this.ctx().effectiveDisabled()) {
      this.ctx().overlay.activateTrigger(this.#host.nativeElement);
    }
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (this.ctx().effectiveDisabled()) {
      return;
    }
    if (event.key === 'ArrowDown') {
      cancelDefault(event);
      this.#activate();
      this.ctx().overlay.openOverlay('selected');
      return;
    }
    if (event.key === 'ArrowUp') {
      cancelDefault(event);
      this.#activate();
      this.ctx().overlay.openOverlay(this.ctx().value() !== null ? 'selected' : 'last');
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      cancelDefault(event);
      this.#activate();
      this.ctx().overlay.openOverlay(event.key === 'Home' ? 'first' : 'last');
      return;
    }
    this.ctx().handleClosedTypeahead(event);
  }

  private onFocusOut(event: FocusEvent): void {
    if (leavesControl(event, [this.#host.nativeElement, ...this.ctx().touchBoundaries()])) {
      this.ctx().markTouched();
    }
  }
}
