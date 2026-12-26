import { isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  effect,
  ElementRef,
  EnvironmentInjector,
  HostAttributeToken,
  inject,
  PLATFORM_ID,
} from '@angular/core';

import { fortyWarn, IdGenerator, isImeComposing } from 'forty-cdk/core';

/**
 * What a trait may contribute to an attribute; `null` and `undefined` contribute nothing.
 *
 * @experimental It can change in any version.
 */
export type AttributeValue = string | number | boolean | null | undefined;

/**
 * Handles an event and returns `true` to claim it, so no later trait or outer host handles it.
 *
 * @experimental It can change in any version.
 */
export type HostHandler<E extends Event> = (event: E) => boolean | void;

interface Attribute {
  readonly authored: string | null;
  readonly reads: (() => AttributeValue)[];
  written: string | null;
  warned: boolean;
}

const ID_LISTS: ReadonlySet<string> = /* @__PURE__ */ new Set([
  'aria-controls',
  'aria-describedby',
  'aria-details',
  'aria-owns',
]);

const HOSTS = new WeakMap<HTMLElement, Host>();
const CLAIMED = new WeakSet<Event>();
const HANDLED = new WeakMap<Event, Set<Host>>();
const ITEM_EVENTS = ['click', 'keydown', 'keyup'] as const;

/**
 * One element, and the single place where everything contributed to it is combined.
 *
 * - Id lists such as `aria-describedby` hold the ids of the template and of every trait.
 * - An attribute contributed with {@link attr} keeps the value written in the template, else takes
 *   the first trait that has one.
 * - An attribute contributed with {@link state} belongs to the traits: it reflects behaviour, so a
 *   value written in the template does not freeze it.
 * - Traits handle an event in the order they were applied, before the listeners the consumer writes
 *   on the element, which see its result. The ones of a list handle a click or a key on the item it
 *   lands on, so the listeners of that item see the result too.
 * - Preventing the default action of an event is not a veto. Stopping its propagation is, from inside
 *   the element or with a capture listener. A key that belongs to an input method reaches no trait.
 *
 * @experimental It can change in any version.
 */
