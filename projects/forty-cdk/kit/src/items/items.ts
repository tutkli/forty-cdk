import {
  computed,
  DestroyRef,
  inject,
  InjectionToken,
  linkedSignal,
  type Signal,
  signal,
  untracked,
} from '@angular/core';

import {
  Collection,
  composedContains,
  defaultCompareWith,
  isUnset,
  membership,
  registerHandle,
  SURFACE_SELECTOR,
  type Unset,
  unsetInput,
} from 'forty-cdk/core';

import { around, standingFor } from '../host/around';
import { host, type Host, plainButton } from '../host/host';

/**
 * One position of a list. `value` is unset until the element's binding is written.
 *
 * @experimental It can change in any version.
 */
export interface Entry<T> {
  /** The value, or the unset sentinel. */
  readonly value: T | Unset;
  /** Whether it can be used. */
  readonly disabled: boolean;
  /** What the element shows. */
  text(): string;
  /** What typing looks for. With several texts, any of them is found. */
  search(): string | readonly string[];
}

const FIELD = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
const TAB_REACHES = new WeakMap<Element, () => boolean>();

interface DataSource<T> {
  readonly isDisabled: (value: T) => boolean;
  readonly text: (value: T, at: number) => string;
  readonly search?: (value: T) => string | readonly string[];
}

/** The entry of a value of the data. It reads what it says when asked: a list can have thousands. */
class DataEntry<T> implements Entry<T> {
  constructor(
    readonly value: T,
    private readonly at: number,
    private readonly source: DataSource<T>,
  ) {}

  get disabled(): boolean {
    return this.source.isDisabled(this.value);
  }

  text(): string {
    return this.source.text(this.value, this.at);
  }

  search(): string | readonly string[] {
    return this.source.search?.(this.value) ?? this.text();
  }
}

interface Mounted<T> {
  readonly host: HTMLElement;
  readonly part: Host;
  readonly value: () => T | Unset;
  readonly disabled: () => boolean;
  readonly text: () => string;
  readonly search: () => string | readonly string[];
  readonly label: () => string | null;
}

/** An entry whose element is gone, with the label it gave its value. */
interface Remembered<T> extends Entry<T> {
  readonly label: string | null;
}

/** The mounted elements whose value is not in the data, at each side of it. */
interface Extras<T> {
  readonly before: readonly Mounted<T>[];
  readonly after: readonly Mounted<T>[];
}

const NO_EXTRAS: Extras<never> = { before: [], after: [] };

const areSame = <E>(a: readonly E[], b: readonly E[]): boolean =>
  a.length === b.length && a.every((each, index) => each === b[index]);

/** Where each value is. */
interface Positions {
  readonly exact: ReadonlyMap<unknown, number>;
  /** What the comparator finds for the values that are not in `exact`, or `-1`. */
  readonly alike: Map<unknown, Signal<number>>;
  /** Where the comparator found the last one, as the next one is usually beside it. */
  last: number;
}

/** How many items at each side of one that is gone are looked for with the comparator. */
const NEAR = 10;

/** The index closest to `from` that passes `test`, or `-1`. */
function closest(length: number, from: number, test: (index: number) => boolean): number {
  for (let step = 0; step < length; step++) {
    const found = [from + step, from - step].find((at) => at >= 0 && at < length && test(at));
    if (found !== undefined) {
      return found;
    }
  }
  return -1;
}

/** The last focused item, as its position in the list of ids at that moment. */
interface Cursor {
  readonly ids: readonly unknown[];
  readonly at: number;
  readonly held: boolean;
}

/**
 * What a list is made of, and how the user is in it.
 *
 * @experimental It can change in any version.
 */
