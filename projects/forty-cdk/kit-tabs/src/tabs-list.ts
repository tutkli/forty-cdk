import { Directive, input } from '@angular/core';

import { activate, linear, ReplayedEvents, role, rovingFocus } from 'forty-cdk/kit';
import { injectTabsContext } from './tabs-context';

/**
 * The `tablist`. It wraps the triggers and nothing else; the panels are its siblings.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTabsList]',
  exportAs: 'forTabsList',
  hostDirectives: [ReplayedEvents],
  host: { '[attr.data-orientation]': 'group.orientation()' },
})
export class ForTabsList {
  private readonly group = injectTabsContext('ForTabsList');

  /** Accessible name of the list. A static `aria-label` wins over it. */
  readonly ariaLabel = input<string | null>(null);

  constructor() {
    const { triggers, orientation, loop, dir, activationMode } = this.group;
    const select = (value: string): void => this.group.select(value);
    role('tablist', { label: () => this.ariaLabel(), orientation });
    rovingFocus(triggers, linear({ axis: orientation, loop, reachDisabled: true }), {
      dir,
      onMove: (value) => activationMode() === 'automatic' && select(value),
    });
    activate(triggers, select);
  }
}
