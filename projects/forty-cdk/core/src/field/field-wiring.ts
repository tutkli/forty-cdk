import { DestroyRef, effect, ElementRef, inject, InjectionToken, type Signal } from '@angular/core';

import { composedParentElement } from '../composed-tree/composed-tree';
import {
  contributeDescribedBy,
  type DescribedByContribution,
} from '../host-attributes/described-by-owner';
import {
  claimReplacedAttribute,
  type ReplacedAttributeClaim,
} from '../host-attributes/replaced-attribute-owner';
import { isServerGenerated, markServerGenerated } from '../host-attributes/server-generated';

/**
 * A validation error a form control reports to its surrounding `[forField]`.
 * Signal Forms' `ValidationError` is assignable to it.
 */
export interface FieldValidationError {
  /** Identifies the kind of error, such as `'required'`. */
  readonly kind: string;
  /** Human-readable message, when the validator supplied one. */
  readonly message?: string;
}

/**
 * A form control's contribution to its surrounding `[forField]`. The control
 * exposes the signals the field needs to reflect state (`data-invalid` etc.)
 * and to gate the error region; `host` is the wiring target for `id` and the
 * `aria-*` association attributes.
 */
export interface FieldControlHandle {
  /**
   * The control's host element. Default target of `id` / `aria-*` wiring and
   * of the label click, unless {@link labelledElement} nominates a distinct
   * element.
   */
  readonly host: HTMLElement;
  /**
   * The element that should carry the field's `aria-*` association, when it
   * differs from {@link host}. For primitives whose host is a non-interactive
   * wrapper (`<div forSelect>`, `<div forCombobox>`) this nominates the
   * focusable control inside it (the trigger button / `role="combobox"` input),
   * which registers after the field wiring runs — hence a signal. When omitted
   * or resolving to `null` the field falls back to {@link host} (the
   * host-is-the-control case, e.g. `ForListbox` or a native
   * `<input forFieldControl>`).
   *
   * This nominates the **association** target only. Where focus should land on
   * a label click is {@link focus}'s job, because the two diverge on a
   * composite: a segmented date / time field names its whole `role="group"` on
   * this channel and focuses one spinbutton inside it.
   */
  readonly labelledElement?: Signal<HTMLElement | null>;
  /**
   * The element a label press clicks and focuses, when it differs from the
   * association target. A picker-anatomy `[forCombobox]` nominates its trigger
   * here: while its panel is open the association moves onto the search input
   * inside it, but the label keeps toggling the panel through the trigger.
   * When omitted or resolving to `null` the label activates the association
   * target.
   */
  readonly activationTarget?: Signal<HTMLElement | null>;
  /**
   * Moves focus into the control, when it exposes an entry point of its own
   * (`FormValueControl.focus`). The field prefers this over focusing the
   * association target on a label click, because a composite root is not
   * focusable: `[forDateField]` & friends host a `role="group"` whose real
   * entry point is the first editable segment. Omitted by controls whose
   * association target is itself focusable, where the field focuses that
   * element directly.
   */
  readonly focus?: (options?: FocusOptions) => void;
  /**
   * The id already host-bound on {@link labelledElement} (the Select trigger's
   * `triggerId`, the Combobox input's `inputId`). The field adopts it as its
   * `controlId` so the label's `for` points at the focusable control and the
   * primitive's own `aria-labelledby` (e.g. on the listbox content) stays in
   * sync. Only meaningful alongside `labelledElement`.
   */
  readonly labelledElementId?: Signal<string | undefined>;
  /** Reflected by the field as `data-invalid` and gates the error region. */
  readonly invalid?: Signal<boolean>;
  /** Reflected by the field as `data-required`. */
  readonly required?: Signal<boolean>;
  /** Reflected by the field as `data-disabled`. */
  readonly disabled?: Signal<boolean>;
  /** Reflected by the field as `data-touched`. */
  readonly touched?: Signal<boolean>;
  /** Validation errors surfaced by Signal Forms; read by `ForFieldError`. */
  readonly errors?: Signal<readonly FieldValidationError[]>;
  /**
   * Whether a composite control around this one currently stands in for it —
   * a field-anatomy `[forDatePicker]` adopting its `[forDateField]`. While
   * `true` the field neither resolves this handle as its control nor wires its
   * association attributes onto it; the adopting composite registers its own
   * handle and nominates this control's host as its labelled element.
   */
  readonly adopted?: Signal<boolean>;
}

