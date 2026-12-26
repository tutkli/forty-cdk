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
  isUnset,
  registerHandle,
  SURFACE_SELECTOR,
  type Unset,
  unsetInput,
} from 'forty-cdk/core';

import { host, type Host } from '../host/host';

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
  /** What typing looks for. */
  search(): string;
}

interface DataSource<T> {
  readonly isDisabled: (value: T) => boolean;
  readonly text: (value: T) => string;
  readonly search: (value: T) => string;
}

/** The entry of a value of the data. It reads what it says when asked: a list can have thousands. */
class DataEntry<T> implements Entry<T> {
  constructor(
    readonly value: T,
    private readonly source: DataSource<T>,
  ) {}

  get disabled(): boolean {
    return this.source.isDisabled(this.value);
  }

  text(): string {
    return this.source.text(this.value);
  }

  search(): string {
    return this.source.search(this.value);
  }
}

interface Mounted<T> {
  readonly host: HTMLElement;
  readonly part: Host;
  readonly value: () => T | Unset;
  readonly disabled: () => boolean;
  readonly text: () => string;
  readonly search: () => string;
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
  /** Identity of a value. Default: the value itself. */
  readonly key?: (value: T) => unknown;
  /** Whether one value of {@link from} is disabled. */
  readonly isDisabled?: (value: T) => boolean;
  /** The text of one value of {@link from}. */
  readonly text?: (value: T) => string;
  /** What typing looks for in one value of {@link from}, when it is not {@link text}. */
  readonly search?: (value: T) => string;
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
   * last focused item, else at the one beside where it was, else at the first enabled one.
   */
  readonly start?: () => T | null | undefined;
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
  readonly known: Signal<readonly Entry<T>[]>;
  /** Whether the whole list is disabled. */
  readonly disabled: Signal<boolean>;
  /** Index the list is entered at, or `-1`. */
  readonly entry: Signal<number>;
  /** The element that holds the list's tab stop, or would if it were enabled. */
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
   * a surface written inside it.
   */
  indexAt(target: EventTarget | null): number;
  /** Index of the item a key pressed on `target` is for, or `-1`. */
  keyedAt(target: EventTarget | null): number;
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
}

/**
 * Creates a list. Call it in an injection context.
 *
 * @experimental It can change in any version.
 */
