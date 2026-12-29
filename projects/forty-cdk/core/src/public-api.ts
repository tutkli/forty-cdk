/*
 * Internal shared surface of forty-cdk — the `forty-cdk/core` entry point.
 *
 * This entry point holds the cross-primitive DI singletons (`LiveAnnouncer`,
 * the focus-trap stack, the id-generator salt, the defaults registry), the
 * framework-free geometry / interaction helpers, and the cross-cutting public
 * tokens.
 *
 * It exists so that every primitive entry point can import the shared core by
 * the `forty-cdk/core` specifier and the bundler compiles it exactly ONCE —
 * never duplicated per primitive, which would split the DI singletons into
 * multiple instances and break cross-primitive coordination.
 *
 * The overlay machinery — the positioning engine, both shells, the
 * dismissible-layer / inert-siblings / body-scroll-lock / drawer stacks, the
 * menu and listbox overlay controllers, the imperative manager core and the
 * hover-intent schedulers — is NOT here. It ships as
 * `forty-cdk/core-overlay` and `forty-cdk/core-anchored`, whose barrel
 * headers record why ([#1723](https://github.com/tutkli/forty-cdk/issues/1723),
 * [#2693](https://github.com/tutkli/forty-cdk/issues/2693)). The edges run one
 * way only: those entry points import this one, and nothing here may import
 * either back — a single reverse edge merges the chunks and undoes the split.
 *
 * THIS ENTRY POINT IS NOT PUBLIC. It carries no semver guarantees and is
 * exported only so forty-cdk's own entry points share one compiled module.
 * Consumers never import from here: the contract types and tokens the library
 * commits to are published by `forty-cdk/shared`, and everything else is an
 * implementation surface refactorable without notice.
 *
 * Stability: this barrel is split into two tiers, and the boundary is
 * mechanical rather than advisory — and it spans the `forty-cdk/core-overlay`
 * and `forty-cdk/core-anchored` barrels too, which is why the gate reads all
 * three. The BLESSED tier is the
 * curated set listed
 * in `scripts/lib/core-blessed-tier.mjs` — contract types and tokens the
 * library commits to, each published by exactly one public entry point
 * (`forty-cdk/shared` for the cross-primitive ones; `forty-cdk/visually-hidden`,
 * `forty-cdk/breakpoints`, `forty-cdk/drawer`, and `forty-cdk/field` for the few
 * whose semantic home is a primitive). Everything else is INTERNAL.
 * `scripts/check-entrypoint-public-types.mjs` (run in `postbuild`) fails the
 * build when an internal-tier symbol reaches a public entry point's public
 * signature, when a blessed symbol is re-exported from an entry point other
 * than the one that publishes it, and when a blessed symbol's own JSDoc still
 * calls itself internal tier — so neither the tier, the canonical import path,
 * nor the promise the consumer reads can erode by accident.
 *
 * Class bases that public directives merely `extends` (`FormUiControlBase`,
 * `ModalSurfaceBase`, `MenuOverlayHost`, …) are internal —
 * subclassing them is not a supported contract.
 *
 * Scope: this barrel lists only what actually crosses the entry point's
 * boundary — which now includes what `forty-cdk/core-overlay` and
 * `forty-cdk/core-anchored` read, so a
 * symbol exported solely for that entry point (`injectFocusTrap`, the
 * `composed-tree` walkers, `MODAL_PEER_ATTRIBUTE`) belongs here. Modules
 * inside `core` import each other by relative path, so a
 * symbol used only within `core` does not belong here — it would enlarge the
 * internal tier every audit has to read without making anything reachable.
 * A symbol that no entry point, spec or app imports stays exported only when
 * the emitted `.d.ts` must name it (an inferred member type), and then its
 * declaration's JSDoc says which signature forces it.
 *
 * Consume primitives from their own `forty-cdk/<primitive>` entry points, not
 * from here (the main `forty-cdk` barrel is intentionally empty — see the
 * package README). Growing the blessed tier is a deliberate, reviewed act
 * documented in `.claude/rules/conventions.md`.
 */