/**
 * Coordination contract owned by the `ForField` root. The label, description,
 * and error pieces register with it and read the generated ids; the control
 * (via `injectFieldWiring`) registers its handle and consumes the resolved
 * `aria-*` ids.
 */
export interface ForFieldContext {
  /** Id assigned to the control (a label's `for` points here). */
  readonly controlId: Signal<string>;
  /** Id of the label element. */
  readonly labelId: Signal<string>;
  /** Id of the description element. */
  readonly descriptionId: Signal<string>;
  /** Id of the error element. */
  readonly errorId: Signal<string>;
  /** Resolved `aria-labelledby` for the control (label id, or null). */
  readonly labelledBy: Signal<string | null>;
  /** Resolved `aria-describedby` (description id, plus error id when invalid). */
  readonly describedBy: Signal<string | null>;
  /** Resolved `aria-errormessage` (error id when present and invalid, else null). */
  readonly errorMessageId: Signal<string | null>;
  /** Whether the registered control is currently invalid. */
  readonly invalid: Signal<boolean>;
  /** Whether the registered control is required. */
  readonly required: Signal<boolean>;
  /** Whether the registered control is disabled. */
  readonly disabled: Signal<boolean>;
  /** Whether the registered control has been touched. */
  readonly touched: Signal<boolean>;
  /** The currently registered control handle, or null. */
  readonly control: Signal<FieldControlHandle | null>;
  /**
   * The element a label press activates: the control's
   * {@link FieldControlHandle.activationTarget} when it nominates one, else
   * the element carrying the association. `null` while no control is
   * registered.
   */
  readonly activationTarget: Signal<HTMLElement | null>;
  /** The host elements of the registered `[forLabel]`s, in registration order. */
  readonly labelElements: Signal<readonly HTMLElement[]>;
  /**
   * Register the control whose state the field reflects. A field exposes a
   * single `controlId` (not an id list), so one control per `[forField]` is the
   * supported shape — group several under a `[forFieldset]`. Registrations are
   * tracked so unmounting one of several accidental duplicates falls back to the
   * previous still-mounted control; a duplicate is flagged with a dev-mode
   * warning.
   */
  registerControl(handle: FieldControlHandle): void;
  /** Remove a previously registered control. */
  unregisterControl(handle: FieldControlHandle): void;
  /**
   * Register a label's host element; returns an unregister callback. A static
   * `id` on the host is adopted as the `labelId`. The field
   * exposes a single `labelId` (not an id list), so one `[forLabel]` per field
   * is the supported shape. Registrations are **counted** (not a boolean) so
   * unmounting one of several accidental duplicates never drops the association
   * while another is still mounted; a duplicate is flagged with a dev-mode
   * warning.
   */
  registerLabel(element: HTMLElement): () => void;
  /** Register a description's host element; returns an unregister callback. A static `id` on the host is adopted as the `descriptionId`. Counted, single `[forFieldDescription]` per field — see {@link registerLabel}. */
  registerDescription(element: HTMLElement): () => void;
  /** Register an error region's host element; returns an unregister callback. A static `id` on the host is adopted as the `errorId`. Counted, single `[forFieldError]` per field — see {@link registerLabel}. */
  registerError(element: HTMLElement): () => void;
  /**
   * Forward a click to the registered control, then move focus into it — the
   * same outcome a native `<label for>` produces through the browser's
   * click-forwarding (toggling a checkbox / switch, activating a button). Used
   * by a `[forLabel]` the browser will not forward for: a non-`<label>` host,
   * which has no native `for` forwarding at all, and a native `<label>` whose
   * `for` resolves to an element other than the {@link activationTarget} (the
   * `role="group"` of a segmented date / time field, the search input of an
   * open picker-anatomy combobox), so label-click activation stays consistent
   * across host shapes and control anatomies.
   */
  clickControl(): void;
}

