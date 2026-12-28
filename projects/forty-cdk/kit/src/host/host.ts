import { isPlatformBrowser } from '@angular/common';
import {
  computed,
  DestroyRef,
  effect,
  ElementRef,
  EnvironmentInjector,
  HostAttributeToken,
  inject,
  PLATFORM_ID,
  type Signal,
} from '@angular/core';

import {
  claimReplacedAttribute,
  composedContains,
  fortyWarn,
  hasServerGenerated,
  hostAriaLabel,
  IdGenerator,
  isImeComposing,
  isServerGenerated,
  markServerGenerated,
  type ReplacedAttributeClaim,
} from 'forty-cdk/core';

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
  /** What the consumer wrote, in the template or in the `host` of a directive. */
  readonly authored: string | null;
  /** What the element says that the traits do not have to write again. */
  written: string | null;
  readonly reads: (() => AttributeValue)[];
  /** The hold on a name that other pieces of the library may also give the element. */
  claim: ReplacedAttributeClaim | undefined;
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
 * - The consumer writes an attribute in the template or in the `host` of a directive of their own. An
 *   empty `role` or `aria-*` counts as not written.
 * - Id lists such as `aria-describedby` hold the ids of the consumer and of every trait.
 * - An attribute contributed with {@link attr} keeps the value of the consumer, else takes the first
 *   trait that has one. An `aria-label` of the consumer also replaces an `aria-labelledby` of the
 *   traits, which would otherwise hide it.
 * - An attribute contributed with {@link state} belongs to the traits: it reflects behaviour, so a
 *   value of the consumer does not freeze it.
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
  readonly #isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly #isServerRendered: boolean;
  readonly #listener = (event: Event): void => {
    if (this.#listens) {
      if (event.type === 'focus') {
        this.#listenInside(event);
      }
      this.#dispatch(event, false);
    }
  };
  #listens: boolean | undefined;
  #inside: AbortController | undefined;
  #listeningSince = Infinity;
  #boundId: Signal<string> | undefined;

  constructor(readonly element: HTMLElement) {
    this.#isServerRendered = !this.#isBrowser || hasServerGenerated(element);
    this.#generatedId = writtenId() || inject(IdGenerator).next('for');
  }

  /** The element's id: the one written in the template, else a generated one. */
  get id(): string {
    return this.#boundId?.() ?? (this.element.id ||= this.#generatedId);
  }

  /**
   * Makes {@link id} follow an `[id]` input of the piece, and returns it as a signal for the piece to
   * bind on its host. While the input has no value, it is the id the element had.
   */
  followId(given: () => string | null | undefined): Signal<string> {
    const own = this.id;
    return (this.#boundId = computed(() => given() || own));
  }

  /** Gives the element this id unless it has one, so another piece can know it before it exists. */
  takeId(id: string): void {
    this.element.id ||= writtenId() || id;
  }

  /** Contributes a value the consumer can replace. Call it while the directive is constructed. */
  attr(name: string, read: () => AttributeValue): void {
    const found = this.#find(name, read, true);
    const named =
      name === 'aria-labelledby' && this.#find('aria-label', read, true).authored !== null;
    if (ID_LISTS.has(name) || (found.authored === null && !named)) {
      if ((typeof ngDevMode === 'undefined' || ngDevMode) && name === 'aria-labelledby') {
        const label = (): string | null => this.#attributes.get('aria-label')?.written ?? null;
        found.reads[0] = overBoundLabel(read, label);
      }
      this.#contribute(name, found);
    }
  }

  /** Contributes a value only traits decide. Call it while the directive is constructed. */
  state(name: string, read: () => AttributeValue): void {
    this.#contribute(name, this.#find(name, read));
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
    this.#contribute(name, this.#find(name, read), this.#shared);
  }

  /**
   * Handles an event on this element. A claimed `keydown` has its default action prevented. A `focus`
   * is also the one of what is inside the element, open shadow roots included.
   */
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

  /** Listens in each shadow root focus went into: what moves inside one is not heard out of it. */
  #listenInside(event: Event): void {
    for (const node of event.composedPath()) {
      if (node === this.element) {
        return;
      }
      if (node instanceof ShadowRoot) {
        this.#inside ??= new AbortController();
        const { signal } = this.#inside;
        node.addEventListener('focus', this.#listener, { capture: true, signal });
      }
    }
  }

  #startListening(): boolean {
    if (!this.#isBrowser) {
      return false;
    }
    this.#listeningSince = performance.now();
    inject(DestroyRef).onDestroy(() => {
      this.#listens = false;
      this.#inside?.abort();
    });
    return true;
  }

  #dispatch(event: Event, replaying: boolean): void {
    if (event.type === 'keydown' && isImeComposing(event as KeyboardEvent)) {
      return;
    }
    this.#handle(event, replaying);
    for (const outer of this.#outer.flatMap((hosts) => [...hosts()])) {
      if (composedContains(outer.element, this.element)) {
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

  /** The attribute before any trait writes it. The element is only read for what can matter. */
  #find(name: string, read: () => AttributeValue, replaceable = false): Attribute {
    const matters = replaceable || this.#isServerRendered || ID_LISTS.has(name);
    const value = matters ? this.element.getAttribute(name) : null;
    const generated = value !== null && isServerGenerated(this.element, name);
    const unset = value === '' && (name === 'role' || name.startsWith('aria-'));
    const authored = generated || unset ? null : value;
    const written = generated || (authored !== null && ID_LISTS.has(name)) ? value : null;
    return { authored, written, reads: [read], claim: undefined, warned: false };
  }

  #contribute(name: string, found: Attribute, attributes = this.#attributes): void {
    if (this.#attributes.size === 0 && attributes === this.#attributes) {
      effect(() => attributes.forEach((attribute, own) => this.#write(own, attribute)));
    }
    const known = attributes.get(name);
    if (known) {
      known.reads.push(...found.reads);
    } else {
      attributes.set(name, found);
      if (name === 'aria-labelledby') {
        const claim = claimReplacedAttribute(this.element, name, () => this.#resolve(name, found));
        found.claim = claim;
        inject(DestroyRef).onDestroy(() => claim.release());
      }
    }
  }

  #write(name: string, attribute: Attribute): void {
    const next = this.#resolve(name, attribute);
    const { authored, claim, written } = attribute;
    if (next === written) {
      return;
    }
    attribute.written = next;
    if (next === null && this.element.getAttribute(name) !== written) {
      return;
    }
    if (claim) {
      claim.write();
    } else if (next === null) {
      this.element.removeAttribute(name);
    } else {
      this.element.setAttribute(name, next);
      if (authored === null && !this.#isBrowser) {
        markServerGenerated(this.element, name);
      }
    }
  }

  #resolve(name: string, attribute: Attribute): string | null {
    if (ID_LISTS.has(name)) {
      const ids = [attribute.authored ?? '', ...contributed(attribute)].join(' ').split(/\s+/);
      return [...new Set(ids.filter(Boolean))].join(' ') || null;
    }
    if ((typeof ngDevMode === 'undefined' || ngDevMode) && attribute.reads.length > 1) {
      this.#warnOnConflict(name, attribute, contributed(attribute));
    }
    const first = attribute.reads.reduce<AttributeValue>((value, read) => value ?? read(), null);
    return first?.toString() ?? null;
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

/** `ids`, with a warning when they hide an `aria-label` bound in the template and not `written` here. */
function overBoundLabel(
  ids: () => AttributeValue,
  written: () => string | null,
): () => AttributeValue {
  const label = hostAriaLabel(written);
  return () => {
    const value = ids();
    if (value) {
      label();
    }
    return value;
  };
}

/** Whether the browser already moved focus for a key, or made it a `click` that is replayed too. */
const actedOn = ({ type, target, key }: Event & { readonly key?: string }): boolean =>
  type === 'keydown' &&
  (key === 'Tab' ||
    (key === 'Enter' && (target as Element).matches('button, a[href]')) ||
    (key === ' ' && (target as Element).matches('button')));

/** Gives a native button the type that does not submit a form. */
export function plainButton(self: Host): void {
  if (self.element.localName === 'button') {
    self.state('type', () => 'button');
  }
}

const writtenId = (): string | null => inject(new HostAttributeToken('id'), { optional: true });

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
