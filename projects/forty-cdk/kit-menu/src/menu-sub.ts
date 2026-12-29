import {
  booleanAttribute,
  computed,
  Directive,
  inject,
  input,
  type OnDestroy,
} from '@angular/core';

import { assertRootContext, orphanContextError, type WritingDirection } from 'forty-cdk/core';
import type {
  AnchoredPositioningSeedDefaults,
  FloatingFallbackAxisSideDirection,
} from 'forty-cdk/core-anchored';
import { warnIfOpenWithoutContent } from 'forty-cdk/core-overlay';
import { FOR_MENU_DEFAULTS } from 'forty-cdk/defaults';

import { hover } from 'forty-cdk/kit';
import { FOR_MENU_CONTEXT, findMenu } from './menu-context';
import type { MenuRoot } from './menu-root';
import { changesWork, workOf } from './menu-work';
import { StandaloneMenu } from './standalone-menu';

/**
 * A menu that opens from an item of the menu around it.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forMenuSub]',
  exportAs: 'forMenuSub',
  host: {
    '[attr.data-state]': 'open() ? "open" : "closed"',
    '[attr.data-disabled]': 'disabled() ? "" : null',
  },
  providers: [{ provide: FOR_MENU_CONTEXT, useExisting: ForMenuSub }],
})
export class ForMenuSub extends StandaloneMenu implements OnDestroy {
  readonly #defaults = inject(FOR_MENU_DEFAULTS);
  override readonly parent = injectParent();
  protected get positioningDefaults(): AnchoredPositioningSeedDefaults {
    const side = this.#defaults.side ?? (this.dir() === 'rtl' ? 'left' : 'right');
    return { ...this.#defaults, side };
  }
  /** Whether the arrows wrap around at the ends. */
  readonly loop = input(this.#defaults.loop, { transform: booleanAttribute });
  /** Whether it cannot be opened nor its items pressed. */
  readonly disabledInput = input(false, { transform: booleanAttribute, alias: 'disabled' });
  /** Whether it or a menu above it is disabled. */
  readonly disabled = computed(() => this.disabledInput() || this.parent.disabled());
  /** The side to try across the axis when neither side of the trigger has room. */
  readonly fallbackAxisSideDirection = input<FloatingFallbackAxisSideDirection>(
    this.#defaults.fallbackAxisSideDirection,
  );
  /** Reading direction. Default: the one of the menu above it. */
  readonly _dirInput = input<WritingDirection | null>(null, { alias: 'dir' });
  /** The resolved reading direction. */
  readonly dir = computed(() => this._dirInput() ?? this.parent.dir());
  constructor() {
    super();
    changesWork(this, {
      hover: hover(this.popup, {
        openDelay: () => this.#defaults.subMenuOpenDelay,
        closeDelay: () => this.#defaults.subMenuCloseDelay,
        grace: () => this.#defaults.subMenuPointerGraceDuration,
        group: workOf(this.parent).hovers,
      }),
    });
    warnIfOpenWithoutContent({
      primitive: 'kit-menu',
      piece: '[forMenuSubContent]',
      condition: 'sub.open()',
      open: () => this.open(),
      content: () => this.popup.surface()?.element ?? null,
    });
  }

  ngOnDestroy(): void {
    if (this.open()) {
      this.popup.hide('parent');
    }
  }
}

function injectParent(): MenuRoot {
  const parent = findMenu({ skipSelf: true });
  if (!parent) {
    throw orphanContextError({
      code: 'FORCDK-KIT-MENU-006',
      piece: '[forMenuSub]',
      root: '[forDropdownMenu], [forContextMenu], or another [forMenuSub]',
      token: 'FOR_MENU_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-menu',
    token: 'FOR_MENU_CONTEXT',
    root: '[forDropdownMenu], [forContextMenu], or another [forMenuSub]',
    piece: 'ForMenuSub',
    probe: () => parent.popup.show,
  });
  return parent;
}