export interface ItemsOptions<T> {
  /**
   * The data behind the list, of which any part can be mounted. Without it, the list is the mounted
   * elements in DOM order.
   */
  readonly from?: () => readonly T[] | undefined;
  /**
   * Whether an element whose value is not in {@link from} is an item too, such as an "Add new…" beside
   * the data. It goes before or after all of the data, as in the DOM, and stays mounted.
   */
  readonly extras?: boolean;
  /** Identity of a value. Default: the value itself. */
  readonly key?: (value: T) => unknown;
  /**
   * Whether two values with a different {@link key} are the same item, as after the data is loaded
   * again. Only asked about a value that is not found by its key.
   */
  readonly compareWith?: () => (a: T, b: T) => boolean;
  /** Whether one value of {@link from} is disabled. An extra says it itself. */
  readonly isDisabled?: (value: T) => boolean;
  /** The text of one value of {@link from}. */
  readonly text?: (value: T) => string;
  /** What typing looks for in one value of {@link from}, when it is not {@link text}: one or several. */
  readonly search?: (value: T) => string | readonly string[];
  /** Called to show the item at an index whose element is not mounted. */
  readonly scrollTo?: (index: number) => void;
  /**
   * Whether the elements unmounted now are only hidden, as in a popup that closes, so
   * {@link Items.known} keeps them.
   */
  readonly keep?: () => boolean;
  /** Whether {@link Items.known} keeps this value after its element unmounts, such as a selected one. */
  readonly remember?: (value: T) => boolean;
  /**
   * Whether the user is on the item the list is entered at before moving to any, as in a list that
   * is typed into.
   */
  readonly auto?: () => boolean;
  /** The user is on no item again whenever what this returns changes. */
  readonly resetOn?: () => unknown;
  /** Disables the whole list. */
  readonly disabled?: () => boolean;
  /** Whether `Tab` can reach the items. Not in a surface that focuses them itself. */
  readonly tabStop?: () => boolean;
  /**
   * The value `Tab` enters at, usually the selection. Without an enabled one, `Tab` enters at the
   * last focused item, else at the one beside where it was, else at the first enabled one. An item can
   * have `null` as its value: return the unset sentinel for none.
   */
  readonly start?: () => T | Unset | null | undefined;
  /**
   * Where the user goes when the item they are on leaves the list: to the enabled one before it, or
   * else after it, or to where the list is entered. Default `'beside'`.
   */
  readonly whenGone?: 'beside' | 'start';
}

/**
 * A list of values, where the user is in it, and the elements that show it.
 *
 * @experimental It can change in any version.
 */
export interface Items<T> {
  /** One for each value, in order. */
  readonly entries: Signal<readonly Entry<T>[]>;
  /** The entries, or the last ones there were when `keep` says they are only hidden. */
  readonly listed: Signal<readonly Entry<T>[]>;
  /** The {@link listed} ones, and those that `remember` keeps after leaving the list. */
  readonly known: Signal<readonly Entry<T>[]>;
  /** Whether the whole list is disabled. */
  readonly disabled: Signal<boolean>;
  /** Index the list is entered at, or `-1`. */
  readonly entry: Signal<number>;
  /**
   * The element that holds the list's tab stop, or would if it were enabled. When several
   * elements work the list, each of the others has one too, at the same value.
   */
  readonly entryHost: Signal<Host | undefined>;
  /** Index of the item that has focus, mounted or not, or `-1`. */
  readonly at: Signal<number>;
  /** Index of `value`, or `-1`. */
  indexOf(value: T | Unset | null | undefined): number;
  /** The element that shows the item at `index`, or `undefined` when none is mounted. */
  hostAt(index: number): Host | undefined;
  /** Id of the element that shows `value`, for relations such as `aria-controls`. */
  idOf(value: T | Unset | null | undefined): string | null;
  /**
   * Index of the innermost item that contains `target`, or `-1`. An item does not contain what is in
   * a surface written inside it. Give it the event rather than its target, which does not say what
   * is inside a shadow root.
   */
  indexAt(target: Event | EventTarget | null): number;
  /**
   * Index of the item a key pressed on `target`, an element or the event, is for, or `-1`. A key
   * pressed in a text field inside an item is for the field.
   */
  keyedAt(target: Event | EventTarget | null): number;
  /** Records that the item at `index` has focus, or that focus left the list. */
  focused(index: number | null): void;
  /** Scrolls the item at `index` into view. */
  reveal(index: number): void;
  /** Takes the user to the item at `index`, mounted or not: it gets focus and is shown. */
  goTo(index: number): void;
}

interface Mountable<T> extends Items<T> {
  /** The elements whose traits work the list. */
  readonly workers: Set<Host>;
  tabStop(): boolean;
  /**
   * Makes `element` keep DOM focus for the items while `when` says so. `null` ends it and forgets
   * the last one.
   */
  hold(element: HTMLElement | null, when?: () => boolean): void;
  mount(item: Mounted<T>): void;
  unmount(item: Mounted<T>): void;
  isDisabled(item: Pick<Mounted<T>, 'value' | 'disabled'>): boolean;
  /** The elements `Tab` enters the list at, disabled or not: one in each element that works it. */
  readonly stops: Signal<readonly Host[]>;
}

