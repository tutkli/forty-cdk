import { booleanAttribute, computed, Directive, input } from '@angular/core';

import { injectToolbarContext } from './toolbar-context';

/**
 * A line between groups of controls of a `[forToolbar]`, across its axis unless `[orientation]` says
 * otherwise.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forToolbarSeparator]',
  exportAs: 'forToolbarSeparator',
  host: {
    '[attr.role]': 'decorative() ? "none" : "separator"',
    '[attr.aria-orientation]': 'ariaOrientation()',
    '[attr.data-orientation]': 'effectiveOrientation()',
  },
})
export class ForToolbarSeparator {
  private readonly toolbar = injectToolbarContext('ForToolbarSeparator');

  /** Axis of the line. Default: the one across the toolbar. */
  readonly orientation = input<'horizontal' | 'vertical' | undefined>(undefined);

  /** Whether it is only visual, and assistive technology does not announce it. */
  readonly decorative = input(false, { transform: booleanAttribute });

  /** The axis across the toolbar. */
  readonly defaultOrientation = computed<'horizontal' | 'vertical'>(() =>
    this.toolbar.orientation() === 'vertical' ? 'horizontal' : 'vertical',
  );

  private readonly effectiveOrientation = computed<'horizontal' | 'vertical'>(
    () => this.orientation() ?? this.defaultOrientation(),
  );

  private ariaOrientation(): 'vertical' | null {
    if (this.decorative()) {
      return null;
    }
    return this.effectiveOrientation() === 'vertical' ? 'vertical' : null;
  }
}
