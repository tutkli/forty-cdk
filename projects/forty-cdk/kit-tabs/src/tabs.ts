import { booleanAttribute, Directive, inject, input, model } from '@angular/core';

import {
  injectReflectedDirection,
  injectTextDirection,
  type WritingDirection,
} from 'forty-cdk/core';
import { FOR_TABS_DEFAULTS } from 'forty-cdk/defaults';

import { items } from 'forty-cdk/kit';
import { FOR_TABS_CONTEXT, type ForTabsContext, type TabsActivationMode } from './tabs-context';

/**
 * Root of the Tabs primitive, which implements the
 * [WAI-ARIA Tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/).
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTabs]',
  exportAs: 'forTabs',
  host: {
    '[attr.data-orientation]': 'orientation()',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.dir]': 'reflectedDir()',
  },
  providers: [{ provide: FOR_TABS_CONTEXT, useExisting: ForTabs }],
})
export class ForTabs implements ForTabsContext {
  readonly #defaults = inject(FOR_TABS_DEFAULTS);

  /** The selected tab's value, or `null` when none is. An empty string is a genuine value. */
  readonly value = model<string | null>(null);

  /**
   * Whether the arrows also select the tab they reach (`'automatic'`) or leave that to `Enter` and
   * `Space` (`'manual'`, for panels that are expensive to show).
   */
  readonly activationMode = input<TabsActivationMode>(this.#defaults.activationMode);

  /** Axis of the arrows that move between tabs. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');

  /** Reading direction. Default: the one inherited from the nearest `dir`. */
  readonly _dirInput = input<WritingDirection | null>(null, { alias: 'dir' });
  /** The resolved reading direction. */
  readonly dir = injectTextDirection(this._dirInput);
  private readonly reflectedDir = injectReflectedDirection(this._dirInput);

  /** Disables every tab. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Whether the arrows wrap around at the ends. */
  readonly loop = input(this.#defaults.loop, { transform: booleanAttribute });

  /** The triggers, in DOM order. */
  readonly triggers = items<string>({
    start: () => this.value(),
    disabled: () => this.disabled(),
  });

  /** The panels, in DOM order. */
  readonly panels = items<string>();

  /** Selects a tab, unless the whole widget is disabled. */
  select(value: string): void {
    if (!this.disabled()) {
      this.value.set(value);
    }
  }
}