export function items<T>(options: ItemsOptions<T> = {}): Items<T> {
  const { from, key, isDisabled, text = String, search = text, keep } = options;
  const data = (): readonly T[] | undefined => from?.();
  const mounted = new Collection<Mounted<T>>();
  const keyOf = (value: T | Unset): unknown => (isUnset(value) || !key ? value : key(value));
  const disabled = computed(() => options.disabled?.() ?? false);
  const cursor = linkedSignal<unknown, Cursor | null>({
    source: () => options.resetOn?.(),
    computation: () => null,
  });
  const remembered = signal<readonly Entry<T>[]>([]);
  const kept = signal<readonly Entry<T>[]>([]);

  const source: DataSource<T> = {
    isDisabled: (value) => disabled() || (isDisabled?.(value) ?? false),
    text,
    search,
  };
  const entries = computed<readonly Entry<T>[]>(
    () =>
      data()?.map((value) => new DataEntry(value, source)) ??
      mounted.items().map((item) => ({
        value: item.value(),
        disabled: disabled() || item.disabled(),
        text: item.text,
        search: item.search,
      })),
  );
  const positions = computed(() => {
    const found = new Map<unknown, number>();
    entries().forEach((entry, index) => {
      const id = keyOf(entry.value);
      if (!found.has(id)) {
        found.set(id, index);
      }
    });
    return found;
  });
  const places = computed(
    () => new Map(mounted.items().map((item, index) => [item.host as Element, index])),
  );
  const placeOf = (place: number | undefined): number => {
    const item = place === undefined ? undefined : mounted.items()[place];
    return !item ? -1 : data() ? indexOf(item.value()) : place!;
  };
  const parts = computed(
    () => new Map(mounted.items().map((item) => [keyOf(item.value()), item.part])),
  );

  const hostAt = (index: number): Host | undefined => {
    if (index < 0) {
      return undefined;
    }
    if (!data()) {
      return mounted.items()[index]?.part;
    }
    const entry = entries()[index];
    return entry && parts().get(keyOf(entry.value));
  };
  const ids = computed<readonly unknown[]>(() =>
    data()
      ? entries().map((entry) => keyOf(entry.value))
      : mounted.items().map((item) => item.part),
  );
  const positionOf = (id: unknown): number =>
    data()
      ? (positions().get(id) ?? -1)
      : mounted.items().findIndex((candidate) => candidate.part === id);
  const indexOf = (value: T | Unset | null | undefined): number =>
    value === null || value === undefined || isUnset(value)
      ? -1
      : (positions().get(keyOf(value)) ?? -1);

  const isEnabled = (index: number): boolean => index >= 0 && !entries()[index]!.disabled;
  const beside = ({ ids: order, at }: Cursor): number => {
    const before = order.slice(0, at).reverse();
    return [...before, ...order.slice(at + 1)].map(positionOf).find(isEnabled) ?? -1;
  };
  const entryIndex = computed(() => {
    const at = cursor();
    const current = at ? positionOf(at.ids[at.at]) : -1;
    if (at?.held && current >= 0) {
      return current;
    }
    const start = indexOf(options.start?.());
    if (isEnabled(start)) {
      return start;
    }
    if (at) {
      const near = isEnabled(current) ? current : beside(at);
      if (near >= 0) {
        return near;
      }
    }
    return entries().findIndex((entry) => !entry.disabled);
  });

  const at = computed(() => {
    const last = cursor();
    const current = last?.held ? positionOf(last.ids[last.at]) : -1;
    return current < 0 && options.auto?.() ? entryIndex() : current;
  });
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
      }
      const value = untracked(item.value);
      if (!isUnset(value) && untracked(() => options.remember?.(value))) {
        const entry = freeze({ value, disabled: false, text: item.text, search: item.search });
        remembered.update((all) => [...all.filter((old) => old.value !== value), entry]);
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
    known: computed(() => {
      const listed = entries().length > 0 ? entries() : kept();
      const gone = remembered().filter(({ value }) => options.remember?.(value as T));
      return gone.length > 0 ? [...listed, ...gone] : listed;
    }),
    disabled,
    at,
    entry: entryIndex,
    entryHost: computed(() => hostAt(entryIndex())),
    indexOf,
    hostAt,
    idOf: (value) => hostAt(indexOf(value))?.id ?? null,
    indexAt: (target) => {
      let element = target as Element | null;
      while (element && !places().has(element)) {
        element = element.matches(SURFACE_SELECTOR) ? null : element.parentElement;
      }
      return placeOf(places().get(element!));
    },
    keyedAt: (target) =>
      holder && holder === target ? at() : placeOf(places().get(target as Element)),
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
        options.scrollTo?.(index);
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
  /** What typing looks for, when it is not {@link text}. */
  readonly search?: () => string;
}

/**
 * Joins `list` without taking part in its tab stop, for an element that pairs with a value.
 *
 * @experimental It can change in any version.
 */
export function member<T>(list: Items<T>, options: ItemOptions<T> = {}): void {
  const { value = unsetInput<T>, disabled = () => false, text = () => '' } = options;
  const self = host();
  void self.id;
  passTo(list);
  registerHandle<Mounted<T>>(
    {
      host: self.element,
      part: self,
      value,
      disabled,
      text,
      search: () => options.search?.() || text(),
    },
    (item) => (list as Mountable<T>).mount(item),
    (item) => (list as Mountable<T>).unmount(item),
  );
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
 * Makes the element an item of `list`: it joins the list and reflects its tab stop and state.
 *
 * @experimental It can change in any version.
 */
export function item<T>(list: Items<T>, options: ItemOptions<T> = {}): void {
  const self = host();
  const { value = unsetInput<T>, disabled = () => false } = options;
  const isDisabled = computed(() => (list as Mountable<T>).isDisabled({ value, disabled }));
  if (self.element.localName === 'button') {
    self.state('type', () => 'button');
  }
  self.state('aria-disabled', () => isDisabled() || null);
  const { tabStop } = list as Mountable<T>;
  self.shared('tabindex', () => (tabStop() && list.entryHost() === self && !isDisabled() ? 0 : -1));
  member(list, options);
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
