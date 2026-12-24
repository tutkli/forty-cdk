# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> **Before you start, read the path-scoped rules.** Before designing/implementing a primitive, consult `.claude/rules/conventions.md`; before touching tests, `.claude/rules/testing.md`. Both auto-load when you edit the files they're scoped to (library `*.ts`, and spec/harness/test-config files respectively), so their full detail is in context exactly when it's relevant — this file keeps only what applies to every session.

## Project purpose

`forty-cdk` is an Angular library (ng-packagr) that ships **headless / styleless** UI primitives with WAI-ARIA accessibility built in. Designed from the ground up **idiomatically for modern Angular** — not a port of another framework's patterns. The library exposes state, behavior, focus management, and keyboard interaction; the consumer applies their own styles. New primitives are added as their own secondary entry point under `projects/forty-cdk/<primitive>/` following the rules below.

## Commands

All commands run from repo root unless noted. The Angular workspace holds three projects: the library (`forty-cdk`), a small dev-only application (`forty-cdk-harness`) used by the Playwright E2E suite, and the documentation site (`forty-cdk-docs`) that GitHub Pages deploys on every push to `main` — `pnpm build` and `pnpm test` are pinned to the library project so neither app ships, and the site's own suite runs under `pnpm test:docs`.

The repo uses **pnpm** (pinned via `packageManager` in `package.json`, activated through Corepack). With Corepack enabled (`corepack enable`), running `pnpm <cmd>` in this directory will use the correct version automatically. Otherwise install pnpm globally with `npm i -g pnpm@11`.

```bash
pnpm build                 # ng build forty-cdk (production, ng-packagr → dist/forty-cdk)
pnpm watch                 # ng build forty-cdk --watch --configuration development
pnpm test                  # ng test forty-cdk → @angular/build:unit-test (Vitest + jsdom)
pnpm test:docs             # gen:docs-data + the doc-snippet / hero-fence / doc-prose checks + ng test forty-cdk-docs
pnpm exec ng test forty-cdk --watch  # watch mode for tests
pnpm lint                  # eslint . (flat config, codifies CLAUDE.md non-negotiables)
pnpm check:rule-fixtures   # every lint rule still reports exactly what its fixture's Expected markers say
pnpm check:lint-citations  # every section a lint message, fixture header or workflow cites exists
pnpm test:e2e              # playwright test (Chromium + WebKit; spins ng serve forty-cdk-harness)
pnpm test:e2e:ui           # playwright test --ui
pnpm test:e2e:install      # playwright install --with-deps chromium webkit
```

Single-file / single-test runs use the `@angular/build:unit-test` builder's own flags — `--include` (spec path relative to `projects/forty-cdk/src/`, the spec tsconfig base — so a primitive spec is `../<primitive>/src/<file>.spec.ts`; repeatable for several files) and `--filter` (test/suite-name regex). The `-- <path>` / `-- -t "<name>"` passthrough does **not** work on this setup (pnpm mangles the quoted `--`, so `ng` rejects it):

```bash
pnpm exec ng test forty-cdk --include "../accordion/src/accordion.spec.ts"
pnpm exec ng test forty-cdk --filter "opens on Enter"
```

To consume the built library locally, use the path alias `forty-cdk` → `./dist/forty-cdk` defined in the root `tsconfig.json`.

The Vitest builder / setup-file invariants, the nightly scheduler-hostile shuffle profile, and the posture on the three numbers CI does and does not gate — the FESM size budget (`pnpm check:fesm-size`, the last `postbuild` gate), the coverage figure (`pnpm test:coverage`, deliberately un-thresholded) and performance evidence (never a job) — are documented in `.claude/rules/testing.md`; the full ESLint enforcement detail (banned imports/syntax/selectors, typescript-eslint hardening, Prettier) is in `.claude/rules/conventions.md`.

## Architecture

