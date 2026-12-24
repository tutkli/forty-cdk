import {
  computed,
  Directive,
  ElementRef,
  inject,
  input,
  numberAttribute,
  type InputSignalWithTransform,
} from '@angular/core';

import {
  assertInputBound,
  cancelDefault,
  hostAriaLabel,
  isUnset,
  registerHandle,
  unsetInput,
  type Unset,
  isHistoryChord,
} from 'forty-cdk/core';
import {
  injectSliderContext,
  sliderTouchAction,
  type ForSliderThumbBounds,
  type SliderArrowKey,
} from './slider-context';

/**
 * One slider thumb. Apply on any focusable element (commonly `<span>` /
 * `<div>` with the directive's auto-injected `tabindex`). The directive
 * sets `role="slider"`, the live `aria-value*` attributes, and keyboard
 * handling. Pointer drag is coordinated by the parent `[forSlider]`, whose
 * root-hosted pointer session drags this thumb when the press lands on it.
 *
 * `[index]` is the 0-based position in the parent slider's `value()` array
 * — pass the loop index when rendering N thumbs:
 *
 * ```html
 * @for (v of value(); let i = $index; track i) {
 *   <span forSliderThumb [index]="i" [ariaLabel]="i === 0 ? 'Min' : 'Max'"></span>
 * }
 * ```
 *
 * Custom property exposed:
 * - `--for-slider-thumb-position` — fraction `[0, 1]` already accounting
 *   for `inverted`. Use it via e.g.
 *   `inset-inline-start: calc(var(--for-slider-thumb-position) * 100%)`.
 */
@Directive({
  selector: '[forSliderThumb]',
  exportAs: 'forSliderThumb',
  host: {
    role: 'slider',
    '[attr.tabindex]': 'tabindex()',
    '[attr.aria-valuemin]': 'ariaValueMin()',
    '[attr.aria-valuemax]': 'ariaValueMax()',
    '[attr.aria-valuenow]': 'ariaValueNow()',
    '[attr.aria-valuetext]': 'ariaValueText()',
    '[attr.aria-orientation]': 'ctx.orientation()',
    '[attr.aria-label]': 'resolvedAriaLabel()',
    '[attr.aria-disabled]': 'ctx.effectiveDisabled() ? "true" : null',
    '[attr.aria-readonly]': 'ctx.readonly() ? "true" : null',
    '[attr.aria-invalid]': 'ctx.invalid() ? "true" : null',
    '[attr.data-orientation]': 'ctx.orientation()',
    '[attr.data-disabled]': 'ctx.effectiveDisabled() ? "" : null',
    '[attr.data-readonly]': 'ctx.readonly() ? "" : null',
    '[attr.data-index]': 'index()',
    '[style.--for-slider-thumb-position]': 'fraction()',
    '[style.touch-action]': 'touchAction()',
    '(keydown)': 'onKeyDown($event)',
    '(keyup)': 'onKeyUp($event)',
  },
})
export class ForSliderThumb {
  private readonly ctx = injectSliderContext('ForSliderThumb');
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  /**
   * Position in the parent slider's `value()` array (0-based). Mandatory — a thumb with no binding
   * throws in dev mode.
   */
  readonly index: InputSignalWithTransform<number | Unset, unknown> = input(unsetInput<number>(), {
    transform: numberAttribute,
  });

  /**
   * Optional accessible name for this thumb (e.g. "Minimum price",
   * "Maximum price"), emitted as `aria-label`. Defaults to `null`, so no
   * attribute is emitted when unset. A consumer-set **static** `aria-label`
   * on the host wins over this input. When the name already exists as a
   * visible element in the DOM, write a native `aria-labelledby` on the host
   * instead — the directive never touches that attribute.
   */
  readonly ariaLabel = input<string | null>(null);

  private readonly resolvedAriaLabel = hostAriaLabel(() => this.ariaLabel() || null);

  /**
   * Optional human-readable value override (e.g. "$1,200" instead of "1200").
   * Mirrored as `aria-valuetext` only when non-empty; when omitted, no
   * `aria-valuetext` is emitted so assistive tech reads `aria-valuenow`.
   */
  readonly valueText = input<string>('');

  private readonly tabindex = computed(() => (this.ctx.effectiveDisabled() ? -1 : 0));

  private readonly touchAction = sliderTouchAction(this.ctx);

  private readonly currentValue = computed(() => {
    const i = this.index();
    const values = this.ctx.value();
    if (isUnset(i) || i < 0 || i >= values.length) {
      return this.ctx.minValue();
    }
    return values[i]!;
  });

  private readonly fraction = computed(() => {
    const i = this.index();
    const fr = this.ctx.fractions();
    if (isUnset(i) || i < 0 || i >= fr.length) {
      return 0;
    }
    return fr[i]!;
  });

  private readonly ariaValueNow = computed(() => this.currentValue());

  private readonly ariaValueText = computed(() => this.valueText() || null);

  readonly #bounds = computed<ForSliderThumbBounds>(() => {
    const i = this.index();
    const bounds = isUnset(i) ? undefined : this.ctx.thumbBounds()[i];
    return bounds ?? { min: this.ctx.minValue(), max: this.ctx.maxValue() };
  });

  private readonly ariaValueMin = computed(() => this.#bounds().min);

  private readonly ariaValueMax = computed(() => this.#bounds().max);

  constructor() {
    assertInputBound(this.index, 'slider', '[forSliderThumb]', 'index');
    const handle = {
      host: this.#host.nativeElement,
      index: this.index,
    };
    registerHandle(
      handle,
      (h) => this.ctx.registerThumb(h),
      (h) => this.ctx.unregisterThumb(h),
    );
  }

  private onKeyDown(event: KeyboardEvent): void {
    const index = this.index();
    if (
      this.ctx.effectiveDisabled() ||
      this.ctx.readonly() ||
      isUnset(index) ||
      isHistoryChord(event)
    ) {
      return;
    }
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowDown':
      case 'ArrowLeft':
      case 'ArrowRight':
        cancelDefault(event);
        this.ctx.bumpAt(index, event.key as SliderArrowKey, false);
        return;
      case 'PageUp':
        cancelDefault(event);
        this.ctx.bumpAt(index, 'PageUp', true);
        return;
      case 'PageDown':
        cancelDefault(event);
        this.ctx.bumpAt(index, 'PageDown', true);
        return;
      case 'Home':
        cancelDefault(event);
        this.ctx.setExtreme(index, 'min');
        return;
      case 'End':
        cancelDefault(event);
        this.ctx.setExtreme(index, 'max');
        return;
      default:
        return;
    }
  }

  private onKeyUp(event: KeyboardEvent): void {
    const index = this.index();
    if (isUnset(index)) {
      return;
    }
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowDown':
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'PageUp':
      case 'PageDown':
      case 'Home':
      case 'End':
        this.ctx.commitInteraction(index);
        return;
      default:
        return;
    }
  }
}
