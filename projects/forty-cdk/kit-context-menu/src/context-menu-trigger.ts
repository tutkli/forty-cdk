import {
  afterNextRender,
  booleanAttribute,
  computed,
  Directive,
  inject,
  Injector,
  input,
} from '@angular/core';

import { assertRootContext, fortyWarn, unresolvedRootError } from 'forty-cdk/core';

import { type AreaOpening, contextArea, host, ReplayedEvents } from 'forty-cdk/kit';
import { type MenuPlacement, type MenuRoot, placesMenu } from 'forty-cdk/kit-menu';
import { FOR_CONTEXT_MENU_CONTEXT } from './context-menu-context';

/**
 * The area that opens the menu, with a right click, a long press, `Shift+F10` or the menu key. The
 * innermost enabled one wins. Give it `tabindex="0"` when nothing in it takes focus.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forContextMenuTrigger]',
  exportAs: 'forContextMenuTrigger',
  hostDirectives: [ReplayedEvents],
  host: {
    '[id]': 'id()',
    tabindex: '-1',
    '[attr.data-disabled]': 'effectiveDisabled() ? "" : null',
  },
})
export class ForContextMenuTrigger {
  readonly #self = host();
  readonly #injector = inject(Injector);
  readonly #around = inject(FOR_CONTEXT_MENU_CONTEXT, { optional: true });
  #warned = false;
  /** The menu it opens, for an area outside it. Default: the one around it. */
  readonly forContextMenuTrigger = input<MenuRoot | ''>('');
  readonly #menu = computed(() => {
    const menu = this.forContextMenuTrigger() || this.#around;
    if (!menu) {
      throw unresolvedRootError({
        code: 'FORCDK-KIT-CONTEXT-MENU-001',
        trigger: '[forContextMenuTrigger]',
        root: '[forContextMenu]',
        token: 'FOR_CONTEXT_MENU_CONTEXT',
        exportAs: 'forContextMenu',
      });
    }
    assertRootContext({
      entryPoint: 'kit-context-menu',
      token: 'FOR_CONTEXT_MENU_CONTEXT',
      root: '[forContextMenu]',
      piece: 'ForContextMenuTrigger',
      probe: () => menu.popup.show,
    });
    return menu;
  });
  /** Where this area wants the menu. What it leaves out is as the menu says. */
  readonly menuPositioning = input<MenuPlacement | null>(null);
  /** Id of the area. Without one, it has the one in the template or a generated one. */
  readonly _idInput = input<string | null | undefined>(null, { alias: 'id' });
  /** The resolved id. */
  readonly id = this.#self.followId(this._idInput);
  /** Whether it cannot open the menu, so the browser shows its own. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Whether it or the menu is disabled. */
  readonly effectiveDisabled = computed(() => this.disabled() || this.#menu().disabled());

  constructor() {
    contextArea(() => this.#menu().popup, {
      when: () => !this.effectiveDisabled(),
      open: (opening) => this.#open(opening),
    });
    placesMenu(this.#self, () => this.menuPositioning());
  }

  #open({ byPointer, ...opening }: AreaOpening): void {
    const menu = this.#menu();
    menu.enter('first', byPointer, { ...opening, trigger: this.#self });
    afterNextRender(() => this.#closeIfEmpty(menu), { injector: this.#injector });
  }

  #closeIfEmpty(menu: MenuRoot): void {
    if (!menu.open() || menu.popup.surface()) {
      return;
    }
    menu.popup.hide('empty');
    if (!this.#warned) {
      this.#warned = true;
      fortyWarn({
        code: 'FORCDK-KIT-CONTEXT-MENU-002',
        message: '[forContextMenuTrigger] opened a menu with no [forMenuContent], and closed it.',
        cause: 'The browser does not show its menu when this one opens, so the user got none.',
        fix: 'Bind [disabled] on the trigger to the same condition that renders the content.',
      });
    }
  }
}
