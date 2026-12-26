import type { Signal } from '@angular/core';

import {
  type FloatingAlign,
  type FloatingFallbackAxisSideDirection,
  floatingPositioner,
  type FloatingSide,
  itemAlignedPositioner,
} from 'forty-cdk/core-anchored';

import type { Popup } from './popup';

/**
 * Where to put a surface. Everything is optional: by default, below and centred.
 *
 * @experimental It can change in any version.
 */
export interface BesideOptions {
  /** Side of the reference it goes to. Default `'bottom'`. */
  readonly side?: Signal<FloatingSide | undefined>;
  /** Alignment along that side. Default `'center'`. */
  readonly align?: Signal<FloatingAlign | undefined>;
  /** Gap to the reference, in pixels. Default `0`. */
  readonly sideOffset?: Signal<number | undefined>;
  /** Displacement along the side, in pixels. Default `0`. */
  readonly alignOffset?: Signal<number | undefined>;
  /** Whether it changes side or shifts to stay in the viewport. Default `true`. */
  readonly avoidCollisions?: Signal<boolean>;
  /** Pixels it keeps from the edge of the viewport. */
  readonly collisionPadding?: Signal<number>;
  /** Side of the other axis to try when it fits on neither side of this one. Default `'none'`. */
  readonly fallbackAxisSideDirection?: Signal<FloatingFallbackAxisSideDirection>;
  /** Whether it stays put at the edge of the viewport instead of shifting: `'always'`. */
  readonly sticky?: Signal<'partial' | 'always' | false>;
  /** Whether the surface carries `data-detached` while its reference is scrolled out of view. */
  readonly hideWhenDetached?: Signal<boolean>;
  /** Whether it is clipped until its first position is known. Default `true`. */
  readonly clipUntilPositioned?: Signal<boolean>;
  /** Called each time it opens, once it is in place. */
  readonly onFirstPosition?: () => void;
}

/**
 * Where to put a list over its reference.
 *
 * @experimental It can change in any version.
 */
export interface OverOptions {
  /** The element that goes on top of the reference, or `null` for the first enabled option. */
  readonly selectedOption: Signal<HTMLElement | null>;
  /** Pixels it keeps from the edge of the viewport. Default `8`. */
  readonly collisionPadding?: Signal<number>;
  /** Called each time it opens, once it is in place, instead of scrolling the option into view. */
  readonly onFirstPosition?: () => void;
}

/**
 * Places a surface beside what its popup refers to, on the side that has room.
 *
 * @experimental It can change in any version.
 */
export const beside =
  (options: BesideOptions = {}) =>
  ({ open, reference }: Popup): void =>
    floatingPositioner({ ...options, open, reference, portal: false }).attach();

/**
 * Places a list over what its popup refers to, with the selected item on top of it.
 *
 * @experimental It can change in any version.
 */
export const over =
  (options: OverOptions) =>
  ({ open, reference }: Popup): void =>
    itemAlignedPositioner({ ...options, open, reference, portal: false }).attach();