/**
 * Injection token for the surrounding `ForField` coordination contract.
 * Resolves to `null` under a field boundary (`[forFieldBoundary]` and every
 * overlay surface that can host a control), so inject it with
 * `{ optional: true }` and treat `null` as "no field".
 */
export const FOR_FIELD_CONTEXT = new InjectionToken<ForFieldContext | null>('FOR_FIELD_CONTEXT');

const INTERACTIVE_CONTENT = 'a[href], button, input, select, textarea, summary, [tabindex]';

/**
 * Wires the calling directive's host element to a surrounding `[forField]`,
 * if one exists. When there is no ancestor field this is a near-zero-cost
 * no-op (a single optional DI lookup), so every `FormUiControlBase` subclass
 * can call it unconditionally and gain field support for free.
 *
 * When a field is present it:
 * - registers the control handle so the field can reflect `data-*` state,
 *   gate its error region, and focus the control on label click;
 * - reflects `id` (only if the target has none — the field owns the id a
 *   label's `for` points at), `aria-labelledby`, and `aria-errormessage` on
 *   the target, kept in sync via a single `effect`. A **static**
 *   `aria-labelledby` / `aria-errormessage` the consumer wrote on the target
 *   **replaces** the field's value (a name has one owner) and is restored
 *   verbatim on teardown, so the field never erases or overrides it. When
 *   another library piece also names the target, the one registered first
 *   keeps the attribute, and dev mode warns;
 * - **composes** `aria-describedby`: any value the consumer set statically on
 *   the target is captured on first wiring and preserved, with the field's own
 *   description / error ids appended after it — so a `aria-describedby="hint"`
 *   is never clobbered, and it is restored verbatim when the control (or the
 *   target) is torn down. Ids another library piece contributes to the same
 *   element (a tooltip trigger on the control) are kept beside the field's.
 *
 * The wiring target is the host by default, or the handle's
 * {@link FieldControlHandle.labelledElement} when it nominates a distinct
 * focusable control (Select trigger / Combobox input) inside a non-interactive
 * wrapper host. That element registers after this runs, so the effect tracks it
 * reactively and migrates the attributes (clearing the previously-targeted
 * element) once it appears.
 *
 * Imperative DOM writes (mirroring `FormUiControlBase`'s `data-*` reflection)
 * so the caller's declarative `host: { ... }` block stays free of these
 * attributes.
 *
 * @param handle The control's state signals (all optional). `host` is filled
 *   in from the calling directive's `ElementRef`. Pass `labelledElement` to
 *   target a child control instead of the host.
 */
export function injectFieldWiring(handle: Omit<FieldControlHandle, 'host'> = {}): void {
  const field = inject(FOR_FIELD_CONTEXT, { optional: true });
  if (!field) {
    return;
  }

  const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const fullHandle: FieldControlHandle = { host: el, ...handle };
  field.registerControl(fullHandle);
  inject(DestroyRef).onDestroy(() => field.unregisterControl(fullHandle));

  const labelledElement = handle.labelledElement;
  const adopted = handle.adopted;
  let previousTarget: HTMLElement | null = null;
  let ownsId = false;
  let association: FieldAssociation | null = null;

  effect(() => {
    // Resolve the wiring target: the nominated focusable element when a
    // `labelledElement` is declared, else the host. A declared-but-unresolved
    // labelled element (its directive registers after this runs) yields `null`
    // here, and we wire nothing — never the wrapper host — until it appears.
    const target = adopted?.() ? null : labelledElement ? labelledElement() : el;

    if (previousTarget !== target) {
      if (previousTarget) {
        releaseTarget(previousTarget, ownsId, field.controlId());
        ownsId = false;
      }
      association?.release();
      association = target ? associate(target, field) : null;
      previousTarget = target;
    }

    if (!target) {
      return;
    }

    if (!target.getAttribute('id')) {
      target.setAttribute('id', field.controlId());
      markServerGenerated(target, 'id');
      ownsId = true;
    } else if (isServerGenerated(target, 'id')) {
      ownsId = true;
    }
    association?.write();
  });

  inject(DestroyRef).onDestroy(() => {
    if (previousTarget) {
      releaseTarget(previousTarget, ownsId, field.controlId());
    }
    association?.release();
  });
}