/**
 * Creates a list. Call it in an injection context.
 *
 * @experimental It can change in any version.
 */
export function items<T>(options: ItemsOptions<T> = {}): Items<T> {
  const { from, key, isDisabled, text = String, search, keep, compareWith } = options;
  const data = (): readonly T[] | undefined => from?.();
  const mounted = new Collection<Mounted<T>>();
  const keyOf = (value: T | Unset): unknown =>
    isUnset(value) || value === null || value === undefined || !key ? value : key(value);
  const disabled = computed(() => options.disabled?.() ?? false);
  const cursor = linkedSignal<unknown, Cursor | null>({
    source: () => options.resetOn?.(),
    computation: () => null,
  });
  const remembered = signal<readonly Remembered<T>[]>([]);
  const kept = signal<readonly Entry<T>[]>([]);

  const source: DataSource<T> = {
    isDisabled: (value) => disabled() || (isDisabled?.(value) ?? false),
    text: (value, at) => labelAt(at) ?? text(value),
    search,
  };
  const entryOf = (item: Mounted<T>): Entry<T> => ({
    value: item.value(),
    disabled: disabled() || item.disabled(),
    text: item.text,
    search: item.search,
  });
  const main = computed<readonly Entry<T>[]>(
    () =>
      data()?.map((value, at) => new DataEntry(value, at, source)) ?? mounted.items().map(entryOf),
  );
  const comparator = (): ((a: T, b: T) => boolean) | undefined => {
    const same = compareWith?.();
    return same === defaultCompareWith ? undefined : same;
  };
  const positions = computed<Positions>(() => {
    const exact = new Map<unknown, number>();
    main().forEach((entry, index) => {
      const id = keyOf(entry.value);
      if (!exact.has(id)) {
        exact.set(id, index);
      }
    });
    return { exact, alike: new Map(), last: 0 };
  });
  const find = (value: T, compares = true): number => {
    const known = positions();
    const id = keyOf(value);
    const at = known.exact.get(id);
    if (at !== undefined || !compares || id === null || id === undefined || !comparator()) {
      return at ?? -1;
    }
    let alike = known.alike.get(id);
    if (!alike) {
      alike = computed(() => {
        const listed = main();
        const same = comparator();
        const found = closest(listed.length, known.last, (index) => {
          const other = listed[index]!.value;
          return !isUnset(other) && !!same?.(other, value);
        });
        known.last = Math.max(found, 0);
        return found;
      });
      known.alike.set(id, alike);
    }
    return alike();
  };
  /**
   * While elements wait for their value it stays as it was. Values are written in order, so looking
   * from the last one reads each a constant number of times, not once for every element.
   */
  const extras = linkedSignal<readonly Mounted<T>[], Extras<T>>({
    source: () => (options.extras && data() ? mounted.items() : []),
    computation: (all, previous) => {
      const before: Mounted<T>[] = [];
      const after: Mounted<T>[] = [];
      let reached = false;
      for (let index = all.length - 1; index >= 0; index--) {
        const item = all[index]!;
        const value = item.value();
        if (isUnset(value)) {
          return previous?.value ?? NO_EXTRAS;
        }
        if (find(value) >= 0) {
          reached = true;
        } else {
          (reached ? before : after).unshift(item);
        }
      }
      return { before, after };
    },
    equal: (a, b) => areSame(a.before, b.before) && areSame(a.after, b.after),
  });
  const entries = computed<readonly Entry<T>[]>(() => {
    const { before, after } = extras();
    return before.length + after.length === 0
      ? main()
      : [...before.map(entryOf), ...main(), ...after.map(entryOf)];
  });
  const locate = (value: T, compares = true): number => {
    const { before, after } = extras();
    const at = find(value, compares);
    if (at >= 0) {
      return at + before.length;
    }
    const isIt = (item: Mounted<T>): boolean => {
      const other = item.value();
      return (
        !isUnset(other) &&
        (keyOf(other) === keyOf(value) || (compares && !!comparator()?.(other, value)))
      );
    };
    const first = before.findIndex(isIt);
    const last = first < 0 ? after.findIndex(isIt) : -1;
    return last < 0 ? first : before.length + main().length + last;
  };
  const places = computed(
    () => new Map(mounted.items().map((item, index) => [item.host as Element, index])),
  );
  const placeOf = (place: number | undefined): number => {
    const item = place === undefined ? undefined : mounted.items()[place];
    return !item ? -1 : data() ? indexOf(item.value()) : place!;
  };
  const parts = computed(() => {
    const { exact } = positions();
    const shown = new Map<number, Mounted<T>>();
    for (const item of mounted.items()) {
      const value = item.value();
      const index = indexOf(value);
      if (!shown.has(index) || exact.has(keyOf(value))) {
        shown.set(index, item);
      }
    }
    return shown;
  });
  const rememberedLabels = computed(
    () =>
      new Map(
        remembered()
          .filter(({ value, label }) => label !== null && options.remember?.(value as T))
          .map(({ value, label }) => [find(value as T), label]),
      ),
  );
  const labelAt = (at: number): string | null =>
    parts()
      .get(at + extras().before.length)
      ?.label() ??
    rememberedLabels().get(at) ??
    null;

  const placeIn = (path: Iterable<Element>, end: string, holding?: HTMLElement | null): number => {
    for (const element of path) {
      if (element === holding) {
        return at();
      }
      const place = places().get(element);
      if (place !== undefined || element.matches(end)) {
        return placeOf(place);
      }
    }
    return -1;
  };

  const hostAt = (index: number): Host | undefined =>
    index < 0 ? undefined : data() ? parts().get(index)?.part : mounted.items()[index]?.part;
  const ids = computed<readonly unknown[]>(() => {
    const { before, after } = extras();
    return !data()
      ? mounted.items().map((item) => item.part)
      : before.length + after.length === 0
        ? data()!
        : entries().map(({ value }) => value);
  });
  const positionOf = (id: unknown, compares?: boolean): number =>
    data()
      ? locate(id as T, compares)
      : (places().get((id as Host | null)?.element as Element) ?? -1);
  const indexOf = (value: T | Unset | null | undefined): number =>
    isUnset(value) ? -1 : locate(value as T);

  const isEnabled = (index: number): boolean => index >= 0 && !entries()[index]!.disabled;
  const beside = ({ ids: order, at }: Cursor): number => {
    const towards = (step: 1 | -1): number => {
      for (let index = at + step; index >= 0 && index < order.length; index += step) {
        const found = positionOf(order[index], Math.abs(index - at) <= NEAR);
        if (isEnabled(found)) {
          return found;
        }
      }
      return -1;
    };
    const before = towards(-1);
    return before >= 0 ? before : towards(1);
  };
  const held = computed(() => {
    const last = cursor();
    if (!last?.held) {
      return -1;
    }
    const current = positionOf(last.ids[last.at]);
    return current >= 0 || options.whenGone === 'start' ? current : beside(last);
  });
  const entryIndex = computed(() => {
    if (held() >= 0) {
      return held();
    }
    const start = options.start ? indexOf(options.start()) : -1;
    if (isEnabled(start)) {
      return start;
    }
    const at = cursor();
    if (at) {
      const current = positionOf(at.ids[at.at]);
      const near = isEnabled(current) ? current : beside(at);
      if (near >= 0) {
        return near;
      }
    }
    return entries().findIndex((entry) => !entry.disabled);
  });

  const entryHost = computed(() => hostAt(entryIndex()));
  const entryKey = computed(() => {
    const entry = entries()[entryIndex()];
    return entry ? keyOf(entry.value) : unsetInput<T>();
  });
  const workerOf = ({ element }: Host): Host | undefined =>
    [...list.workers].find(
      (worker) => worker.element !== element && composedContains(worker.element, element),
    );
  const stops = computed<readonly Host[]>(
    () => {
      const entry = entryHost();
      if (!entry || list.workers.size < 2 || isUnset(entryKey())) {
        return entry ? [entry] : [];
      }
      const found = new Map([[workerOf(entry), entry]]);
      for (const { part, value } of mounted.items()) {
        const area = keyOf(value()) === entryKey() ? workerOf(part) : undefined;
        if (area && !found.has(area)) {
          found.set(area, part);
        }
      }
      return [...found.values()];
    },
    { equal: areSame },
  );

  const at = computed(() => (held() < 0 && options.auto?.() ? entryIndex() : held()));
  let holder: HTMLElement | null = null;
  let holds = (): boolean => true;
  let leaving = false;
  let mountedCount = 0;
  const freeze = (entry: Entry<T>): Entry<T> => {
    const shown = entry.text();
    const typed = entry.search();
    const { value, disabled } = entry;
    return { value, disabled, text: () => shown, search: () => typed };
  };
  const isAmong = (all: readonly Entry<T>[]): ((entry: Entry<T>) => boolean) => {
    const values = all.map(({ value }) => value).filter((value): value is T => !isUnset(value));
    const has = membership(values, compareWith?.() ?? defaultCompareWith);
    return ({ value }) => !isUnset(value) && has(value);
  };
  const recall = (leaving: readonly Mounted<T>[]): void => {
    const gone = leaving.flatMap((item): Remembered<T>[] => {
      const value = item.value();
      return isUnset(value) || !options.remember?.(value)
        ? []
        : [{ ...freeze({ ...entryOf(item), disabled: false }), label: item.label() }];
    });
    if (gone.length > 0) {
      const isAgain = isAmong(gone);
      remembered.update((all) => [...all.filter((old) => !isAgain(old)), ...gone]);
    }
  };

  const listed = computed(() => (entries().length > 0 ? entries() : kept()));

  const list: Mountable<T> = {
    workers: new Set(),
    tabStop: options.tabStop ?? (() => true),
    mount: (item) => {
      mountedCount++;
      mounted.register(item);
    },
    unmount: (item) => {
      if (keep?.() && !leaving) {
        leaving = true;
        kept.set(untracked(entries).map(freeze));
        untracked(() => recall(mounted.items()));
      } else if (!keep?.()) {
        untracked(() => recall([item]));
      }
      mounted.unregister(item);
      mountedCount--;
      leaving &&= mountedCount > 0;
    },
    isDisabled: (item) =>
      data()
        ? (entries()[indexOf(item.value())]?.disabled ?? false)
        : disabled() || item.disabled(),
    entries,
    listed,
    known: computed(() => {
      const gone = remembered().filter(({ value }) => options.remember?.(value as T));
      if (gone.length === 0) {
        return listed();
      }
      const isListed = isAmong(listed());
      return [...listed(), ...gone.filter((entry) => !isListed(entry))];
    }),
    disabled,
    at,
    entry: entryIndex,
    stops,
    entryHost,
    indexOf,
    hostAt,
    idOf: (value) => hostAt(indexOf(value))?.id ?? null,
    indexAt: (target) => placeIn(around(target), SURFACE_SELECTOR),
    keyedAt: (target) => placeIn(standingFor(target), FIELD, holder),
    hold: (element, when = () => true) => {
      holder = element;
      holds = when;
      if (!element) {
        cursor.set(null);
      }
    },
    focused: (index) =>
      cursor.update((at) =>
        index === null ? at && { ...at, held: false } : { ids: ids(), at: index, held: true },
      ),
    reveal: (index) => {
      const part = hostAt(index);
      if (part) {
        part.element.scrollIntoView?.({ block: 'nearest' });
      } else if (index >= 0) {
        options.scrollTo?.(index - extras().before.length);
      }
    },
    goTo: (index) => {
      if (holder && holds()) {
        list.focused(index);
      } else {
        hostAt(index)?.element.focus();
      }
      list.reveal(index);
    },
  };
  return list;
}

