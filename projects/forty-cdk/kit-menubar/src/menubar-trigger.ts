import {
  booleanAttribute,
  computed,
  Directive,
  inject,
  input,
  type InputSignal,
  signal,
} from '@angular/core';

import {
  accessibleTextContent,
  assertInputBound,
  isHistoryChord,
  isHoverCapablePointer,
  isUnset,
  preventPointerFocus,
  type Unset,
  unsetInput,
} from 'forty-cdk/core';
import {
  type AnchoredPositioningSeedDefaults,
  type FloatingFallbackAxisSideDirection,
  resolveMenubarAxis,
} from 'forty-cdk/core-anchored';
import { FOR_MENUBAR_DEFAULTS } from 'forty-cdk/defaults';

import { host, item, ReplayedEvents, role, trigger, writable } from 'forty-cdk/kit';
import { changesWork, MenuRoot, workOf } from 'forty-cdk/kit-menu';
import { injectMenubar } from './menubar-context';

/** What the bar asks of a trigger. */
interface TriggerKeys {
  /** Takes the open menu there, with focus on the trigger. */
  follow(event?: Event): void;
  /** Opens its menu with a key pressed on the trigger. Returns whether the key opens. */
  pressWith(event: KeyboardEvent): boolean;
}

const KEYS = new WeakMap<ForMenubarTrigger, TriggerKeys>();

/** What the bar asks of `trigger`. */
export function keysOfTrigger(trigger: ForMenubarTrigger): TriggerKeys {
  return KEYS.get(trigger)!;
}

/**
 * One button of a `[forMenubar]`, and the menu it opens: the `[forMenuContent]` mounted while the
 * bar's value is its own belongs to it.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forMenubarTrigger]',
  exportAs: 'forMenubarTrigger',
  hostDirectives: [ReplayedEvents],
  host: {
    '[id]': 'id()',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '[attr.data-orientation]': 'bar.orientation()',
  },
})
export class ForMenubarTrigger extends MenuRoot {
  private readonly bar = injectMenubar('ForMenubarTrigger');
  readonly #self = host();
  readonly #defaults = inject(FOR_MENUBAR_DEFAULTS);
  readonly #axis = computed(() => resolveMenubarAxis(this.bar.orientation(), this.bar.dir()));
  #byPointer = false;

  /** Value of the bar while this menu is open. Mandatory. */
  readonly value: InputSignal<string | Unset> = input(unsetInput<string>());
  /** What typing looks for. Default: its accessible text. */
  readonly textValue = input<string>('');
  /** Id of the trigger. Without one, it has the one in the template or a generated one. */
  readonly _idInput = input<string | null | undefined>(null, { alias: 'id' });
  /** The resolved id. */
  readonly id = this.#self.followId(this._idInput);
  /** Accessible name of the menu. Default: this trigger. */
  readonly ariaLabel = input<string | null>(null);
  /** Whether its menu cannot be opened. */
  readonly disabledInput = input(false, { transform: booleanAttribute, alias: 'disabled' });
  /** Whether it or the whole bar is disabled. */
  readonly disabled = computed(() => this.disabledInput() || this.bar.disabled());
  /** The side to try across the axis when neither side of the trigger has room. */
  readonly fallbackAxisSideDirection = input<FloatingFallbackAxisSideDirection>(
    this.#defaults.fallbackAxisSideDirection,
  );

  /** Whether its menu is shown. */
  readonly open = writable(
    () => this.bar.value() === this.value(),
    (next) => {
      const value = this.value();
      if (!isUnset(value)) {
        this.bar.setOpen(next ? value : null);
      }
    },
  );
  /** Reading direction, the one of the bar. */
  readonly dir = this.bar.dir;
  /** Whether the arrows wrap around at the ends, in the bar and in the menu. */
  readonly loop = this.bar.loop;
  /** Whether focus goes back to the trigger on close. */
  readonly returnFocus = signal(true).asReadonly();

  protected get positioningDefaults(): AnchoredPositioningSeedDefaults {
    return { ...this.#defaults, side: this.#defaults.side ?? this.#axis().side };
  }

  constructor() {
    super();
    const self = this.#self;
    const { restoresFocus } = workOf(this);
    changesWork(this, {
      owner: () => this.bar,
      restoresFocus: () => this.bar.value() === null && restoresFocus(),
      claim: () => {
        const other = this.bar.active();
        if (other && other !== this) {
          workOf(other).collapse();
        }
      },
      inside: () => {
        const { triggers } = this.bar;
        return triggers.entries().flatMap((_, at) => triggers.hostAt(at)?.element ?? []);
      },
      across: (event, nested) => this.#across(event, nested),
    });
    KEYS.set(this, {
      follow: (event) => this.#follow(event),
      pressWith: (event) => this.#pressWith(event),
    });
    assertInputBound(this.value, 'kit-menubar', '[forMenubarTrigger]', 'value');
    role('menuitem', {});
    item(this.bar.triggers, {
      value: () => this,
      disabled: () => this.disabled(),
      text: () => this.textValue() || accessibleTextContent(self.element),
    });
    trigger(() => this.popup, { has: 'menu' });
    self.on('pointerdown', () => {
      this.#byPointer = true;
    });
    self.on('keydown', () => {
      this.#byPointer = false;
    });
    self.on('click', (event) => {
      const byPointer = this.#byPointer;
      this.#byPointer = false;
      if (this.disabled()) {
        return;
      }
      if (this.open()) {
        this.popup.hide('press', event);
      } else {
        this.enter('first', byPointer, { event, trigger: self });
      }
    });
    self.on('pointerenter', (event) => {
      const other = this.bar.active();
      if (isHoverCapablePointer(event) && other && other !== this && !this.disabled()) {
        this.#follow(event);
      }
    });
    preventPointerFocus(() => this.disabled());
  }

  #follow(event?: Event): void {
    this.#self.element.focus();
    this.enter(null, true, { event, trigger: this.#self });
  }

  #pressWith(event: KeyboardEvent): boolean {
    const { openFirstKey, openLastKey } = this.#axis();
    const first = ['Enter', ' ', openFirstKey].includes(event.key);
    const chord = ['ArrowLeft', 'ArrowRight'].includes(event.key) && isHistoryChord(event);
    if (this.disabled() || chord || (!first && event.key !== openLastKey)) {
      return false;
    }
    this.enter(first ? 'first' : 'last', false, { event, trigger: this.#self });
    return true;
  }

  #across(event: KeyboardEvent, nested: boolean): boolean {
    const does = this.#axis().inMenu[event.key as 'ArrowLeft' | 'ArrowRight'];
    if (!does || (does === 'close' && nested)) {
      return false;
    }
    if (does === 'close') {
      this.popup.hide('back', event);
    } else {
      this.bar.openBeside(does, event);
    }
    return true;
  }
}
