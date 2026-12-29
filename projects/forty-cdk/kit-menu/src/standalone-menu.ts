import { booleanAttribute, Directive, input, model, output } from '@angular/core';

import {
  injectVetoableEmitter,
  type VetoableEvent,
  type VetoableNativeEvent,
} from 'forty-cdk/core';

import { MenuRoot } from './menu-root';
import { changesWork, type MenuOwner } from './menu-work';

/**
 * A menu with an open state of its own, which the application can bind and veto.
 *
 * Internal kit tier — exported from `forty-cdk/kit-menu` for the library's own entry points, with no
 * semver guarantee.
 *
 * @experimental It can change in any version.
 */
@Directive()
export abstract class StandaloneMenu extends MenuRoot implements MenuOwner {
  /** Whether the menu is shown. */
  readonly open = model<boolean>(false);
  /** Whether `Escape` and what happens outside close it. */
  readonly dismissible = input(true, { transform: booleanAttribute });
  /** Whether focus goes back to the trigger on close. */
  readonly returnFocus = input(true, { transform: booleanAttribute });
  /** Accessible name. Default: the trigger. */
  readonly ariaLabel = input<string | null>(null);

  /** `Escape` was pressed. `preventDefault()` keeps it open. */
  readonly escapeKeyDown = output<VetoableNativeEvent<KeyboardEvent>>();
  /** A press started outside. `preventDefault()` keeps it open. */
  readonly pointerDownOutside = output<VetoableNativeEvent<PointerEvent>>();
  /** Focus moved outside. `preventDefault()` keeps it open. */
  readonly focusOutside = output<VetoableNativeEvent<FocusEvent>>();
  /** Either of the two above. */
  readonly interactOutside = output<VetoableNativeEvent<PointerEvent | FocusEvent>>();
  /** It is about to take focus. `preventDefault()` leaves focus alone. */
  readonly autoFocusOnOpen = output<VetoableEvent>();
  /** It is about to return focus. `preventDefault()` leaves focus alone. */
  readonly autoFocusOnClose = output<VetoableEvent>();
  /** Asks whether opening leaves focus alone. */
  readonly vetoesOpenFocus = injectVetoableEmitter(this.autoFocusOnOpen);
  /** Asks whether closing leaves focus alone. */
  readonly vetoesCloseFocus = injectVetoableEmitter(this.autoFocusOnClose);

  constructor() {
    super();
    changesWork(this, { owner: () => this });
  }
}