export class Host {
  readonly #attributes = new Map<string, Attribute>();
  readonly #shared = new Map<string, Attribute>();
  readonly #handlers = new Map<string, HostHandler<never>[]>();
  readonly #outer: (() => Iterable<Host>)[] = [];
  readonly #generatedId: string;
  readonly #listener = (event: Event): void => {
    if (this.#listens) {
      this.#dispatch(event, false);
    }
  };
  #listens: boolean | undefined;
  #listeningSince = Infinity;

  constructor(readonly element: HTMLElement) {
    this.#generatedId = inject(new HostAttributeToken('id'), { optional: true }) || newId();
  }

  /** The element's id: the one written in the template, else a generated one. */
  get id(): string {
    const own = this.element.id;
    if (own) {
      return own;
    }
    return (this.element.id = this.#generatedId);
  }

  /** Gives the element this id unless it has one, so another piece can know it before it exists. */
  takeId(id: string): void {
    this.element.id ||= inject(new HostAttributeToken('id'), { optional: true }) || id;
  }

  /** Contributes a value the template can replace. Call it while the directive is constructed. */
  attr(name: string, read: () => AttributeValue): void {
    this.#contribute(name, read, inject(new HostAttributeToken(name), { optional: true }));
  }

  /** Contributes a value only traits decide. Call it while the directive is constructed. */
  state(name: string, read: () => AttributeValue): void {
    this.#contribute(name, read, null);
  }

  /**
   * Contributes, like {@link state}, a value that depends on other elements. It is read once all of
   * them have their inputs, so a long list is not gone through again for each element.
   */
  shared(name: string, read: () => AttributeValue): void {
    if (this.#shared.size === 0) {
      const writing = effect(
        () => this.#shared.forEach((attribute, shared) => this.#write(shared, attribute)),
        { injector: inject(EnvironmentInjector) },
      );
      inject(DestroyRef).onDestroy(() => writing.destroy());
    }
    this.#contribute(name, read, null, this.#shared);
  }

  /** Handles an event on this element. A claimed `keydown` has its default action prevented. */
  on<K extends keyof HTMLElementEventMap>(
    type: K,
    handle: HostHandler<HTMLElementEventMap[K]>,
  ): void {
    this.#listen(type).push(handle);
  }

  /**
   * Hands the clicks and keys on this element, or only `types`, to the hosts around it that `outer`
   * returns.
   */
  passTo(
    outer: () => Iterable<Host>,
    types: readonly ('click' | 'keydown' | 'keyup')[] = ITEM_EVENTS,
  ): void {
    this.#outer.push(outer);
    types.forEach((type) => this.#listen(type));
  }

  /** Handles an event the user made before the element had its listeners. */
  replay(event: Event): void {
    const handled = HANDLED.get(event)?.has(this);
    if (event.timeStamp < this.#listeningSince && !handled && !actedOn(event)) {
      this.#dispatch(event, true);
    }
  }

  #listen(type: string): HostHandler<never>[] {
    const known = this.#handlers.get(type);
    if (known) {
      return known;
    }
    const handlers: HostHandler<never>[] = [];
    this.#handlers.set(type, handlers);
    this.#listens ??= this.#startListening();
    if (this.#listens) {
      this.element.addEventListener(type, this.#listener, type === 'blur' || type === 'focus');
    }
    return handlers;
  }

  #startListening(): boolean {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) {
      return false;
    }
    this.#listeningSince = performance.now();
    inject(DestroyRef).onDestroy(() => (this.#listens = false));
    return true;
  }

  #dispatch(event: Event, replaying: boolean): void {
    if (event.type === 'keydown' && isImeComposing(event as KeyboardEvent)) {
      return;
    }
    this.#handle(event, replaying);
    for (const outer of this.#outer.flatMap((hosts) => [...hosts()])) {
      if (outer.element.contains(this.element)) {
        outer.#handle(event, replaying);
      }
    }
  }

  #handle(event: Event, replaying: boolean): void {
    const handled = HANDLED.get(event) ?? new Set();
    if (handled.has(this) || CLAIMED.has(event)) {
      return;
    }
    HANDLED.set(event, handled.add(this));
    const handlers = this.#handlers.get(event.type) ?? [];
    if (handlers.some((handle) => handle(event as never) === true)) {
      CLAIMED.add(event);
      if (event.type === 'keydown' && !replaying) {
        event.preventDefault();
      }
    }
  }

  #contribute(
    name: string,
    read: () => AttributeValue,
    authored: string | null,
    attributes = this.#attributes,
  ): void {
    if (this.#attributes.size === 0 && attributes === this.#attributes) {
      effect(() => attributes.forEach((attribute, own) => this.#write(own, attribute)));
    }
    const known = attributes.get(name);
    if (known) {
      known.reads.push(read);
    } else {
      attributes.set(name, { authored, reads: [read], written: null, warned: false });
    }
  }

  #write(name: string, attribute: Attribute): void {
    const next = this.#resolve(name, attribute);
    if (next === attribute.written) {
      return;
    }
    attribute.written = next;
    if (next === null) {
      this.element.removeAttribute(name);
    } else {
      this.element.setAttribute(name, next);
    }
  }

  #resolve(name: string, attribute: Attribute): string | null {
    if (ID_LISTS.has(name)) {
      const ids = [attribute.authored ?? '', ...contributed(attribute)].join(' ').split(/\s+/);
      return [...new Set(ids.filter(Boolean))].join(' ') || null;
    }
    if (attribute.authored !== null) {
      return attribute.authored;
    }
    if ((typeof ngDevMode === 'undefined' || ngDevMode) && attribute.reads.length > 1) {
      this.#warnOnConflict(name, attribute, contributed(attribute));
    }
    for (const read of attribute.reads) {
      const value = read();
      if (value !== null && value !== undefined) {
        return String(value);
      }
    }
    return null;
  }

  #warnOnConflict(name: string, attribute: Attribute, values: readonly string[]): void {
    const conflicting = new Set(values).size > 1;
    if (conflicting && !attribute.warned) {
      fortyWarn({
        code: 'FORCDK-KIT-001',
        message: `Two traits of <${this.element.localName}> give \`${name}\` different values: ${values.join(', ')}.`,
        cause: 'The first trait applied wins, and the others are ignored.',
        fix: `Apply only one trait that writes \`${name}\`, or write the attribute in the template.`,
      });
    }
    attribute.warned = conflicting;
  }
}

const contributed = ({ reads }: Attribute): string[] =>
  reads
    .map((read) => read())
    .filter((value) => value !== null && value !== undefined)
    .map(String);

/** Whether the browser already moved focus for a key, or made it a `click` that is replayed too. */
const actedOn = ({ type, target, key }: Event & { readonly key?: string }): boolean =>
  type === 'keydown' &&
  (key === 'Tab' ||
    (key === 'Enter' && (target as Element).matches('button, a[href]')) ||
    (key === ' ' && (target as Element).matches('button')));

const newId = (): string => inject(IdGenerator).next('for');

/**
 * The {@link Host} of the element being constructed, shared by every directive on it.
 *
 * @experimental It can change in any version.
 */
export function host(): Host {
  const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  let found = HOSTS.get(element);
  if (!found) {
    found = new Host(element);
    HOSTS.set(element, found);
  }
  return found;
}
