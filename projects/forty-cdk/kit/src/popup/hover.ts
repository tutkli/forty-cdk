import { DestroyRef, inject } from '@angular/core';

import { isHoverCapablePointer } from 'forty-cdk/core';
import {
  attachPointerGrace,
  buildSubmenuGracePolygon,
  type Point,
  resolveGraceSide,
} from 'forty-cdk/core-anchored';

import { host } from '../host/host';
import type { Popup } from './popup';

/**
 * What the popups opened from one surface share, so that they do not open over each other.
 *
 * @experimental It can change in any version.
 */
export interface HoverGroup {
  /** What to run when the pointer is no longer on its way to one of them. */
  next: (() => void) | null;
  /** Whether the pointer is on its way to one of them. */
  crossing: boolean;
}

/**
 * How {@link hover} behaves.
 *
 * @experimental It can change in any version.
 */
export interface HoverOptions {
  /** How long the pointer rests on the trigger before it opens, in milliseconds. */
  readonly openDelay: () => number;
  /** How long it stays open once the pointer leaves, in milliseconds. */
  readonly closeDelay: () => number;
  /** How long the pointer may take to go from the trigger to the surface, in milliseconds. */
  readonly grace: () => number;
  /** Shared by the popups that open from the same surface. */
  readonly group?: HoverGroup;
}

/**
 * Opens and closes one popup by hover.
 *
 * @experimental It can change in any version.
 */
export interface Hover {
  /** Makes the element the one the pointer opens it from, while `when` says so. */
  trigger(when?: () => boolean): void;
  /** Makes the element the one that keeps it open while the pointer is over it. */
  surface(): void;
  /** Forgets what the pointer was about to do. */
  cancel(): void;
}

/**
 * Relates the mouse to a popup: resting on its trigger opens it, and leaving both closes it, except
 * while the pointer goes straight from one to the other. Call it in an injection context.
 *
 * @experimental It can change in any version.
 */
export function hover(target: Popup, options: HoverOptions): Hover {
  const group = options.group ?? { next: null, crossing: false };
  let opening: ReturnType<typeof setTimeout> | undefined;
  let closing: ReturnType<typeof setTimeout> | undefined;
  let endGrace: (() => void) | null = null;
  let arrive: (() => void) | null = null;

  const stay = (): void => {
    clearTimeout(closing);
    closing = undefined;
    endGrace?.();
  };
  const leaveTrigger = (): void => {
    clearTimeout(opening);
    opening = undefined;
    if (group.next === arrive) {
      group.next = null;
    }
  };
  const cancel = (): void => {
    leaveTrigger();
    stay();
  };
  const closeSoon = (): void => {
    if (target.open() && closing === undefined) {
      closing = setTimeout(() => {
        closing = undefined;
        target.hide('hover');
      }, options.closeDelay());
    }
  };
  const cross = (from: Point): void => {
    const surface = target.surface()?.element;
    const trigger = target.trigger()?.element;
    if (!surface || !trigger) {
      closeSoon();
      return;
    }
    stay();
    const rect = surface.getBoundingClientRect();
    const side = resolveGraceSide(trigger.getBoundingClientRect(), rect);
    const missed = (): void => {
      endGrace?.();
      closeSoon();
      const { next } = group;
      group.next = null;
      next?.();
    };
    const area = buildSubmenuGracePolygon(from, rect, side);
    const detach = attachPointerGrace(surface.ownerDocument, area, missed);
    const timer = setTimeout(missed, options.grace());
    group.crossing = true;
    endGrace = () => {
      endGrace = null;
      group.crossing = false;
      clearTimeout(timer);
      detach();
    };
  };
  inject(DestroyRef).onDestroy(cancel);

  return {
    cancel,
    trigger: (when = () => true) => {
      const self = host();
      self.on('pointerenter', (event) => {
        if (!isHoverCapablePointer(event) || !when()) {
          return;
        }
        stay();
        arrive = () => {
          if (!target.open() && opening === undefined) {
            opening = setTimeout(() => {
              opening = undefined;
              target.show(event, self);
            }, options.openDelay());
          }
        };
        if (group.crossing) {
          group.next = arrive;
        } else {
          arrive();
        }
      });
      self.on('pointerleave', (event) => {
        if (isHoverCapablePointer(event)) {
          leaveTrigger();
          if (target.open()) {
            cross({ x: event.clientX, y: event.clientY });
          }
        }
      });
    },
    surface: () => {
      const self = host();
      self.on('pointerenter', (event) => {
        if (isHoverCapablePointer(event)) {
          stay();
        }
      });
      self.on('pointerleave', (event) => {
        if (isHoverCapablePointer(event)) {
          leaveTrigger();
          closeSoon();
        }
      });
    },
  };
}
