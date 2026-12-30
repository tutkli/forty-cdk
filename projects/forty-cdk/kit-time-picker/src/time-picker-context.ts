import { computed, inject, InjectionToken, type Signal } from '@angular/core';

import { assertRootContext, orphanContextError, unresolvedRootError } from 'forty-cdk/core';

import type { PopupReason } from 'forty-cdk/kit';
import type { ForTimePicker } from './time-picker';

/**
 * What the pieces of a TimePicker read from its root.
 *
 * @experimental It can change in any version.
 */
export type ForTimePickerContext<D = unknown> = ForTimePicker<D>;

/**
 * The time the user is on when the list opens. `'selected'` is the first one without a selection.
 *
 * @experimental It can change in any version.
 */
export type ForTimePickerInitialFocus = 'first' | 'last' | 'selected';

/**
 * Which piece is the control. `'trigger'`: the trigger, which shows the value. `'field'`: a
 * `[forTimeField]` inside, with the trigger as a plain button.
 *
 * @experimental It can change in any version.
 */
export type ForTimePickerAnatomy = 'trigger' | 'field';

/**
 * The root of the TimePicker a piece belongs to.
 *
 * Provide it with `useExisting`, naming the root itself or a subclass of it.
 *
 * @experimental It can change in any version.
 */
export const FOR_TIME_PICKER_CONTEXT = new InjectionToken<ForTimePickerContext>(
  'FOR_TIME_PICKER_CONTEXT',
);

/**
 * Why a picker closed, as `popup.closedBy()` says it. Besides the reasons of every popup:
 *
 * - `'select'`: a time was chosen.
 * - `'programmatic'`: your code closed it with this reason. The library never gives it.
 *
 * @experimental It can change in any version.
 */
export type ForTimePickerCloseReason = Exclude<PopupReason, 'hover'> | 'select' | 'programmatic';

/** The TimePicker around the element being constructed. */
export function injectTimePicker<D = unknown>(piece: string): ForTimePicker<D> {
  const picker = inject(FOR_TIME_PICKER_CONTEXT, { optional: true });
  if (!picker) {
    throw orphanContextError({
      code: 'FORCDK-KIT-TIME-PICKER-001',
      piece,
      root: '[forTimePicker]',
      token: 'FOR_TIME_PICKER_CONTEXT',
    });
  }
  assertRootContext({
    entryPoint: 'kit-time-picker',
    token: 'FOR_TIME_PICKER_CONTEXT',
    root: '[forTimePicker]',
    piece,
    probe: () => picker.popup.show,
  });
  return picker as unknown as ForTimePicker<D>;
}

/** The TimePicker given explicitly, else the one around the element. */
export function injectTimePickerOr<D>(
  explicit: () => ForTimePicker<D> | '',
): Signal<ForTimePicker<D>> {
  const around = inject(FOR_TIME_PICKER_CONTEXT, {
    optional: true,
  }) as unknown as ForTimePicker<D> | null;
  return computed(() => {
    const picker = explicit() || around;
    if (!picker) {
      throw unresolvedRootError({
        code: 'FORCDK-KIT-TIME-PICKER-002',
        trigger: '[forTimePickerTrigger]',
        root: '[forTimePicker]',
        token: 'FOR_TIME_PICKER_CONTEXT',
        exportAs: 'forTimePicker',
      });
    }
    assertRootContext({
      entryPoint: 'kit-time-picker',
      token: 'FOR_TIME_PICKER_CONTEXT',
      root: '[forTimePicker]',
      piece: 'ForTimePickerTrigger',
      probe: () => picker.popup.show,
    });
    return picker;
  });
}
