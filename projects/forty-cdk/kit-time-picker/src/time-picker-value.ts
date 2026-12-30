import { computed, Directive, input } from '@angular/core';

import { injectTimePicker } from './time-picker-context';

/**
 * Renders the currently selected time slot's label — or the configured
 * placeholder when nothing is selected — into its host element via
 * `textContent`. Apply on a `<span>` (or any inline element) inside
 * `[forTimePickerTrigger]`:
 *
 * ```html
 * <button forTimePickerTrigger>
 *   <span forTimePickerValue placeholder="Select a time…"></span>
 * </button>
 * ```
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTimePickerValue]',
  exportAs: 'forTimePickerValue',
  host: {
    '[textContent]': 'displayText()',
    '[attr.data-placeholder]': 'isPlaceholder() ? "" : null',
  },
})
export class ForTimePickerValue {
  readonly #picker = injectTimePicker('ForTimePickerValue');

  /** Text shown when nothing is selected. Falls back to `[forTimePicker][placeholder]`. */
  readonly placeholder = input<string>('');

  private readonly isPlaceholder = computed(() => this.#picker.value() === null);

  private readonly displayText = computed(
    () => this.#picker.formattedValue() ?? (this.placeholder() || this.#picker.placeholder()),
  );
}
