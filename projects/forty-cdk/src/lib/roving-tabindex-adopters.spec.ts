import { entryPointOf, PUBLISHED_CODE, SPEC_CODE } from '../test-utils/source-scan';

/**
 * Meta-guard: every group that owns a roving-tabindex keyboard model is covered
 * by an adopter of the shared roving-tabindex contract, and every claim names a
 * tracker that still exists.
 *
 * Derived from source rather than declared, for the reason its five siblings
 * were written: a missing adopter is *invisible* otherwise. The suite reports N
 * green primitives whether the roster lists N or N + 1 — and this was the last
 * roster in the library read out of a file header by hand
 * ([#1658](https://github.com/tutkli/forty-cdk/issues/1658)).
 *
 * **The family is "this root constructs a `RovingTabindex`."** Picking that
 * property is the whole of the design here, because the obvious alternative is
 * wrong by an order of magnitude: `'[attr.tabindex]'` appears in thirty-six
 * library files today and the overwhelming majority (`switch`, `checkbox`,
 * `slider-thumb`, `pane-resizer`, `button`, …) are not roving groups at all —
 * one tab stop shared between siblings is not something a `tabindex` binding can
 * express. The tracker *is* that shared tab stop, so constructing one is the
 * property, and `core/roving-tabindex` is its single definition.
 *
 * Three things about the pairing:
 *
 *   - **A claim pairs `(root, spec)` with the `<file>::<member>` trackers its
 *     mount drives**, and the per-spec call count is what keeps it finer than an
 *     entry point — the lesson [#1645](https://github.com/tutkli/forty-cdk/issues/1645)
 *     paid for. Two trackers in one file is not hypothetical:
 *     `core/datetime/range-field-composer` builds one per endpoint, so keying on
 *     the file alone would let either cover for the other.
 *   - **`[forRadioGroup]` and `[forCarousel]` are *declared* members, not
 *     derived ones**, and they are the reason this roster could not simply be
 *     scanned into existence. Each owns a roving-tabindex model and adopts the
 *     contract in full, yet constructs no tracker: selection follows focus, so
 *     the group's Tab entry point is its checked radio or its current dot and
 *     there is no user-driven roving pointer that could diverge from it. A
 *     tracker constructed there would be either redundant (the arrow path
 *     already moves the selection) or wrong: under RadioGroup's `readonly`,
 *     arrows move focus without selecting, and the checked radio must stay the
 *     entry point, while the carousel's current slide also moves through prev /
 *     next, autoplay and drag, which never focus a dot
 *     ([#2213](https://github.com/tutkli/forty-cdk/issues/2213)). What the
 *     asymmetry cost — a second implementation of the ladder — is paid off
 *     instead by `selectionTabStop`, the shared rungs `rovingTabStop` delegates
 *     to, and the declared-member case below checks that each still resolves
 *     through it.
 *   - **Comments are stripped before the scan.** `core/roving-tabindex`
 *     documents `new RovingTabindex()` as the way to build one, in a JSDoc line
 *     a bare scan reads as a fifteenth construction. Same anchoring failure the
 *     marker rules hit in [#1606](https://github.com/tutkli/forty-cdk/issues/1606)
 *     / #1609: prose about a symbol is not a use of it.
 *
 * **Menu is outside the family by construction, with no exclusion to maintain.**
 * `[forMenuItem]` carries a *static* `tabindex="-1"` and the shared menu overlay
 * moves focus imperatively, so no menu file constructs a tracker and the scan
 * never puts it on the flank — the ContextMenu shape from the `aria-haspopup`
 * roster, and strictly better than the exclusion string the contract's header
 * used to carry, which is the form that goes stale while still reading
 * plausibly. Drag-drop's header exclusion was exactly that: it described the
 * *lifted* state (Arrow moves the item, no Home / End), and an **idle**
 * `[forDraggable]` resolves `resolveListNavigation` into a plain focus move with
 * Home / End and disabled skipping. The contract never lifts, so drag-drop is an
 * adopter and its own spec had already hand-written five of the contract's cases.
 *
 * The first three cases are liveness probes over the extraction: a mis-typed
 * glob returns an empty record, a renamed class reports zero constructions, and
 * a construction written in a shape the extractor cannot key would vanish from
 * the roster instead of failing it.
 *
 * **The same roster owns the two relocation rules of
 * [#2140](https://github.com/tutkli/forty-cdk/issues/2140).** Every item piece
 * of an adopter routes its list-navigation keys through
 * `navigateFromRovingItem`, which gates on the group alone, and every claim
 * mounts the contract's in-place disable so that gate is exercised per
 * primitive. An item piece that also runs typeahead routes a disabled item's
 * keys through `handleDisabledRovingItemKey`, so typeahead survives the disable
 * too ([#2719](https://github.com/tutkli/forty-cdk/issues/2719)).
 *
 * **DOM focus follows an item that leaves while it is focused, in every group
 * whose items can unmount** (#2719 revisiting #2140). Every tracker built over
 * an items producer re-seeds to the nearest survivor and pairs with
 * `injectRovingFocusRestore`, a grid through the two-axis re-seed
 * `GRID_RESEEDS` names (#2820), and each declared member pairs with it through
 * the owner its selection resolves.
 *
 * **It also owns the removal rule of [#2239](https://github.com/tutkli/forty-cdk/issues/2239),
 * and that one has no exclusion.** An item leaving while it holds the tab stop
 * must leave exactly one tab stop among the survivors, whatever the group's
 * keyboard model, so every tracker, excluded ones included, runs
 * `assertRovingRemovalContract` from the spec that claims or excludes it. Every
 * caller of `injectRovingFocusRestore` also runs its focus-restore rung: focus
 * follows a removal only from an element that held it.
 */
