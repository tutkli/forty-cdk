import { cancelDefault, claimKey, Collection, formatLocaleDigits } from 'forty-cdk/core';
import type {
  CalendarYearOption,
  CalendarYearRow,
  ForCalendarYearCellHandle,
} from './calendar-context';
import {
  calendarGridRowBounds,
  isCalendarActivationKey,
  resolveCalendarGridMove,
} from './calendar-keyboard';
import {
  type CalendarSubGridHost,
  type CalendarViewStrategy,
  resolveCalendarLocale,
} from './calendar-sub-grid';

const GRID_COLUMNS = 3;

/**
 * The year picker view's state machine (`view="year"`): a 3-column grid of an
 * aligned block of `yearBlockSize` years. Owns its cell registry, its `is*`
 * quartet (selected / today / focused / disabled), its table-driven keyboard
 * mover, and the per-view paging / focus the root composes as a
 * {@link CalendarViewStrategy}.
 *
 * Constructed directly by the root (`new CalendarYearNavigator(host)`); it
 * injects nothing of its own, mirroring how `SegmentEditor` is lifted out of the
 * date / time fields, but its cell `Collection` takes the ambient `DestroyRef`,
 * so the root builds it from a field initializer.
 *
 * @typeParam D The adapter's immutable date type.
 */
export class CalendarYearNavigator<D> implements CalendarViewStrategy {
  readonly #host: CalendarYearNavigatorHost<D>;
  readonly #cells = new Collection<ForCalendarYearCellHandle>();

  constructor(host: CalendarYearNavigatorHost<D>) {
    this.#host = host;
  }

  /** Rows of the year picker grid (3 columns) for the aligned block containing the visible year. */
  rows(): readonly CalendarYearRow[] {
    const start = this.#host.yearBlockStart();
    const size = this.#host.yearBlockSize();
    const locale = resolveCalendarLocale(this.#host);
    const years: CalendarYearOption[] = [];
    for (let i = 0; i < size; i++) {
      const value = start + i;
      years.push({
        value,
        label: formatLocaleDigits(value, 1, locale),
        disabled: this.#host.isYearDisabled(value),
      });
    }
    const rows: CalendarYearRow[] = [];
    for (let i = 0; i < years.length; i += GRID_COLUMNS) {
      rows.push({ key: `y-${i}`, years: years.slice(i, i + GRID_COLUMNS) });
    }
    return rows;
  }

  triggerLabel(): string {
    const start = this.#host.yearBlockStart();
    const end = start + this.#host.yearBlockSize() - 1;
    const locale = resolveCalendarLocale(this.#host);
    return `${formatLocaleDigits(start, 1, locale)} – ${formatLocaleDigits(end, 1, locale)}`;
  }

  isPreviousDisabled(): boolean {
    return this.#host.isYearDisabled(this.#host.yearBlockStart() - 1);
  }

  isNextDisabled(): boolean {
    return this.#host.isYearDisabled(this.#host.yearBlockStart() + this.#host.yearBlockSize());
  }

  page(direction: -1 | 1): void {
    this.#host.pageByYears(direction * this.#host.yearBlockSize());
  }

  focusActive(): boolean {
    return this.focusCell(this.#host.visibleYear());
  }

  isSelected(year: number): boolean {
    const value = this.#host.value();
    return value !== null && this.#host.adapter.getYear(value) === year;
  }

  isToday(year: number): boolean {
    return this.#host.adapter.getYear(this.#host.today()) === year;
  }

  isFocused(year: number): boolean {
    return year === this.#host.visibleYear();
  }

  handleKeydown(event: KeyboardEvent, fromYear: number): void {
    if (isCalendarActivationKey(event)) {
      if (claimKey(event)) {
        this.#host.selectYear(fromYear);
      }
      return;
    }
    const target = this.#resolveMove(event, fromYear);
    if (target === null) {
      return;
    }
    cancelDefault(event);
    this.#host.moveFocusedDate(this.#host.dateInMonth(target, this.#host.visibleMonthNumber()));
    this.#host.scheduleFocus(() => this.focusCell(this.#host.visibleYear()));
  }

  register(handle: ForCalendarYearCellHandle): void {
    this.#cells.register(handle);
  }

  unregister(handle: ForCalendarYearCellHandle): void {
    this.#cells.unregister(handle);
  }

  focusCell(year: number): boolean {
    const handle = this.#cells.items().find((cell) => cell.year() === year);
    if (!handle) {
      return false;
    }
    handle.host.focus();
    return true;
  }

  #resolveMove(event: KeyboardEvent, fromYear: number): number | null {
    const size = this.#host.yearBlockSize();
    const start = this.#host.yearBlockStart();
    const row = calendarGridRowBounds(fromYear, start, start + size - 1, GRID_COLUMNS);
    return resolveCalendarGridMove<number>(event, this.#host.dir() === 'rtl', {
      horizontal: (step) => fromYear + step,
      vertical: (step) => fromYear + step * GRID_COLUMNS,
      lineStart: () => row.start,
      lineEnd: () => row.end,
      pageBackward: () => fromYear - size,
      pageForward: () => fromYear + size,
    });
  }
}

/**
 * Root surface the {@link CalendarYearNavigator} reads / delegates to beyond
 * {@link CalendarSubGridHost}: the selected value plus the navigation and focus
 * primitives the grid hands back to the root.
 *
 * @typeParam D The adapter's immutable date type.
 */
export interface CalendarYearNavigatorHost<D> extends CalendarSubGridHost<D> {
  /** The selected value, or `null`. */
  readonly value: () => D | null;
  /** Drill into a year: navigate to it and switch to month view. */
  selectYear(year: number): void;
  /** Page the visible year by `step`, re-applying the intended day and clamping. */
  pageByYears(step: number): void;
  /**
   * Move the roving focused date to `date`, clamped into `[min, max]`, announcing
   * the new period when the active view's period changes.
   */
  moveFocusedDate(date: D): void;
  /** A date in (`year`, `month`) keeping the focused day clamped to the month length. */
  dateInMonth(year: number, month: number): D;
  /** Schedule `fn` to run after the next render (for post-re-render focus moves). */
  scheduleFocus(fn: () => void): void;
}