- **Workspace layout.** Single Angular CLI workspace, `projectType: library`. The library lives at `projects/forty-cdk/`: `src/public-api.ts` is the root entry point ng-packagr builds from (`ng-package.json`) and it is **`export {}` on purpose** — nothing is importable from the bare `forty-cdk` package name, so never add an export there ([#1590](https://github.com/tutkli/forty-cdk/issues/1590); the policy and the three rejected repairs are in `.claude/rules/conventions.md`). Everything a consumer imports is a **secondary entry point**: each primitive at `projects/forty-cdk/<primitive>/` (own `ng-package.json` pointing at `src/public-api.ts`, imported as `forty-cdk/<primitive>`), the blessed cross-primitive contracts from `forty-cdk/shared`, and the cross-primitive shared code in the `forty-cdk/core` entry point at `projects/forty-cdk/core/src/` (see Tree-shakability below); `src/lib/` now holds only the cross-cutting integration specs — the SSR smoke suite plus the contracts that span primitives instead of belonging to any single one (`ls projects/forty-cdk/src/lib/` is the inventory; a hand-copied list here rots) — and `src/test-utils/` the test helpers; the library's own `package.json` declares `"sideEffects": false` for tree-shaking and pins `@angular/{common,core}` as peers — keep both invariants.
- **Primitives are composable.** A primitive is not a single component; it's a set of standalone directives/components the consumer composes in their template, coordinating via `InjectionToken` + `inject()` (NOT `@ContentChild`). Typical layout:

```
accordion/                  # secondary entry point → forty-cdk/accordion
  ng-package.json           # entryFile: src/public-api.ts
  README.md                 # styleless usage example
  src/
    accordion.ts            # ForAccordion (root)
    accordion-item.ts       # ForAccordionItem
    accordion-trigger.ts    # ForAccordionTrigger
    accordion-content.ts    # ForAccordionContent
    accordion-context.ts    # FOR_ACCORDION_CONTEXT InjectionToken
    accordion.spec.ts
    public-api.ts           # public exports for `forty-cdk/accordion`
```

- **Defaults pairs live in `forty-cdk/defaults`, not in the primitive folder.** A primitive with per-scope tunables has its `provideFor<Primitive>Defaults` + `FOR_<PRIMITIVE>_DEFAULTS` + `For<Primitive>Defaults` in `projects/forty-cdk/defaults/src/<primitive>-defaults.ts`, re-exported from its own barrel. That entry point imports nothing but `@angular/core` at runtime, so a pair configured at the application root does not put the primitive in `main` ([#2037](https://github.com/tutkli/forty-cdk/issues/2037); the rules are in `.claude/rules/conventions.md`).
- **The date adapter contract lives in `forty-cdk/date-adapter`.** `DateAdapter`, `FOR_DATE_ADAPTER`, `createFormatterCache` and `NativeDateAdapter` are declared there; it imports nothing but `@angular/core`, not even a type, because `forty-cdk/core` imports it. Library code imports those symbols from that specifier, never through core, and snippets that provide an adapter import from it rather than from `forty-cdk/shared` ([#2109](https://github.com/tutkli/forty-cdk/issues/2109)). `FOR_ID_SALT` / `provideForIdSalt` live in `forty-cdk/id-salt` on the same terms ([#2384](https://github.com/tutkli/forty-cdk/issues/2384)).
- **Cross-primitive utilities** (focus trap, live announcer, id generator, roving tabindex, keyboard helpers) live in the `forty-cdk/core` entry point at `projects/forty-cdk/core/src/`, imported by primitives via the `forty-cdk/core` specifier (never a relative path). Each is named for what it does, not its category — `FocusTrap`, `LiveAnnouncer`, `IdGenerator` — never `*Service`. Overlay machinery lives in two sibling entry points: `forty-cdk/core-overlay` (dismissible layer, scroll lock, modal shell, manager engine) and `forty-cdk/core-anchored` (floating positioning, overlay controller, menu / listbox overlays).
- **Test utilities** (render and drain helpers, contract suites) live in `projects/forty-cdk/src/test-utils/` and must NOT be re-exported from `public-api.ts`. The helpers a consumer's specs need too (`pressKey`, `pressWithMouse`, `pointerEvent`, the observer and reduced-motion stubs, the dialog / drawer ref providers) are published from the `forty-cdk/testing` entry point instead, and the library's own specs import them from there so there is one copy; that entry point imports no test runner ([#2042](https://github.com/tutkli/forty-cdk/issues/2042)).
- **Tree-shakability is a first-class constraint.** Avoid cross-primitive imports. Isolation is structural first: each primitive ships as its own **secondary entry point** (`forty-cdk/disclosure`, etc.) with its own FESM, so a consumer importing `ForDisclosure` gets a bundle their tooling never even sees `ForAccordion` in. `"sideEffects": false` + standalone directives then do the work _inside_ one entry point, where a root the consumer never imports — a variant sharing its base's entry, like `ForDateRangePicker` in `forty-cdk/date-picker` — drops out too. Both halves matter: the empty root barrel means there is no single barrel a tree-shaker could be asked to prune the whole library down from.
- **Optional peers must never be imported by value from an entry point that consumers who lack that peer will load.** Each entry point ships as a single FESM, and a consumer's bundler resolves every top-level import of that file before tree-shaking — an uninstalled optional peer breaks the build even for consumers who never touch the dependent primitive. The sanctioned shapes: (a) **type-only imports** for contract interfaces (`@angular/forms/signals` — erased at compile time, so the optional peer is genuinely optional); (b) a **dedicated secondary entry point** when consumer-facing values of the dependency cross the API (`forty-cdk/internationalized-date` holds the `@internationalized/date` adapters; only consumers importing that entry point need the peer, and it must stay a peer because consumers construct `CalendarDate` values themselves — a bundled copy would break `instanceof`); (c) a **regular `dependency`** (declared in `ng-package.json` `allowedNonPeerDependencies`) when the dependency is internal-only and nothing of it crosses the public API by value (`@floating-ui/dom` — auto-installed, tree-shaken out of non-overlay bundles). Inside a secondary entry point, import the core via the `forty-cdk/core` specifier, never by relative path.

## Non-negotiable rules

These rules govern every change. They override habits from older Angular code or React ports.

**Banned dependencies / APIs.** No `@angular/material`, `@angular/cdk`, `@angular/aria`. No `NgModule`. No Zone.js — the library must work under `provideZonelessChangeDetection()`; never use `NgZone` or `zone.js/testing`. No third-party runtime deps unless explicitly justified (e.g. `@floating-ui/dom` for positioning, only if agreed).

**Modern Angular style guide (Angular 20+) — no type suffixes anywhere.** Files: `accordion.ts`, `focus-trap.ts` — never `accordion.component.ts`, `focus-trap.service.ts`. Classes: `ForAccordion`, `FocusTrap` — never `ForAccordionComponent`, `FocusTrapService`. The `Service` suffix is explicitly banned; name services for what they represent.

**Required Angular patterns.** Standalone only. `ChangeDetectionStrategy.OnPush` on every component. State with `signal` / `computed` / `linkedSignal` (no `BehaviorSubject` for component state without strong reason). Inputs/outputs as functions: `input()`, `input.required()`, `output()`, `model()` — NEVER `@Input()` / `@Output()` decorators. `inject()` for DI, never constructor injection. Host bindings via the decorator's `host: { ... }` block, never `@HostBinding` / `@HostListener`. Control flow via `@if` / `@for` / `@switch` / `@let`, never `*ngIf` / `*ngFor` / `*ngSwitch`. Prefer `afterNextRender`, `afterEveryRender`, `effect()`, and `DestroyRef` + `takeUntilDestroyed()` over classic lifecycle hooks. `@ContentChild` / `@ViewChild` are only for genuine consumer queries, never for coordinating state between pieces of the same primitive.

**Never propagate state inside `effect()`.** Writing to a signal from an `effect` to derive other state is an anti-pattern (implicit cycles, double change-detection, ordering bugs). `effect()` is for **side effects** only (DOM imperative calls, non-signal subscriptions, logging, focus moves that can't be host bindings). Use `computed()` (pure derivation), `linkedSignal()` (writable state derived from a source), `resource()` / `httpResource()` (async), or `toSignal()` / `toObservable()` (RxJS bridge) instead. The two shapes that genuinely cannot be derived away each carry a canonical, lint-enforced marker on the `effect(` above them: `@sanctioned-effect(<invariant>)` for a write, and `@sanctioned-pull(<store>)` for a read that exists only to run a lazy fold over a transient source (whose tracked set must not widen a write sharing the effect — the lint bans the pair outright rather than judging the overlap). **Nor is `effect()` a validation channel:** a throw inside one reaches the application `ErrorHandler` with the scheduler as its stack and re-throws on every run, so an assertion goes at its point of use — **every** call the invalid state degrades, not just the first — behind an `assert*` helper gated on the compile-time `typeof ngDevMode === 'undefined' || ngDevMode` guard (never `isDevMode()`, a runtime call that keeps every dev-only branch in production bundles; the lint rejects it), and the lint fails an effect whose whole body is a `throw` / `assert*` call. The point of use is always attributable and one-shot; it is additionally catchable by the consumer only where it is a render-time derivation, since an event handler routes to the same `ErrorHandler`. The rule covers throws, not `fortyWarn`: an effect whose job is to warn is allowed when it is created only under that guard and warns at most once per entry into the invalid state, and a warning about a registration count must read the settled count from one, since a structural swap transiently double-registers. Full rationale and the primitive-picker list → `.claude/rules/conventions.md`.

**Form primitives use Signal Forms, never `ControlValueAccessor`.** Any form-value primitive (Switch, Checkbox, RadioGroup, Slider, Combobox, …) implements the matching `@angular/forms/signals` interface — `FormValueControl<T>` (`value: ModelSignal<T>`) or `FormCheckboxControl` (`checked: ModelSignal<boolean>`), both extending `FormUiControl` — so it auto-wires with the `[formField]` directive. `ControlValueAccessor` / `NG_VALUE_ACCESSOR` is banned. `@angular/forms` is an _optional_ peer. Full member list and the `touch` output contract → `.claude/rules/conventions.md`.

**Naming.**

- Public classes use the `For` prefix (`ForAccordion`, `ForAccordionTrigger`). Selectors use the `for-` prefix and default to **attribute** selectors so consumers keep their own HTML semantics (`<button forAccordionTrigger>`); element selectors only when the primitive must inject its own structure via content projection.
- `InjectionToken`s: `FOR_<PRIMITIVE>_CONTEXT`. Boolean inputs without `is`/`has` when natural (`disabled`, `open`, `multiple`). Outputs as present-tense verbs (`openChange`, `activate`, `escapeKeyDown`) — never `onX`.
- Reactive accessible name: one uniform `ariaLabel: input<string | null>` defaulting to `null`, routed through `hostAriaLabel(() => this.ariaLabel() || null)` so a consumer's static attribute wins, and host-bound as `'[attr.aria-label]': 'resolvedAriaLabel()'` on the piece carrying the labelled role.
- Imperative overlay injectables: `For<Primitive>Manager` in `<primitive>-manager.ts`; per-instance handle stays `For<Primitive>Ref`. No plural class names (`ForDialogs`); `Service` suffix still banned.
- Full accessible-labelling placement (per primitive) and the programmatic-services rationale → `.claude/rules/conventions.md`.

**Accessibility is the API.** Every primitive must declare which [WAI-ARIA APG pattern](https://www.w3.org/WAI/ARIA/apg/patterns/) it implements **before any code is written**. Roles, `aria-*` bound to signals, full keyboard interaction, focus management (focus trap, return focus, roving tabindex where applicable), screen-reader announcements via `aria-live`, RTL support, and `prefers-reduced-motion` hooks are all mandatory. Implement focus management in-house — do NOT pull in `@angular/cdk/a11y`.

The cross-primitive conventions (`data-state` vocabulary, ARIA emission tables, `dir` resolver, mount/unmount + overlay API shapes, auto-focus hooks, defaults providers, manager `class`/`classList`, intentional headless exceptions) all live in `.claude/rules/conventions.md`.

## Workflow for new primitives

When asked to add a primitive, follow this order:

1. Cite the exact WAI-ARIA APG URL and summarize roles, states, properties, and keyboard interaction.
2. Design the composition: which pieces, which selectors, which inputs/outputs/models per piece, what context is shared via `InjectionToken`.
3. Confirm the API with the user before implementing if non-trivial design decisions exist.
4. Implement piece by piece, one file each (no type suffixes), respecting every rule above.
5. Tests in parallel — behavior and a11y (roles + aria + keyboard + focus), each under a title that names what it verifies. Do **not** add a per-primitive zoneless case: `renderHost` configures every fixture with `provideZonelessChangeDetection()`, so the whole suite already runs zoneless and the invariant is asserted once in `projects/forty-cdk/src/test-utils/render.spec.ts` ([#1595](https://github.com/tutkli/forty-cdk/issues/1595)). A spec that bypasses `renderHost` and builds its own `TestBed` must provide zoneless itself — that is the rule that still applies.
6. Add an SSR smoke fixture for the primitive in `projects/forty-cdk/src/lib/ssr/fixtures/` and register it in that folder's `registry.ts` — the suite is sweep-first, so one entry puts the primitive in every parameterised case, and no new hand-written `it` is owed. Declare the server-side ARIA pairings the primitive resolves (`markup`), and flag an overlay / `afterNextRender`-gated compose `open: true` so the `<body>` / listener / timer / position sweeps see it. This is mandatory: the library advertises SSR-safe primitives, and a primitive with no server-side assertion can ship a `document` / `window` access that only fails under Angular Universal. See `.claude/rules/testing.md` for the SSR coverage contract.
7. A `README.md` inside the primitive folder with a minimal styleless usage example. It opens with the frontmatter block the documentation site's registry is derived from (`title`, `group`, `archetype`, optional `apgUrl`) and a lede paragraph the site reads as the description, then carries the sections its declared archetype requires — the contract is enforced on every build, and both halves of it are in [docs/documentation-site-page-template.md](docs/documentation-site-page-template.md) ([#1808](https://github.com/tutkli/forty-cdk/issues/1808)). Its `## Examples` opens with a caption paragraph and then the **generated** hero fence: write the caption, run `pnpm gen:hero-fences`, and leave that fence alone afterwards — `pnpm check:hero-fences` fails a hand-edit ([#1934](https://github.com/tutkli/forty-cdk/issues/1934)).
8. Verify tree-shaking: the primitive imports cleanly in isolation.

## TypeScript expectations

Root `tsconfig.json` already enforces `strict`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, plus Angular's `strictTemplates` / `strictInjectionParameters` / `strictInputAccessModifiers` / `strictUnclaimedEventNames` (the last only catches a camelCase `(event)` no directive declares, so a misspelling in all lowercase like `(openchange)` still compiles). No `any` — use `unknown` and narrow. JSDoc on every public input/output/method/signal a consumer meets in IntelliSense, and it states the **contract, not the mechanism**: what the name and type already say needs no sentence, and how the piece works internally never belongs there. An options interface whose members are documented needs no header, and a symbol exported only for the internal tier is out of scope. Never build a developer-facing message by hand: every error and warning goes through `fortyError` / `fortyWarn` (or the `orphanContextError` / `unresolvedRootError` shape helpers) from `forty-cdk/core`, each carrying a stable `FORCDK-<AREA>-<NNN>` code that derives the `[forty-cdk/<entryPoint>]` prefix — the scheme, the `Cause` / `Fix` rules and the derived guard are in `.claude/rules/conventions.md`.