/**
 * The keyboard model an excluded tracker owns instead of the contract's. Each
 * value is falsified by its own conditions in the last case — never by a note
 * that its subject still exists, which is the weaker half a stale exclusion
 * keeps passing on.
 */
type ExcludedKeyboardModel = 'grid' | 'segment-strip';

interface RovingTabindexAdopter {
  /**
   * The root the claim is stated over, as its selector. Checked against source,
   * so a renamed root cannot leave a claim pointing at nothing.
   */
  readonly root: string;
  /**
   * The spec making the claim. It must hold one `assertRovingTabindexContract`
   * call per claim naming it.
   */
  readonly spec: string;
  /**
   * The `<source file>::<member>` trackers this claim's mount drives. Empty for
   * a **declared** member, which owns the model and constructs none — see
   * `handWrittenLadder`.
   */
  readonly trackers: readonly string[];
  /**
   * For a declared member only: the source file resolving the tab stop without a
   * tracker. It must still route through the shared `selectionTabStop` ladder and
   * still read its root's tab-stop read-backs, and its entry point must still
   * construct no tracker — otherwise the claim belongs on the derived side.
   */
  readonly handWrittenLadder?: string;
  readonly readBacks?: readonly string[];
}

const ADOPTERS: readonly RovingTabindexAdopter[] = [
  {
    root: '[forListbox]',
    spec: 'listbox/src/listbox.spec.ts',
    trackers: ['listbox/src/listbox.ts::roving'],
  },
  {
    root: '[forMenubar]',
    spec: 'menubar/src/menubar.spec.ts',
    trackers: ['menubar/src/menubar.ts::roving'],
  },
  {
    root: '[forStepper]',
    spec: 'stepper/src/stepper.spec.ts',
    trackers: ['stepper/src/stepper.ts::roving'],
  },
  {
    root: '[forTabs]',
    spec: 'tabs/src/tabs.spec.ts',
    trackers: ['tabs/src/tabs.ts::roving'],
  },
  {
    root: '[forToggleGroup]',
    spec: 'toggle/src/toggle-group.spec.ts',
    trackers: ['toggle/src/toggle-group.ts::roving'],
  },
  {
    root: '[forToolbar]',
    spec: 'toolbar/src/toolbar.spec.ts',
    trackers: ['toolbar/src/toolbar.ts::roving'],
  },
  {
    root: '[forTree]',
    spec: 'tree/src/tree.spec.ts',
    trackers: ['tree/src/tree.ts::roving'],
  },
  {
    root: '[forDropList]',
    spec: 'drag-drop/src/drag-drop.spec.ts',
    trackers: ['drag-drop/src/drop-list.ts::roving'],
  },
  {
    root: '[forRadioGroup]',
    spec: 'radio-group/src/radio-group.spec.ts',
    trackers: [],
    handWrittenLadder: 'radio-group/src/radio.ts',
    readBacks: ['hasSelectedRadio()', 'isFirstEnabledRadio(', 'yieldsTabStop()'],
  },
  {
    root: '[forCarousel]',
    spec: 'carousel/src/carousel.spec.ts',
    trackers: [],
    handWrittenLadder: 'carousel/src/carousel-indicator.ts',
    readBacks: ['hasCurrentIndicator()', 'isFirstEnabledIndicator(', 'yieldsTabStop()'],
  },
];

