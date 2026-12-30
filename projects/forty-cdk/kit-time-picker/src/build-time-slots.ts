import { secondsOfDay, timeSentinel } from 'forty-cdk/core';
import { type TimeCapableDateAdapter } from 'forty-cdk/date-adapter';

/**
 * The time granularity at which the picker operates.
 *
 * @experimental It can change in any version.
 */
export type TimePickerGranularity = 'hour' | 'minute' | 'second';

/**
 * A single generated time slot in the listbox.
 *
 * @experimental It can change in any version.
 * @typeParam D The adapter's date-time type.
 */
export interface ForTimeSlot<D> {
  /** Stable identifier for use as the `track` expression in `@for`. Value is `'slot-' + totalSeconds`. */
  readonly id: string;
  /**
   * The date-time value this slot represents, anchored to a fixed DST-stable
   * sentinel date. The consumer grafts this wall-clock time onto the real
   * selected date at commit time.
   */
  readonly value: D;
  /** Display label formatted via the active adapter and the resolved format options. */
  readonly label: string;
  /**
   * Whether this slot is the selected one. At most one slot is selected: the slot the value falls
   * in at step resolution when that slot shares the value's `granularity` bucket, else the first
   * slot of that bucket.
   */
  readonly selected: boolean;
  /** Whether this slot is disabled because its time-of-day falls outside `[minTime, maxTime]`. */
  readonly disabled: boolean;
}

/**
 * Configuration bag for {@link buildTimeSlots}.
 *
 * @experimental It can change in any version.
 * @typeParam D The adapter's date-time type.
 */
export interface BuildTimeSlotsConfig<D> {
  readonly adapter: TimeCapableDateAdapter<D>;
  /** The currently committed value, or `null` when nothing is selected. */
  readonly selected: D | null;
  /** Lower bound (inclusive). Only the time-of-day component is considered. `null` = start-of-day. */
  readonly minTime: D | null;
  /** Upper bound (inclusive). Only the time-of-day component is considered. `null` = end-of-day. */
  readonly maxTime: D | null;
  /** Slot interval in whole minutes. Clamped to ≥ 1. */
  readonly step: number;
  readonly granularity: TimePickerGranularity;
  /** `Intl.DateTimeFormat` options for the slot label. */
  readonly formatOptions: Intl.DateTimeFormatOptions;
  /** BCP 47 locale for the slot label; the runtime default when omitted. */
  readonly locale?: string;
}

export function timeOfDaySeconds<D>(
  adapter: TimeCapableDateAdapter<D>,
  d: D,
  granularity: TimePickerGranularity,
): number {
  const h = adapter.getHours(d);
  if (granularity === 'hour') {
    return h * 3600;
  }
  if (granularity === 'minute') {
    return h * 3600 + adapter.getMinutes(d) * 60;
  }
  return secondsOfDay(adapter, d);
}

const GRANULARITY_SECONDS: Readonly<Record<TimePickerGranularity, number>> = {
  hour: 3600,
  minute: 60,
  second: 1,
};

function stepSecondsOf(step: number): number {
  return Math.max(1, Math.round(step)) * 60;
}

/**
 * Time of day, in seconds, of the one slot `value` selects, or `null` when no slot shares its
 * `granularity` bucket. Prefers the slot the value falls in at step resolution, so a step finer
 * than the granularity still marks a single option.
 */
export function selectedSlotSeconds<D>(
  adapter: TimeCapableDateAdapter<D>,
  value: D,
  step: number,
  granularity: TimePickerGranularity,
): number | null {
  const stepSeconds = stepSecondsOf(step);
  const size = GRANULARITY_SECONDS[granularity];
  const valueSeconds = secondsOfDay(adapter, value);
  const bucketStart = Math.floor(valueSeconds / size) * size;
  const floored = Math.floor(valueSeconds / stepSeconds) * stepSeconds;
  if (floored >= bucketStart) {
    return floored;
  }
  const first = Math.ceil(bucketStart / stepSeconds) * stepSeconds;
  return first < bucketStart + size ? first : null;
}

/**
 * A generated slot before selection is applied, keyed by its time of day in seconds. Its `value`
 * object is the one every {@link ForTimeSlot} built from it carries.
 */
export interface BaseTimeSlot<D> {
  readonly seconds: number;
  readonly id: string;
  readonly value: D;
  readonly label: string;
  readonly disabled: boolean;
}

/** Generates the full-day slot list without the selection, so a value change leaves it alone. */
export function buildBaseTimeSlots<D>(
  config: Omit<BuildTimeSlotsConfig<D>, 'selected' | 'granularity'>,
): readonly BaseTimeSlot<D>[] {
  const { adapter, minTime, maxTime, step, formatOptions, locale } = config;
  const anchor = timeSentinel(adapter);
  const stepSeconds = stepSecondsOf(step);
  const minSec = minTime !== null ? timeOfDaySeconds(adapter, minTime, 'second') : null;
  const maxSec = maxTime !== null ? timeOfDaySeconds(adapter, maxTime, 'second') : null;

  const slots: BaseTimeSlot<D>[] = [];
  for (let t = 0; t < 86400; t += stepSeconds) {
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const s = t % 60;
    const value = adapter.setTime(anchor, h, m, s);
    const label = adapter.format(value, formatOptions, locale);
    const disabled = (minSec !== null && t < minSec) || (maxSec !== null && t > maxSec);
    slots.push({ seconds: t, id: `slot-${t}`, value, label, disabled });
  }
  return slots;
}

/**
 * Applies the selection to a base slot list. A slot of `previous` whose `selected` flag is
 * unchanged is returned as is, so only the slots the selection left or reached are new objects.
 *
 * @param previous The list this function returned for the same `base`, if any.
 */
export function applySlotSelection<D>(
  base: readonly BaseTimeSlot<D>[],
  selectedSeconds: number | null,
  previous?: readonly ForTimeSlot<D>[],
): readonly ForTimeSlot<D>[] {
  return base.map((slot, index) => {
    const selected = slot.seconds === selectedSeconds;
    const prior = previous?.[index];
    if (prior !== undefined && prior.selected === selected) {
      return prior;
    }
    const { id, value, label, disabled } = slot;
    return { id, value, label, selected, disabled };
  });
}

/**
 * Generates the full-day slot list for a {@link ForTimePicker}.
 *
 * Slots span the full 24-hour day (00:00:00 up to but not past 24:00). Each slot's
 * `disabled` flag is `true` when its time-of-day falls outside `[minTime, maxTime]`
 * — slots are never omitted, following the WAI-ARIA option convention for disabled
 * items.
 *
 * Every slot value is anchored to a fixed DST-stable sentinel date so wall-clock
 * times never collide on a spring-forward day; the consumer grafts the picked
 * time onto the real selected date at commit.
 *
 * Pure function: no signals, no DOM, no side effects.
 *
 * @experimental It can change in any version.
 */
export function buildTimeSlots<D>(config: BuildTimeSlotsConfig<D>): readonly ForTimeSlot<D>[] {
  const { adapter, selected, step, granularity } = config;
  const selectedSec =
    selected !== null ? selectedSlotSeconds(adapter, selected, step, granularity) : null;
  return applySlotSelection(buildBaseTimeSlots(config), selectedSec);
}
