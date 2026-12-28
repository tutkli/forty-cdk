import { booleanAttribute, computed, Directive, input } from '@angular/core';

import { accessibleTextContent, fortyError, isHistoryChord } from 'forty-cdk/core';

import { host, item, role, trigger } from 'forty-cdk/kit';
import { injectMenu } from './menu-context';
import type { MenuPiece } from './menu-root';
import { ForMenuSub } from './menu-sub';

/**
 * The item of a menu that opens a submenu.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forMenuSubTrigger]',
  exportAs: 'forMenuSubTrigger',
  host: {
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
    '[attr.data-highlighted]': 'highlighted() ? "" : null',
  },
})
export class ForMenuSubTrigger implements MenuPiece {
  readonly #self = host();
  readonly #sub = injectSub();
  #byPointer = false;

  /** Whether it cannot open the submenu. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** What typing looks for. Default: its accessible text. */
  readonly textValue = input<string>('');
  /** Whether it, the submenu or a menu above is disabled. */
  readonly effectiveDisabled = computed(() => this.disabled() || this.#sub.disabled());
  /** Whether the user is on it. */
  readonly highlighted = computed(() => this.#sub.parent.isHighlighted(this.#self));

  constructor() {
    const self = this.#self;
    const sub = this.#sub;
    role('menuitem', {});
    item(sub.parent.options, {
      value: () => this,
      disabled: () => this.effectiveDisabled(),
      text: () => this.textValue() || accessibleTextContent(self.element),
    });
    trigger(() => sub.popup, { has: 'menu' });
    sub.hover.trigger(() => !this.effectiveDisabled());
    self.on('pointerdown', () => {
      this.#byPointer = true;
    });
    self.on('keydown', (event) => {
      this.#byPointer = false;
      const into = sub.dir() === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      if (event.key !== into || isHistoryChord(event)) {
        return false;
      }
      if (!this.effectiveDisabled()) {
        this.#enter(false);
      }
      return true;
    });
  }

  /** Opens the submenu. */
  press(): void {
    this.#enter(this.#byPointer);
    this.#byPointer = false;
  }

  #enter(byPointer: boolean): void {
    this.#sub.hover.cancel();
    this.#sub.enter('first', byPointer);
  }
}

function injectSub(): ForMenuSub {
  const sub = injectMenu('ForMenuSubTrigger');
  if (!(sub instanceof ForMenuSub)) {
    throw fortyError({
      code: 'FORCDK-KIT-MENU-005',
      message: 'The [forMenuSub] holding this [forMenuSubTrigger] has no parent menu.',
      cause: 'A submenu opens from an item of the menu above it, so it needs an enclosing menu.',
      fix: 'Nest the [forMenuSub] inside a [forDropdownMenu], [forContextMenu], or another [forMenuSub].',
    });
  }
  return sub;
}
