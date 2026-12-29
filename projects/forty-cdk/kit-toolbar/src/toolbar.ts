import {
  booleanAttribute,
  Directive,
  inject,
  input,
  type Provider,
  type Type,
} from '@angular/core';

import {
  injectReflectedDirection,
  injectTextDirection,
  type WritingDirection,
} from 'forty-cdk/core';
import { FOR_TOOLBAR_DEFAULTS } from 'forty-cdk/defaults';

import { items, linear, OUTER_ITEMS, ReplayedEvents, role, rovingFocus } from 'forty-cdk/kit';
import { FOR_TOOLBAR_CONTEXT, type ForToolbarContext } from './toolbar-context';

/**
 * Root of the Toolbar primitive, which implements the
 * [WAI-ARIA Toolbar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/). Its buttons, links
 * and the items of a nested `[forToggleGroup]` share one tab stop and the arrows.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forToolbar]',
  exportAs: 'forToolbar',
  hostDirectives: [ReplayedEvents],
  host: {
    '[attr.data-orientation]': 'orientation()',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.dir]': 'reflectedDir()',
  },
  providers: provideForToolbar(ForToolbar),
})
export class ForToolbar implements ForToolbarContext {
  /** Accessible name, for a toolbar with no visible label. A static `aria-label` wins over it. */
  readonly ariaLabel = input<string | null>(null);

  /** Axis of the arrows that move between controls. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');

  /** Reading direction. Default: the one inherited from the nearest `dir`. */
  readonly _dirInput = input<WritingDirection | null>(null, { alias: 'dir' });
  /** The resolved reading direction. */
  readonly dir = injectTextDirection(this._dirInput);
  private readonly reflectedDir = injectReflectedDirection(this._dirInput);

  /** Whether the arrows wrap around at the ends. */
  readonly loop = input(inject(FOR_TOOLBAR_DEFAULTS).loop, { transform: booleanAttribute });

  /** Disables every control. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The controls, in DOM order. */
  readonly items = items<never>({ disabled: () => this.disabled() });

  constructor() {
    const orientation = (): 'horizontal' | 'vertical' => this.orientation();
    role('toolbar', {
      label: () => this.ariaLabel(),
      orientation,
      disabled: () => this.disabled(),
    });
    rovingFocus(this.items, linear({ axis: orientation, loop: () => this.loop() }), {
      dir: () => this.dir(),
    });
  }
}

/**
 * The providers of a `[forToolbar]` root. A wrapper that subclasses it uses
 * `providers: provideForToolbar(MyToolbar)`, so a nested `[forToggleGroup]` keeps sharing its tab
 * stop.
 *
 * @experimental It can change in any version.
 */
export function provideForToolbar(root: Type<ForToolbar>): Provider[] {
  return [
    { provide: FOR_TOOLBAR_CONTEXT, useExisting: root },
    { provide: OUTER_ITEMS, useFactory: () => inject(FOR_TOOLBAR_CONTEXT).items },
  ];
}