/**
 * What an element says of itself to its list.
 *
 * @experimental It can change in any version.
 */
export interface ItemOptions<T> {
  /**
   * This item's value, for a list that selects or pairs by value. Return the unset sentinel until
   * its binding is written.
   */
  readonly value?: () => T | Unset;
  /** Whether this item is disabled. */
  readonly disabled?: () => boolean;
  /** What the element shows, for a list that is searched or shown elsewhere. */
  readonly text?: () => string;
  /** What typing looks for, when it is not {@link text}: one text or several. */
  readonly search?: () => string | readonly string[];
  /**
   * The text it gives its value instead of the one the list has for it, or `null` for none. It stays
   * after the element unmounts while the list remembers the value.
   */
  readonly label?: () => string | null;
}

/**
 * Joins `list` without taking part in its tab stop, for an element that pairs with a value.
 *
 * @experimental It can change in any version.
 */
export function member<T>(list: Items<T>, options: ItemOptions<T> = {}): void {
  join(host(), list, options);
}

function join<T>(self: Host, list: Items<T>, options: ItemOptions<T>): Mounted<T> {
  const { value = unsetInput<T>, disabled = () => false, text = () => '' } = options;
  void self.id;
  self.passTo(() => (list as Mountable<T>).workers);
  const joined: Mounted<T> = {
    host: self.element,
    part: self,
    value,
    disabled,
    text,
    search: () => options.search?.() || text(),
    label: () => options.label?.() ?? null,
  };
  const { mount, unmount } = list as Mountable<T>;
  registerHandle(joined, mount, unmount);
  return joined;
}