interface FieldAssociation {
  write(): void;
  release(): void;
}

/**
 * Claims the target's `aria-labelledby` and `aria-errormessage` and contributes
 * to its `aria-describedby`, each through the attribute's per-element owner, so
 * a consumer's static value and any other library piece's are kept.
 */
function associate(target: HTMLElement, field: ForFieldContext): FieldAssociation {
  const parts: ReadonlyArray<ReplacedAttributeClaim | DescribedByContribution> = [
    claimReplacedAttribute(target, 'aria-labelledby', () => field.labelledBy()),
    contributeDescribedBy(target, () => field.describedBy()),
    claimReplacedAttribute(target, 'aria-errormessage', () => field.errorMessageId()),
  ];
  return {
    write: () => parts.forEach((part) => part.write()),
    release: () => parts.forEach((part) => part.release()),
  };
}

/**
 * Drops the field-owned `id` from a previously-targeted element when this
 * helper set it, so an arbitrary foreign `labelledElement` is left clean once
 * the control is destroyed or the target migrates.
 */
function releaseTarget(target: HTMLElement, ownsId: boolean, controlId: string): void {
  if (ownsId && target.getAttribute('id') === controlId) {
    target.removeAttribute('id');
  }
}

export function crossesInteractiveContent(target: Node | null, boundary: Element): boolean {
  for (let node = target; node !== null && node !== boundary; node = composedParentElement(node)) {
    if (node.nodeType === node.ELEMENT_NODE && (node as Element).matches(INTERACTIVE_CONTENT)) {
      return true;
    }
  }
  return false;
}

/** The name a popup takes from its control; at most one of the two resolves. */
export interface ControlName {
  /** Ids for the popup's `aria-labelledby`: what labels the control, else the control itself. */
  labelledBy(): string | null;
  /** Text for the popup's `aria-label`: the control's own `aria-label`, when nothing labels it. */
  label(): string | null;
}

/**
 * Resolves the name of a popup labelled by its control.
 *
 * An `aria-labelledby` pointing at the control does not reliably yield the control's own name: its
 * `aria-labelledby` is not followed, and browsers skip the `aria-label` of a `role="combobox"` in
 * favor of its value. So the popup takes the source of that name instead of a reference to the control.
 *
 * Must be invoked in an injection context.
 */
export function injectControlName(
  control: () => HTMLElement | null,
  id: () => string | null,
): ControlName {
  const field = inject(FOR_FIELD_CONTEXT, { optional: true, skipSelf: true });
  const labels = (): string | null => {
    const element = control();
    const labelsControl =
      element !== null &&
      (field?.activationTarget() === element || field?.control()?.labelledElement?.() === element);
    const fieldLabel = labelsControl ? field.labelledBy() : null;
    return element?.getAttribute('aria-labelledby') || fieldLabel || null;
  };
  const label = (): string | null =>
    labels() ? null : control()?.getAttribute('aria-label')?.trim() || null;
  return { label, labelledBy: () => labels() ?? (label() ? null : id() || null) };
}

export function injectFieldLabelExemption(
  exempt: () => readonly Element[],
): (target: Node) => readonly Element[] {
  const field = inject(FOR_FIELD_CONTEXT, { optional: true, skipSelf: true });
  if (!field) {
    return exempt;
  }
  return (target) => {
    const elements = exempt();
    const control = field.activationTarget();
    if (control === null || !elements.includes(control)) {
      return elements;
    }
    const labels = field
      .labelElements()
      .filter((label) => !crossesInteractiveContent(target, label));
    return [...elements, ...labels];
  };
}
