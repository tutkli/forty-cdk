import { computed, Directive } from '@angular/core';

import { announceHostText } from 'forty-cdk/core';

import { injectCombobox } from './combobox-context';

/**
 * Empty-state slot, shown when the listbox has no results: no mounted options, or an
 * empty `[items]` when set, so a virtualized listbox whose window has not rendered
 * yet does not flash the message. A `[total]` above `0` also keeps it hidden while the
 * first page loads.
 * The directive hides the message when options exist so the consumer can
 * keep it inline in the template — no `@if` needed. Visibility is enforced
 * with an inline `display: none` (which beats any author `display` rule a
 * consumer applies via a class) in addition to the `hidden` attribute that
 * removes it from the a11y tree.
 *
 * Place it inside `[forComboboxContent]` but **outside** the
 * `[forComboboxList]` that owns the options: content carries `role="listbox"`
 * in the editable anatomy, so wrapping the options in a `[forComboboxList]`
 * keeps this message a sibling of the listbox rather than an invalid listbox
 * child.
 *
 * ```html
 * <div forComboboxContent>
 *   <div forComboboxList>
 *     @for (option of filtered(); track option.id) {
 *       <div forComboboxOption [value]="option.id">{{ option.label }}</div>
 *     }
 *   </div>
 *   <div forComboboxEmpty>No matches.</div>
 * </div>
 * ```
 *
 * The message is announced politely when it appears, and again whenever its text
 * changes while it is shown. It goes through `LiveAnnouncer`, so the host
 * carries no `role` and no `aria-live`: adding either reads the message twice.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forComboboxEmpty]',
  exportAs: 'forComboboxEmpty',
  host: {
    '[hidden]': '!shouldShow()',
    '[style.display]': 'shouldShow() ? null : "none"',
  },
})
export class ForComboboxEmpty {
  readonly #ctx = injectCombobox('ForComboboxEmpty');
  private readonly shouldShow = computed(() => this.#ctx.results() === 0);

  constructor() {
    announceHostText(this.shouldShow);
  }
}
