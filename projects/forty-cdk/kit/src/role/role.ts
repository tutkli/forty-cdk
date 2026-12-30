import { type AttributeValue, host } from '../host/host';

/**
 * How many there are, mounted or not: `'unknown'` while some are still to be found.
 *
 * @experimental It can change in any version.
 */
export type Total = number | 'unknown';

/**
 * What every role takes.
 *
 * @experimental It can change in any version.
 */
export interface CommonStates {
  /** Accessible name, for a widget with no visible label. */
  readonly label?: () => string | null;
  /** Whether it can be used. */
  readonly disabled?: () => boolean;
}

/**
 * What the roles with an axis take.
 *
 * @experimental It can change in any version.
 */
export interface OrientableStates extends CommonStates {
  /** Axis it runs along. */
  readonly orientation?: () => 'horizontal' | 'vertical';
}

/**
 * What the roles that hold a form value take.
 *
 * @experimental It can change in any version.
 */
export interface FormFieldStates extends CommonStates {
  /** Whether its value can be read but not changed. */
  readonly readonly?: () => boolean;
  /** Whether it needs a value. */
  readonly required?: () => boolean;
  /** Whether its value is reported as wrong. */
  readonly invalid?: () => boolean;
  /** Whether its value is still being checked. */
  readonly busy?: () => boolean;
}

/**
 * The ARIA states each role takes. A state the role requires is not optional here.
 *
 * @experimental It can change in any version.
 */
export interface RoleStates {
  /** Options of which one is checked. */
  radiogroup: OrientableStates & FormFieldStates;
  /** One option of a `radiogroup`. */
  radio: CommonStates & { readonly checked: () => boolean };
  /** The tabs of a set of panels. */
  tablist: OrientableStates;
  /** One tab. `controls` is the id of its panel. */
  tab: CommonStates & {
    readonly selected: () => boolean;
    readonly controls?: () => string | null;
  };
  /** The panel of a tab, named by it. */
  tabpanel: CommonStates & {
    readonly labelledby: () => string | null;
    readonly hidden?: () => boolean;
  };
  /** A field that opens a list. */
  combobox: FormFieldStates;
  /** A list to choose from. */
  listbox: OrientableStates & {
    readonly labelledby?: () => string | null;
    readonly multiselectable?: () => boolean;
  };
  /** One choice of a `listbox`. */
  option: CommonStates & {
    readonly selected: () => boolean;
    /** Its position from 1, when only part of them is mounted. */
    readonly posinset?: () => number | null;
    /** How many there are, when only part of them is mounted. */
    readonly setsize?: () => Total | null;
  };
  /** A list of actions. */
  menu: OrientableStates & { readonly labelledby?: () => string | null };
  /** A menu that is always shown. */
  menubar: OrientableStates;
  /** One action. */
  menuitem: CommonStates;
  /** An action that turns something on or off. */
  menuitemcheckbox: CommonStates & { readonly checked: () => boolean };
  /** An action of which one of its group is on. */
  menuitemradio: CommonStates & { readonly checked: () => boolean };
  /** A hierarchy. */
  tree: OrientableStates & { readonly multiselectable?: () => boolean };
  /** One node of a `tree`. */
  treeitem: CommonStates & {
    /** Its depth, from 1. */
    readonly level: () => number;
    /** Its position from 1 among its siblings. */
    readonly posinset: () => number | null;
    /** How many siblings there are, itself included. */
    readonly setsize: () => Total | null;
    /** `null` when nothing hangs from it. */
    readonly expanded: () => boolean | null;
    /** `null` when it cannot be selected. */
    readonly selected?: () => boolean | null;
    readonly checked?: () => boolean | 'mixed' | null;
  };
  /** Controls that share a tab stop. */
  toolbar: OrientableStates;
  /** A window over the page. */
  dialog: Pick<CommonStates, 'label'> & {
    readonly labelledby?: () => string | null;
    readonly describedby?: () => string | null;
  };
  /** A description of the element that points at it. */
  tooltip: Pick<CommonStates, 'label'>;
  /** Elements that belong together. */
  group: CommonStates & { readonly invalid?: () => boolean; readonly busy?: () => boolean };
}

const CONSUMER_FIRST: ReadonlySet<string> = /* @__PURE__ */ new Set([
  'label',
  'labelledby',
  'controls',
]);
const ABOUT_OTHERS: ReadonlySet<string> = /* @__PURE__ */ new Set(['posinset', 'setsize']);
const REPORTED_WHEN_FALSE: ReadonlySet<string> = /* @__PURE__ */ new Set([
  'checked',
  'expanded',
  'selected',
]);

/**
 * Gives the element a role together with the ARIA states that role takes, while `when` says so.
 *
 * @experimental It can change in any version.
 */
export function role<R extends keyof RoleStates>(
  name: R,
  states: RoleStates[R],
  when: () => boolean = () => true,
): void {
  const self = host();
  self.attr('role', () => (when() ? name : null));
  for (const [state, value] of Object.entries(states) as [string, () => AttributeValue][]) {
    const read = (): AttributeValue => (when() ? value() : null);
    const attribute = `aria-${state}`;
    if (CONSUMER_FIRST.has(state)) {
      self.attr(attribute, () => read() || null);
    } else if (ABOUT_OTHERS.has(state)) {
      self.shared(attribute, () => {
        const value = read();
        return value === 'unknown' ? -1 : value;
      });
    } else {
      self.state(attribute, () => {
        const value = read();
        return value === false && !REPORTED_WHEN_FALSE.has(state) ? null : value;
      });
    }
  }
}
