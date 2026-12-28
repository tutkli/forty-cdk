import { booleanAttribute, computed, Directive, input, type InputSignal } from '@angular/core';

import {
  assertInputBound,
  injectHasFocusableContent,
  type Unset,
  unsetInput,
} from 'forty-cdk/core';

import { member, role } from 'forty-cdk/kit';
import { injectTabsContext } from './tabs-context';

/**
 * Panel of one tab. While its tab is not selected it is hidden from assistive technology and from
 * focus. Hide it visually with CSS on `[data-state="inactive"]`, or mount it with
 * `@if (selected())`.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTabsContent]',
  exportAs: 'forTabsContent',
  host: {
    '[attr.tabindex]': 'tabindex()',
    '[attr.inert]': 'selected() ? null : ""',
    '[attr.data-state]': 'selected() ? "active" : "inactive"',
    '[attr.data-orientation]': 'group.orientation()',
  },
})
export class ForTabsContent {
  private readonly group = injectTabsContext('ForTabsContent');

  /** Value of the tab this panel belongs to. Mandatory. */
  readonly value: InputSignal<string | Unset> = input(unsetInput<string>());

  /**
   * Whether the panel holds something focusable, which decides if the panel itself is a tab stop.
   * Default `null`: detected from its content. Set it when the content is in a shadow root or is
   * shown and hidden only from a stylesheet.
   */
  readonly interactiveContent = input<boolean | null, unknown>(null, {
    transform: (value: unknown) => (value == null ? null : booleanAttribute(value)),
  });

  /** Whether this panel's tab is the selected one. */
  readonly selected = computed(() => this.value() === this.group.value());

  readonly #hasFocusableContent = injectHasFocusableContent();
  private readonly tabindex = computed(() =>
    (this.interactiveContent() ?? this.#hasFocusableContent()) ? null : '0',
  );

  constructor() {
    assertInputBound(this.value, 'kit-tabs', '[forTabsContent]', 'value');
    role('tabpanel', {
      labelledby: () => this.group.triggers.idOf(this.value()),
      hidden: () => !this.selected(),
    });
    member(this.group.panels, { value: () => this.value() });
  }
}