/**
 * The {@link Host} of the element, for a trait that works `list` from it: what the user does on an
 * item is handled there, before the listeners of the consumer.
 */
export function worker<T>(list: Items<T>): Host {
  const self = host();
  const { workers } = list as Mountable<T>;
  workers.add(self);
  inject(DestroyRef).onDestroy(() => workers.delete(self));
  return self;
}

/**
 * Returns whether a key heard on the element is for `list`: one pressed on an item or on the element
 * itself. A control of the consumer beside the items keeps its keys. An element that works the list
 * from outside it, such as a trigger, also counts what its open shadow root has, fields aside.
 *
 * Internal kit tier — exported from `forty-cdk/kit` for the library's own entry points, with no
 * semver guarantee.
 *
 * @experimental It can change in any version.
 */
export function keysOf<T>(list: () => Items<T>): (event: KeyboardEvent) => boolean {
  const self = host();
  return (event) => {
    const [target, ...hosts] = standingFor(event);
    return (
      list().keyedAt(event) >= 0 ||
      target === self.element ||
      (hosts.includes(self.element) &&
        !target!.matches(FIELD) &&
        !(list() as Mountable<T>).workers.has(self))
    );
  };
}

/** Index of the enabled item of `list` that `event` lands on, or `-1`. */
export function enabledAt<T>(list: Items<T>, event: Event): number {
  const index = list.indexAt(event);
  return list.entries()[index]?.disabled === false ? index : -1;
}

