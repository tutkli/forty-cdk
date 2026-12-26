/**
 * Internal test utilities for forty-cdk.
 *
 * NOT re-exported from `public-api.ts` — these helpers are only available
 * inside the library's own spec suite.
 */
export { renderHost, type RenderResult } from './render';
export { flush, flushPositioning, nextMacrotask } from './flush';
export { captureHandledErrors, type HandledErrors } from './handled-errors';
export {
  hydrationHarness,
  settleHydration,
  type HydratedRun,
  type HydrationHarness,
} from './hydration';
export { assertA11yLabelledBy } from './a11y';
export { mountOverlay, type MountOverlayResult } from './overlay';
export { afterEachOverlayCleanup } from './overlay-cleanup';
export { dragStartFromPress } from './native-drag';
export { pointerDownOn, focusInOn } from './outside-events';
export { stubPopover } from './popover';
export { withScrollIntoViewStub } from './scroll-into-view';
export { TestStackedLayer } from './stacked-layer';
export {
  injectLocaleReportingAdapter,
  LocaleReportingAdapter,
  provideLocaleReportingAdapter,
} from './locale-reporting-adapter';