/**
 * Trackers whose group deliberately adopts nothing, with the keyboard model it
 * owns instead. Both models diverge from the contract on the same rung — its
 * `Home` / `End` cases assert a jump to the ends of *the collection*, which is
 * the assertion a second axis or a spinbutton value range makes false.
 */
const EXCLUSIONS: readonly {
  readonly tracker: string;
  /** The spec running the removal rung against this tracker. */
  readonly spec: string;
  readonly keyboardModel: ExcludedKeyboardModel;
  readonly reason: string;
}[] = [
  {
    tracker: 'table/src/table.ts::#roving',
    spec: 'table/src/table.spec.ts',
    keyboardModel: 'grid',
    reason:
      "[forTable]'s tracker roves a 2D grid over the composite header + body cells, so its cell keydown resolves through `resolveGridNavigation`: plain Home / End address the current *row* (`first-in-row` / `last-in-row`) and only Ctrl+Home / Ctrl+End reach the ends of the collection, which is what the contract's two jump cases assert",
  },
  {
    tracker: 'date-field/src/date-field.ts::roving',
    spec: 'date-field/src/date-field.spec.ts',
    keyboardModel: 'segment-strip',
    reason:
      "[forDateField]'s tracker roves a strip of `role=\"spinbutton\"` segments, whose APG keyboard map spends Home / End on the segment's own value bounds rather than on a focus move, and which carries neither a per-item disabled state nor a selection for the contract's remaining rungs",
  },
  {
    tracker: 'time-field/src/time-field.ts::roving',
    spec: 'time-field/src/time-field.spec.ts',
    keyboardModel: 'segment-strip',
    reason: "[forTimeField]'s tracker is the same spinbutton segment strip as [forDateField]'s",
  },
  {
    tracker: 'core/src/datetime/range-field-composer.ts::startRoving',
    spec: 'time-field/src/time-range-field.spec.ts',
    keyboardModel: 'segment-strip',
    reason:
      "`RangeFieldComposer` builds one tracker per endpoint of the four range fields, each roving the same spinbutton segment strip as the single fields'",
  },
  {
    tracker: 'core/src/datetime/range-field-composer.ts::endRoving',
    spec: 'time-field/src/time-range-field.spec.ts',
    keyboardModel: 'segment-strip',
    reason: "the end endpoint's half of `RangeFieldComposer`'s pair",
  },
];

/** The shared item-navigation gate every item piece of an adopter calls. */
const ITEM_NAVIGATION = 'navigateFromRovingItem(';

/**
 * The shared key handler for an item disabled while it holds focus, which every
 * item piece running typeahead calls so typeahead survives the disable too.
 */
const DISABLED_ITEM_KEYS = 'handleDisabledRovingItemKey(';