export { accessibleTextContent } from './accessible-text/accessible-text';
export { afterNextRenderCancellable } from './after-next-render-cancellable/after-next-render-cancellable';
export { bucketedFind, bucketedLookup } from './collection/bucketed-find';
export { Collection, type CollectionHandle } from './collection/collection';
export {
  firstEnabledHandle,
  firstEnabledHost,
  lastEnabledHandle,
  lastEnabledHost,
  nextEnabledHandle,
} from './collection/enabled-handle-navigation';
export {
  LabelCache,
  type LabelCacheDeps,
  type LabelCacheEntry,
  type LabelCacheHandle,
} from './collection/label-cache';
export {
  registerA11yDescription,
  registerA11yName,
  registerHandle,
} from './collection/register-handle';
export {
  createSingleSlot,
  type SingleSlot,
  type SingleSlotConfig,
  warnOnDuplicateRegistration,
} from './collection/single-slot';
export { RootedRegistry, type RootedHandle } from './collection/rooted-registry';
export {
  composedClosest,
  composedContains,
  composedParentElement,
  findOwningHandle,
  indexByHost,
  resolveActiveElement,
  resolveEventTarget,
} from './composed-tree/composed-tree';
export { assertTimeCapable, compareDateOf, injectDateAdapter } from './datetime/date-adapter';
export { DateFieldEngine } from './datetime/date-field-engine';
export { type DateRange } from './datetime/date-range';
export { type FieldGranularity } from './datetime/date-segments';
export { ForDateTimeLiteralBase } from './datetime/literal-directive';
export { formatLocaleDigits } from './datetime/locale-digits';
export { FOR_PICKER_SOURCE_HOST, type PickerSourceHost } from './datetime/picker-source-host';
export { RangeFieldComposer } from './datetime/range-field-composer';
export { ForDateTimeSegmentBase, type SegmentEditorContext } from './datetime/segment-directive';
export {
  type AdoptedField,
  adoptedSegmentContext,
  type DateFieldHost,
  FOR_DATE_FIELD_HOST,
  FOR_TIME_FIELD_HOST,
  type SegmentedFieldHost,
  type TimeFieldHost,
} from './datetime/segmented-field-host';
export {
  type DateSegmentType,
  type FieldSegment,
  type SegmentEditorDelegate,
  type SegmentHandle,
  type SegmentType,
} from './datetime/segment-editor';
export { type TimeSegmentType } from './datetime/segment-types';
export {
  clampToBounds,
  composeWithTime,
  secondsOfDay,
  serializeISODate,
  serializeISOTime,
  timeGraftBaseDay,
  timeSentinel,
} from './datetime/serialize';
export { TimeFieldEngine } from './datetime/time-field-engine';
export { type TimeGranularity } from './datetime/time-segments';
export { FOR_TIME_VALUE_SOURCE } from './datetime/time-value-source';
export {
  type LocalizableText,
  resolveText,
  resolveTextInput,
  resolveTextRecord,
} from './defaults/localizable-text';
export { type AutoScroller, createAutoScroller } from './drag-session/auto-scroll';
export {
  clampPreviewPosition,
  type PreviewPoint,
  resolveBoundaryElement,
} from './drag-session/clamp-preview';
export {
  type DragRect,
  type DropContainerGeometry,
  resolveDropTarget,
} from './drag-session/drag-geometry';
export { dragAnnouncementLabel } from './drag-session/drag-announcement-label';
export {
  clampDragIndex,
  type DragAnnouncedItem,
  type DragAnnouncedPosition,
  type DragAnnouncementContext,
  type DragAnnouncementText,
  DragAnnouncer,
  type PositionalDragAnnouncement,
  stepDragTarget,
} from './drag-session/drag-announcer';
export {
  BOTH_DRAG_AXES,
  type DragAxes,
  dragHandleTouchAction,
  dragSurfaceTouchAction,
  type DragSurfaceTouchActionInput,
  type DragTouchAction,
  injectHostScrollAxes,
  NO_DRAG_AXES,
} from './drag-session/drag-touch-action';
export {
  DragItemHosts,
  injectHostCarriesDragItem,
  markDragItemHost,
} from './drag-session/drag-item-hosts';
export {
  createDragPreview,
  createTemplatePreview,
  type DragPreview,
} from './drag-session/drag-preview';
export { focusWhenMounted, type FocusWhenMountedRef } from './drag-session/focus-when-mounted';
export { awaitTransformTransition } from './drag-session/transform-transition';
export { isDragLiftKey, resolveLiftedDragControl } from './drag-session/keyboard-drag-keys';
export { createKeyboardDragMediator } from './drag-session/keyboard-drag-mediator';
export {
  arbitrateLiftPress,
  consumeUnmappedLiftedKey,
  isLiftedPassthroughKey,
  type LiftPress,
} from './drag-session/lift-arbitration';
export {
  createPointerDragSession,
  DRAG_DEAD_ZONE_PX,
  type PointerDragSession,
} from './drag-session/pointer-session';
export { layoutPlaceholderInSlot } from './drag-session/placeholder-slot';
export {
  findPressedDragItem,
  type PressableDragItem,
  type PressTarget,
  resolvePressedDragItem,
} from './drag-session/pressed-drag-item';
export { PreviewController } from './drag-session/preview-controller';
export { resolveWindowedReorder, translateWindowReorder } from './drag-session/window-index-map';
export { type ElementBox, injectElementSize } from './element-size/element-size';
export { fortyError, fortyWarn } from './errors/errors';
export { orphanContextError, unresolvedRootError } from './errors/orphan-context';
export {
  FOR_FIELD_ANCHOR_CONTEXT,
  type ForFieldAnchorContext,
  injectFieldAnchor,
} from './field/field-anchor';
export {
  crossesInteractiveContent,
  type FieldControlHandle,
  type FieldValidationError,
  FOR_FIELD_CONTEXT,
  type ForFieldContext,
  type ControlName,
  injectControlName,
  injectFieldLabelExemption,
  injectFieldWiring,
} from './field/field-wiring';
export { FOR_FIELDSET_CONTEXT, type ForFieldsetContext } from './field/fieldset-context';
export { findFirstFocusable, injectFocusTrap } from './focus-trap/focus-trap';
export {
  findRelocatedTabStop,
  findTabbableEdges,
  isInitialFocusTarget,
  leavesTabSequence,
  stepFocusableCycle,
} from './focus-trap/focusable-candidate';
export { injectHasFocusableContent } from './focus-trap/focusable-content';
export { isInitialFocusMove, runInitialFocusMove } from './focus-trap/initial-focus-move';
export { ReturnFocusResolver } from './focus-trap/return-focus';
export { FormUiControlBase } from './form-ui-control/form-ui-control-base';
export { injectHiddenInput } from './form-ui-control/hidden-input';
export {
  injectNativeFormReset,
  injectNativeFormResetToInitial,
} from './form-ui-control/native-form-reset';
export { TextValueControlBase } from './form-ui-control/text-value-control-base';
export {
  dismissMarksTouched,
  leavesControl,
  type TouchDismissal,
} from './form-ui-control/touch-timing';
export { mirrorExternalValue, mirrorValue } from './form-ui-control/value-mirror';
export { resolveConfigClass } from './host-attributes/config-class';
export { reflectDisabled } from './host-attributes/disabled-reflection';
export { reflectRequired } from './host-attributes/required-reflection';
export { hostAriaLabel, hostDescribedBy, hostLabelledBy } from './host-attributes/host-aria';
export { adoptHostId, hostId, resolveHostId, staticHostId } from './host-attributes/host-id';
export { hostStaticAttribute } from './host-attributes/host-static-attribute';
export { HIDDEN_UNTIL_FOUND, keepHiddenUntilFound } from './host-attributes/hidden-until-found';
export { hostButtonType } from './host-attributes/host-type';
export {
  claimReplacedAttribute,
  type ReplacedAttributeClaim,
} from './host-attributes/replaced-attribute-owner';
export {
  hasServerGenerated,
  isServerGenerated,
  markServerGenerated,
} from './host-attributes/server-generated';
export { MODAL_EXEMPT_ATTRIBUTE, MODAL_PEER_ATTRIBUTE } from './host-attributes/modal-attributes';
export { cancelDefault, claimKey } from './event-replay/event-replay';
export { EscapeArbiter } from './escape-arbiter/escape-arbiter';
export { IdGenerator } from './id-generator/id-generator';
export { isImeComposing } from './keyboard-navigation/ime-composition';
export { isHistoryChord, isShortcutChord } from './keyboard-navigation/modifier-chord';
export {
  type GridNavigationAction,
  type ListNavigationAction,
  moveGridIndex,
  moveIndex,
  resolveGridNavigation,
  resolveListNavigation,
  resolveTreeExpandCollapse,
  resolveTreegridExpandCollapse,
  type WritingDirection,
} from './keyboard-navigation/keyboard-navigation';
export {
  fromSurfaceIn,
  LayerOrder,
  type OrderedLayer,
  SURFACE_SELECTOR,
} from './layer-order/layer-order';
export { announceHostText } from './live-announcer/announce-host-text';
export { LiveAnnouncer } from './live-announcer/live-announcer';
export { ModalOwnedRegions } from './modal-owned-regions/modal-owned-regions';
export { injectPrefersReducedMotion, MediaQueryRegistry } from './media-query/media-query';
export {
  clamp,
  decimalPlaces,
  roundToDecimals,
  roundToStepPrecision,
  snapToStep,
  stepOnGrid,
} from './numeric-step/numeric-step';
export { injectPauseController, type PauseController } from './pausable/pause-controller';
export { isHoverCapablePointer, isNonTouchPointer } from './pointer/pointer-capability';
export {
  createPressFocus,
  focusAfterPress,
  mouseFocusTarget,
  type PressFocus,
  pressFocusesDescendant,
  preventPointerFocus,
} from './pointer/pointer-focus';
export {
  createPointerHighlight,
  injectPointerMove,
  type PointerHighlight,
} from './pointer/pointer-highlight';
export { createPointerSuppression, type PointerSuppression } from './pointer/pointer-suppression';
export { injectPortal } from './portal/portal';
export { TopLayer } from './top-layer/top-layer';
export { assertRootContext } from './root-context/root-context';
export {
  FOR_HOST_ROVING_CONTEXT,
  type HostRovingContext,
  type HostRovingItemHandle,
} from './roving-tabindex/host-roving-context';
export {
  injectRovingFocusRestore,
  type RovingFocusRestoreOptions,
  type RovingFocusTarget,
} from './roving-tabindex/roving-focus-restore';
export {
  type DisabledRovingItemKeyOptions,
  handleDisabledRovingItemKey,
  navigateFromRovingItem,
  type RovingItemNavigationOptions,
  rovingListTarget,
  rovingTabStop,
  selectionTabStop,
} from './roving-tabindex/roving-list-navigation';
export { RovingFocusYield } from './roving-tabindex/roving-focus-yield';
export { RovingTabindex } from './roving-tabindex/roving-tabindex';
export { RangeSelectionEngine } from './selection/range-selection-engine';
export {
  appendMissing,
  dedupeValues,
  defaultCompareWith,
  defaultItemToFormValue,
  isInArray,
  lookupByValue,
  membership,
  selectionMembership,
  singleSelected,
  toggleInArray,
} from './selection/selection';
export { isScrollableAtEdge } from './swipe-dismiss/scroll-boundary';
export {
  attachSwipeDismiss,
  FLICK_STALE_VELOCITY_MS,
  FLICK_VELOCITY_PX_PER_MS,
  flickVelocity,
  swipeTouchAction,
  type SwipeDirection,
  type SwipeEventDetail,
} from './swipe-dismiss/swipe-dismiss';
export { injectSwipeMotion, type SwipeMotion } from './swipe-dismiss/swipe-motion';
export {
  type DisabledClickGuardConfig,
  injectDisabledClickGuard,
} from './synthetic-activation/disabled-click-guard';
export {
  injectSyntheticActivation,
  type SyntheticActivation,
  type SyntheticActivationConfig,
} from './synthetic-activation/synthetic-activation';
export {
  type ForTableCellHandle,
  type ForTableRowHandle,
  TABLE_REGISTRATION_CONTEXT,
  TABLE_ROW_REGISTRATION_CONTEXT,
  type TableRegistrationContext,
  type TableRowRegistrationContext,
  type TableVirtualRow,
  type TableVirtualRowNavigation,
  type TableVirtualWindow,
} from './table-registration/table-registration';
export {
  injectAmbientDirection,
  injectReflectedDirection,
  injectTextDirection,
} from './text-direction/text-direction';
export {
  assertVirtualizedSelectionFollowsFocusSupported,
  isRangeSelectShortcut,
  resolveListTypeahead,
  throwUnsupportedVirtualizedRangeSelect,
} from './typeahead/list-typeahead';
export { findTypeaheadMatch, foldTypeaheadText } from './typeahead/match-options';
export { injectTypeahead, type Typeahead } from './typeahead/typeahead';
export {
  assertInputBound,
  type BoundEntry,
  boundEntries,
  isUnset,
  type Unset,
  unsetInput,
} from './unset-input/unset-input';
export {
  createVetoableEvent,
  createVetoableNativeEvent,
  emitVetoableEvent,
  emitVetoableNativeEvent,
  injectVetoableEmitter,
  type VetoableEvent,
  type VetoableNativeEvent,
} from './vetoable-event/vetoable-event';
export {
  type CommittedPositionQuery,
  resolveCommittedPosition,
} from './virtualized-navigator/virtualized-committed-position';
export {
  VirtualizedNavigator,
  type VirtualizedNavigatorDeps,
} from './virtualized-navigator/virtualized-navigator';
export {
  runVirtualizedNavigatorBridge,
  type VirtualizedNavigatorBridgeDeps,
  type VirtualizedNavigatorBridgeTarget,
} from './virtualized-navigator/virtualized-navigator-bridge';
export {
  VirtualizedResume,
  type VirtualizedResumeEntry,
} from './virtualized-navigator/virtualized-resume';
export { ForVisuallyHidden } from './visually-hidden/visually-hidden';