/** Whether `Tab` does not stop at `element` because its list moves through its items by itself. */
export function skippedByTab(element: Element | null): boolean {
  return !!element && TAB_REACHES.get(element)?.() === false;
}

/**
 * Lets the traits that work `list` handle here the clicks and keys that land on the element, or only
 * the events in `types`.
 *
 * Internal kit tier — exported from `forty-cdk/kit` for the library's own entry points, with no
 * semver guarantee.
 *
 * @experimental It can change in any version.
 */
export function passTo<T>(
  list: Items<T>,
  types?: readonly ('click' | 'keydown' | 'keyup')[],
): void {
  host().passTo(() => (list as Mountable<T>).workers, types);
}

/** Makes the element keep DOM focus for the items of `list` while `when` says so. */
export function holdFocus<T>(list: Items<T>, when?: () => boolean): void {
  (list as Mountable<T>).hold(host().element, when);
  inject(DestroyRef).onDestroy(() => (list as Mountable<T>).hold(null));
}

/**
 * Makes the element an item of `list`: it joins the list and reflects its tab stop and state. When
 * several elements work the list, such as one for wide windows and one for narrow ones, each has a
 * tab stop at the same value.
 *
 * @experimental It can change in any version.
 */
export function item<T>(list: Items<T>, options: ItemOptions<T> = {}): void {
  const self = host();
  const joined = join(self, list, options);
  const isDisabled = computed(() => (list as Mountable<T>).isDisabled(joined));
  plainButton(self);
  self.state('aria-disabled', () => isDisabled() || null);
  const { tabStop, stops } = list as Mountable<T>;
  TAB_REACHES.set(self.element, tabStop);
  self.shared('tabindex', () => (tabStop() && stops().includes(self) && !isDisabled() ? 0 : -1));
}

/**
 * A list whose tab stop the items of the lists inside it share, such as a toolbar around a group of
 * toggles. An inner piece joins its own list with {@link member} and this one with {@link item}.
 *
 * Internal kit tier — exported from `forty-cdk/kit` for the library's own entry points, with no
 * semver guarantee.
 *
 * @experimental It can change in any version.
 */
export const OUTER_ITEMS = new InjectionToken<Items<never>>('OUTER_ITEMS');
