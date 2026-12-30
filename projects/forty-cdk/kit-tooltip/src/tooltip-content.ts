import { computed, Directive } from '@angular/core';

import { composedClosest } from 'forty-cdk/core';
import { warnIfMountedWhileClosed } from 'forty-cdk/core-overlay';

import { arrow, beside, host, role, surface } from 'forty-cdk/kit';
import { injectTooltip } from './tooltip-context';

/** The elements that take their name from the text inside them. */
const NAMED_BY_CONTENT =
  'button, a[href], label, legend, summary, option, h1, h2, h3, h4, h5, h6, ' +
  '[role=button], [role=link], [role=heading], [role=checkbox], [role=radio], [role=switch], ' +
  '[role=tab], [role=option], [role=treeitem], [role^=menuitem]';

/**
 * The text of the tooltip. Render it inside `@if (tip.open())`.
 *
 * Inside an element that takes its name from its text, such as a button, a label or a menu item, it
 * is hidden from assistive technology so it does not become part of that name. The trigger is still
 * described by it. A press on it does not press that element either.
 *
 * @experimental It can change in any version.
 */
@Directive({
  selector: '[forTooltipContent]',
  exportAs: 'forTooltipContent',
  host: {
    '[attr.data-reduced-motion]': 'tooltip.reducedMotion() ? "" : null',
    '[style.pointer-events]': 'tooltip.hoverableContent() ? null : "none"',
  },
})
export class ForTooltipContent {
  private readonly tooltip = injectTooltip('ForTooltipContent');

  constructor() {
    const { tooltip } = this;
    const self = host();
    const isInName = (): boolean => {
      const { parentElement } = self.element;
      return !!parentElement && composedClosest(parentElement, NAMED_BY_CONTENT) !== null;
    };
    role('tooltip', {});
    self.attr('aria-hidden', () => (tooltip.open() && isInName() ? 'true' : null));
    self.on('click', (event) => {
      if (isInName()) {
        event.preventDefault();
        event.stopPropagation();
      }
    });
    surface(tooltip.popup, {
      place: (popup) =>
        beside({
          side: tooltip.side,
          align: tooltip.align,
          sideOffset: tooltip.sideOffset,
          alignOffset: tooltip.alignOffset,
          avoidCollisions: tooltip.avoidCollisions,
          collisionPadding: tooltip.collisionPadding,
          sticky: tooltip.sticky,
          hideWhenDetached: tooltip.hideWhenDetached,
          clipUntilPositioned: tooltip.clipUntilPositioned,
          arrow: arrow(tooltip.arrow.element, tooltip.arrowPadding),
        })({ ...popup, reference: computed(() => popup.trigger()?.element ?? null) }),
      focus: () => null,
      restore: () => false,
      passive: true,
    });
    tooltip.peek.surface();
    warnIfMountedWhileClosed({
      primitive: 'kit-tooltip',
      piece: '[forTooltipContent]',
      condition: 'tip.open()',
      open: tooltip.open,
    });
  }
}