/** A call running a group's typeahead from one of its item pieces. */
const TYPEAHEAD_CALL = /\.handle(?:Trigger)?Typeahead\(/;

/**
 * The contract mounts every claim supplies: the in-place disable rung, and the
 * disabled-edge mounts the Home / End skip rungs press against.
 */
const PER_CLAIM_MOUNTS = [
  'mountWithInPlaceDisable:',
  'mountWithDisabledFirst:',
  'mountWithDisabledLast:',
] as const;

/** The focus follower every root owning an items producer pairs with. */
const FOCUS_RESTORE = 'injectRovingFocusRestore(';

/**
 * Trackers whose survivor is re-seeded by a two-axis rule of their own rather
 * than by `fallback: 'nearest'`, with the call resolving it. The one-axis
 * re-seed over a grid's flattened cells answers a removed row with the last
 * cell of the previous row, where the nearest survivor is the same column in
 * an adjacent row ([#2820](https://github.com/tutkli/forty-cdk/issues/2820)).
 */
const GRID_RESEEDS: readonly { readonly tracker: string; readonly reseed: string }[] = [
  { tracker: 'table/src/table.ts::#roving', reseed: 'this.#cellNear(' },
];

/** The contract mount every tracker supplies for the removal rung. */
const REMOVAL = 'mountWithRemoval:';

/** The contract mount every caller of the focus follower supplies. */
const FOCUS_RESTORE_MOUNT = 'mountWithFocusRestore:';

/** The shared ladder a declared member must still resolve its tab stop through. */
const SHARED_LADDER = 'selectionTabStop(';

/**
 * The shared ladder an item piece of a tracker resolves its tab stop through.
 * A root may read the tracker itself, since the yield to a focused disabled
 * item lives in the tracker's own reads.
 */
const ROVING_LADDER = 'rovingTabStop(';

/** The source declaring the grid resolver whose Home / End are row-scoped. */
const KEYBOARD_NAVIGATION = 'core/src/keyboard-navigation/keyboard-navigation.ts';

/** The source declaring the spinbutton segment whose Home / End are value bounds. */
const SEGMENT_DIRECTIVE = 'core/src/datetime/segment-directive.ts';

const sourceOf = (path: string): string => PUBLISHED_CODE.get(path) ?? '';

interface TrackerSite {
  /** `<source file>::<member>`. */
  readonly id: string;
  /**
   * Whether the tracker was handed an items producer. Without one it is a
   * pass-through of the raw pointer, so the group has no per-item disabled state
   * and no selection to reconcile against — half of what the contract asserts.
   */
  readonly hasItemsProducer: boolean;
}

/**
 * Every construction of the roving tracker, keyed by the member it is assigned
 * to so two in one file stay distinguishable.
 */
function trackerSites(): TrackerSite[] {
  const sites: TrackerSite[] = [];
  for (const [path, source] of PUBLISHED_CODE) {
    const pattern = /(?:readonly\s+)?(#?[A-Za-z_$][\w$]*)\s*=\s*new RovingTabindex\((\)?)/g;
    for (const match of source.matchAll(pattern)) {
      sites.push({ id: `${path}::${match[1]!}`, hasItemsProducer: match[2] !== ')' });
    }
  }
  return sites;
}

/** How many times library source constructs the tracker, in any shape. */
function totalConstructions(): number {
  return [...PUBLISHED_CODE.values()].reduce(
    (total, source) => total + (source.match(/new RovingTabindex\(/g) ?? []).length,
    0,
  );
}

/** Spec path → how many times it calls the contract. */
function contractCalls(): Map<string, number> {
  const calls = new Map<string, number>();
  for (const [path, source] of SPEC_CODE) {
    const count = (source.match(/assertRovingTabindexContract\(/g) ?? []).length;
    if (count > 0) {
      calls.set(path, count);
    }
  }
  return calls;
}

const declaredSelectors = (): Set<string> => {
  const selectors = new Set<string>();
  for (const [, source] of PUBLISHED_CODE) {
    for (const match of source.matchAll(/selector:\s*'([^']+)'/g)) {
      selectors.add(match[1]!);
    }
  }
  return selectors;
};

const claimedTrackers = new Set(ADOPTERS.flatMap((adopter) => adopter.trackers));
const excludedTrackers = new Set(EXCLUSIONS.map((exclusion) => exclusion.tracker));
const claimsPerSpec = new Map<string, number>();
for (const adopter of ADOPTERS) {
  claimsPerSpec.set(adopter.spec, (claimsPerSpec.get(adopter.spec) ?? 0) + 1);
}
const sorted = (values: Iterable<string>): string[] => [...values].sort();
const occurrences = (spec: string, token: string): number =>
  (SPEC_CODE.get(spec) ?? '').split(token).length - 1;

describe('roving-tabindex contract adoption (meta-guard)', () => {
  it('finds the library sources through the glob', () => {
    expect(PUBLISHED_CODE.size).toBeGreaterThan(100);
  });

  it('finds every construction of the roving tracker', () => {
    expect(trackerSites().length).toBeGreaterThanOrEqual(13);
  });

  it('keys every construction it finds, so none can vanish from the roster', () => {
    expect(trackerSites().length).toBe(totalConstructions());
  });

  it('has an adopter or an exclusion for every tracker', () => {
    const uncovered = trackerSites()
      .map((site) => site.id)
      .filter((id) => !claimedTrackers.has(id) && !excludedTrackers.has(id));

    expect(sorted(uncovered)).toEqual([]);
  });

  it('claims no tracker that no longer exists', () => {
    const built = new Set(trackerSites().map((site) => site.id));
    const stale = [...claimedTrackers, ...excludedTrackers].filter((id) => !built.has(id));

    expect(sorted(stale)).toEqual([]);
  });

  it('names a root that still declares its selector', () => {
    const selectors = declaredSelectors();
    const unknown = ADOPTERS.filter((adopter) => !selectors.has(adopter.root)).map(
      (adopter) => adopter.root,
    );

    expect(sorted(new Set(unknown))).toEqual([]);
  });

  it('has one contract call per claim in the spec that makes it', () => {
    const calls = contractCalls();

    const short = [...claimsPerSpec.entries()]
      .filter(([spec, claims]) => (calls.get(spec) ?? 0) < claims)
      .map(([spec, claims]) => `${spec}: ${claims} claim(s), ${calls.get(spec) ?? 0} call(s)`);

    expect(sorted(short)).toEqual([]);
  });

  it('declares no hand-written member whose reason stopped holding', () => {
    const built = trackerSites();

    const stale = ADOPTERS.filter((adopter) => adopter.handWrittenLadder !== undefined).flatMap(
      (adopter) => {
        const ladder = adopter.handWrittenLadder!;
        const reasons: string[] = [];
        if (built.some((site) => entryPointOf(site.id) === entryPointOf(ladder))) {
          reasons.push('now constructs a tracker, so the claim belongs on the derived side');
        }
        if (!sourceOf(ladder).includes(SHARED_LADDER)) {
          reasons.push(`no longer resolves its tab stop through ${SHARED_LADDER}`);
        }
        const source = sourceOf(ladder);
        const readBacks = adopter.readBacks ?? [];
        if (readBacks.length === 0 || readBacks.some((readBack) => !source.includes(readBack))) {
          reasons.push('no longer reads its root tab-stop read-backs');
        }
        return reasons.map((reason) => `${adopter.root}: ${reason}`);
      },
    );

    expect(sorted(stale)).toEqual([]);
  });

  for (const mount of PER_CLAIM_MOUNTS) {
    it(`supplies ${mount.slice(0, -1)} once per claim in the spec that makes it`, () => {
      const short = [...claimsPerSpec.entries()]
        .map(([spec, claims]) => ({ spec, claims, mounts: occurrences(spec, mount) }))
        .filter(({ claims, mounts }) => mounts < claims)
        .map(({ spec, claims, mounts }) => `${spec}: ${claims} claim(s), ${mounts} mount(s)`);

      expect(sorted(short)).toEqual([]);
    });
  }

  it('mounts the removal rung once per tracker in the spec that claims or excludes it', () => {
    const owed = new Map<string, number>();
    for (const { spec, trackers } of ADOPTERS) {
      owed.set(spec, (owed.get(spec) ?? 0) + trackers.length);
    }
    for (const { spec } of EXCLUSIONS) {
      owed.set(spec, (owed.get(spec) ?? 0) + 1);
    }
    const covered = [...owed.values()].reduce((total, count) => total + count, 0);

    expect(covered).toBe(trackerSites().length);
    expect(
      sorted(
        [...owed.entries()]
          .filter(([spec, trackers]) => occurrences(spec, REMOVAL) < trackers)
          .map(
            ([spec, trackers]) =>
              `${spec}: ${trackers} tracker(s), ${occurrences(spec, REMOVAL)} mount(s)`,
          ),
      ),
    ).toEqual([]);
  });

  it('mounts the focus-restore rung in the spec of every caller of the focus follower', () => {
    const callers = [...PUBLISHED_CODE.entries()]
      .filter(
        ([, source]) =>
          source.includes(FOCUS_RESTORE) && !source.includes(`function ${FOCUS_RESTORE}`),
      )
      .map(([path]) => path);

    expect(callers.length).toBeGreaterThanOrEqual(10);
    expect(
      sorted(
        callers
          .map((path) => ({
            path,
            claim:
              ADOPTERS.find(
                (adopter) =>
                  adopter.trackers.some((tracker) => tracker.startsWith(`${path}::`)) ||
                  (adopter.handWrittenLadder !== undefined &&
                    entryPointOf(adopter.handWrittenLadder) === entryPointOf(path)),
              ) ?? EXCLUSIONS.find((exclusion) => exclusion.tracker.startsWith(`${path}::`)),
          }))
          .filter(({ claim }) => !claim || occurrences(claim.spec, FOCUS_RESTORE_MOUNT) < 1)
          .map(({ path, claim }) => `${path}: ${claim ? claim.spec : 'no claim'}`),
      ),
    ).toEqual([]);
  });

  it('routes every item piece of an adopter through the shared navigation gate', () => {
    const trackerFiles = new Set(trackerSites().map((site) => site.id.split('::')[0]!));
    const entryPoints = new Set(
      ADOPTERS.flatMap((adopter) => [
        ...adopter.trackers.map(entryPointOf),
        ...(adopter.handWrittenLadder ? [entryPointOf(adopter.handWrittenLadder)] : []),
      ]),
    );
    const pieces = [...PUBLISHED_CODE.entries()].filter(
      ([path, source]) =>
        entryPoints.has(entryPointOf(path)) &&
        !trackerFiles.has(path) &&
        (source.includes('resolveListNavigation(') || source.includes(ITEM_NAVIGATION)),
    );

    expect(pieces.length).toBeGreaterThanOrEqual(11);
    expect(
      sorted(pieces.filter(([, source]) => !source.includes(ITEM_NAVIGATION)).map(([p]) => p)),
    ).toEqual([]);
  });

  it('computes every item piece tab stop through the shared ladder, never off the tracker', () => {
    const trackerFiles = new Set(trackerSites().map((site) => site.id.split('::')[0]!));
    const entryPoints = new Set(ADOPTERS.flatMap((adopter) => adopter.trackers.map(entryPointOf)));
    const handRolled = [...PUBLISHED_CODE.entries()]
      .filter(
        ([path, source]) =>
          entryPoints.has(entryPointOf(path)) &&
          !trackerFiles.has(path) &&
          /\.roving\.(?:tabindexFor|hasActive)\(/.test(source),
      )
      .map(([path]) => path);
    const viaLadder = [...PUBLISHED_CODE.entries()].filter(
      ([path, source]) => entryPoints.has(entryPointOf(path)) && source.includes(ROVING_LADDER),
    );

    expect(viaLadder.length).toBeGreaterThanOrEqual(6);
    expect(sorted(handRolled)).toEqual([]);
  });

  it('routes the keys of a disabled item piece running typeahead through the shared handler', () => {
    const entryPoints = new Set(ADOPTERS.flatMap((adopter) => adopter.trackers.map(entryPointOf)));
    const pieces = [...PUBLISHED_CODE.entries()].filter(
      ([path, source]) =>
        entryPoints.has(entryPointOf(path)) &&
        source.includes(ITEM_NAVIGATION) &&
        TYPEAHEAD_CALL.test(source),
    );

    expect(pieces.length).toBeGreaterThanOrEqual(3);
    expect(
      sorted(pieces.filter(([, source]) => !source.includes(DISABLED_ITEM_KEYS)).map(([p]) => p)),
    ).toEqual([]);
  });

  it('re-seeds every tracker owning an items producer to the nearest survivor and restores its focus', () => {
    const owners = trackerSites().filter((site) => site.hasItemsProducer);
    const failures = owners.flatMap((site) => {
      const [path, member] = site.id.split('::') as [string, string];
      const source = sourceOf(path);
      const nearest = [
        ...source.matchAll(/(#?[A-Za-z_$][\w$]*)\s*=\s*new RovingTabindex\(([^;]*)\);/g),
      ].some((match) => match[1] === member && /fallback:\s*'nearest'/.test(match[2]!));
      const gridReseed = GRID_RESEEDS.some(
        (entry) => entry.tracker === site.id && source.includes(entry.reseed),
      );
      const restores = source.includes(FOCUS_RESTORE);
      return (nearest || gridReseed) && restores
        ? []
        : [`${site.id}: fallback 'nearest' ${nearest}, restores ${restores}`];
    });

    expect(owners.length).toBeGreaterThanOrEqual(9);
    expect(sorted(failures)).toEqual([]);
  });

  it('restores focus from the root of every declared member', () => {
    const declared = ADOPTERS.filter((adopter) => adopter.handWrittenLadder !== undefined);
    const missing = declared.filter(
      (adopter) =>
        ![...PUBLISHED_CODE.entries()].some(
          ([path, source]) =>
            entryPointOf(path) === entryPointOf(adopter.handWrittenLadder!) &&
            source.includes(FOCUS_RESTORE),
        ),
    );

    expect(declared.length).toBeGreaterThanOrEqual(2);
    expect(sorted(missing.map((adopter) => adopter.root))).toEqual([]);
  });

  it('declares a grid re-seed only for a tracker that roves a two-axis grid', () => {
    const stale = GRID_RESEEDS.filter((entry) => {
      const source = sourceOf(entry.tracker.split('::')[0]!);
      return !source.includes('resolveGridNavigation(') || !source.includes(entry.reseed);
    }).map((entry) => entry.tracker);

    expect(GRID_RESEEDS.length).toBeGreaterThanOrEqual(1);
    expect(sorted(stale)).toEqual([]);
  });

  it('excludes no tracker whose keyboard model stopped diverging', () => {
    const producers = new Map(trackerSites().map((site) => [site.id, site.hasItemsProducer]));

    const stale = EXCLUSIONS.flatMap((exclusion) => {
      const path = exclusion.tracker.split('::')[0]!;
      const source = sourceOf(path);
      const reasons: string[] = [];
      if (exclusion.keyboardModel === 'grid') {
        if (!source.includes('resolveGridNavigation(')) {
          reasons.push('no longer resolves its keydown through the two-axis grid resolver');
        }
        if (source.includes('resolveListNavigation(')) {
          reasons.push('now resolves 1D list navigation, which the contract does model');
        }
        if (!sourceOf(KEYBOARD_NAVIGATION).includes("? 'first' : 'first-in-row'")) {
          reasons.push('the grid resolver no longer scopes plain Home to the current row');
        }
      }
      if (exclusion.keyboardModel === 'segment-strip') {
        const segment = sourceOf(SEGMENT_DIRECTIVE);
        if (!segment.includes("role: 'spinbutton'")) {
          reasons.push('its items are no longer spinbuttons');
        }
        if (
          !segment.includes("goToBound(type, 'min')") ||
          !segment.includes("goToBound(type, 'max')")
        ) {
          reasons.push('Home / End no longer address the segment value bounds');
        }
        if (producers.get(exclusion.tracker) !== false) {
          reasons.push('now takes an items producer, so it has a collection to rove');
        }
      }
      return reasons.map((reason) => `${exclusion.tracker}: ${reason}`);
    });

    expect(sorted(stale)).toEqual([]);
  });
});
