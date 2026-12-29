import { booleanAttribute, computed, Directive, inject, input, model, output } from '@angular/core';

import {
  injectReflectedDirection,
  injectTextDirection,
  injectVetoableEmitter,
  isUnset,
  moveIndex,
  type VetoableEvent,
  type VetoableNativeEvent,
  type WritingDirection,
} from 'forty-cdk/core';
import { warnIfOpenWithoutContent } from 'forty-cdk/core-overlay';
import { FOR_MENUBAR_DEFAULTS } from 'forty-cdk/defaults';

import {
  host,
  type Items,
  items,
  linear,
  ReplayedEvents,
  role,
  rovingFocus,
  typeahead,
} from 'forty-cdk/kit';
import { FOR_MENU_CONTEXT, type MenuRoot } from 'forty-cdk/kit-menu';
import { FOR_MENUBAR_CONTEXT, type ForMenubarContext } from './menubar-context';
import { type ForMenubarTrigger, keysOfTrigger } from './menubar-trigger';

/**
 * A bar of triggers, each with its menu, which implements the
 * [WAI-ARIA menubar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/).
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forMenubar]',
  exportAs: 'forMenubar',
  hostDirectives: [ReplayedEvents],
  host: {
    '[attr.data-state]': 'value() === null ? "closed" : "open"',
    '[attr.data-orientation]': 'orientation()',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.dir]': 'reflectedDir()',
  },
  providers: [
    { provide: FOR_MENUBAR_CONTEXT, useExisting: ForMenubar },
    {
      provide: FOR_MENU_CONTEXT,
      useFactory: (bar: ForMenubar) => bar.menuCtx,
      deps: [ForMenubar],
    },
  ],
})
export class ForMenubar implements ForMenubarContext {
  readonly #defaults = inject(FOR_MENUBAR_DEFAULTS);
  /** Value of the trigger whose menu is open, or `null`. */
  readonly value = model<string | null>(null);
  /** Axis of the arrows that move between triggers. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** Reading direction. Default: the one inherited from the nearest `dir`. */
  readonly _dirInput = input<WritingDirection | null>(null, { alias: 'dir' });
  /** The resolved reading direction. */
  readonly dir = injectTextDirection(this._dirInput);
  private readonly reflectedDir = injectReflectedDirection(this._dirInput);
  /** Whether the arrows wrap around at the ends. */
  readonly loop = input(this.#defaults.loop, { transform: booleanAttribute });
  /** Disables every trigger. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Whether `Escape` and what happens outside close the open menu. */
  readonly dismissible = input(true, { transform: booleanAttribute });
  /** Accessible name. A static `aria-label` wins over it. */
  readonly ariaLabel = input<string | null>(null);

  /** `Escape` was pressed. `preventDefault()` keeps the menu open. */
  readonly escapeKeyDown = output<VetoableNativeEvent<KeyboardEvent>>();
  /** A press started outside. `preventDefault()` keeps the menu open. */
  readonly pointerDownOutside = output<VetoableNativeEvent<PointerEvent>>();
  /** Focus moved outside. `preventDefault()` keeps the menu open. */
  readonly focusOutside = output<VetoableNativeEvent<FocusEvent>>();
  /** Either of the two above. */
  readonly interactOutside = output<VetoableNativeEvent<PointerEvent | FocusEvent>>();
  /** A menu is about to take focus. `preventDefault()` leaves focus alone. */
  readonly autoFocusOnOpen = output<VetoableEvent>();
  /** Focus is about to go back to the trigger. `preventDefault()` leaves focus alone. */
  readonly autoFocusOnClose = output<VetoableEvent>();
  /** Asks whether opening a menu leaves focus alone. */
  readonly vetoesOpenFocus = injectVetoableEmitter(this.autoFocusOnOpen);
  /** Asks whether closing a menu leaves focus alone. */
  readonly vetoesCloseFocus = injectVetoableEmitter(this.autoFocusOnClose);

  /** The triggers, in DOM order. */
  readonly triggers: Items<ForMenubarTrigger> = items({
    disabled: () => this.disabled(),
    start: () => this.active(),
  });
  readonly #menus = computed(() =>
    this.triggers.entries().flatMap(({ value }) => (isUnset(value) ? [] : value)),
  );
  /** The trigger whose menu is open, or `null`. */
  readonly active = computed(() => this.#menus().find((menu) => menu.open()) ?? null);
  /** Finds the menu of the content being mounted: the open one. */
  readonly menuCtx = (): MenuRoot | null => this.active() ?? this.#menus()[0] ?? null;

  constructor() {
    const { dir, triggers } = this;
    const orientation = (): 'horizontal' | 'vertical' => this.orientation();
    const self = host();
    const goTo = (at: number): void => this.#goTo(at);
    role('menubar', {
      label: () => this.ariaLabel(),
      orientation,
      disabled: () => this.disabled(),
    });
    rovingFocus(triggers, linear({ axis: orientation, loop: () => this.loop() }), { dir, goTo });
    typeahead(() => triggers, { from: (event) => triggers.keyedAt(event), onMatch: goTo });
    self.on('keydown', (event) => {
      const trigger = this.#menus()[triggers.keyedAt(event)];
      return !!trigger && keysOfTrigger(trigger).pressWith(event);
    });
    warnIfOpenWithoutContent({
      primitive: 'kit-menubar',
      piece: '[forMenuContent]',
      condition: () => `open() === '${this.value()}'`,
      open: computed(() => this.value() !== null),
      content: () => this.active()?.popup.surface()?.element ?? null,
    });
  }

  /** Opens the menu of the trigger with this value, or closes the open one with `null`. */
  setOpen(value: string | null): void {
    if (value === null || !this.disabled()) {
      this.value.set(value);
    }
  }

  /** Opens the menu beside the open one on its first item, when there is an enabled one. */
  openBeside(direction: 'next' | 'prev', event?: Event): void {
    const entries = this.triggers.entries();
    const at = this.triggers.indexOf(this.active());
    if (at < 0) {
      return;
    }
    const next = moveIndex(at, entries.length, direction, {
      loop: this.loop(),
      isDisabled: (index) => entries[index]!.disabled,
    });
    if (next !== null && next !== at) {
      this.#menus()[next]!.enter('first', false, { event });
    }
  }

  #goTo(at: number): void {
    const active = this.active();
    const next = this.#menus()[at]!;
    if (active && active !== next) {
      keysOfTrigger(next).follow();
    }
    this.triggers.goTo(at);
  }
}
