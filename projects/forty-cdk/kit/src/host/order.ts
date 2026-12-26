import { fortyWarn } from 'forty-cdk/core';

import type { Host } from './host';

const PRESSED_WITH_SPACE = /* @__PURE__ */ new WeakSet<Host>();

/** Records that a trait of the element presses something with `Space`. */
export function pressesWithSpace(host: Host): void {
  PRESSED_WITH_SPACE.add(host);
}

/** Warns when a trait that takes `Space` as text is applied after one that presses with it. */
export function warnIfPressedFirst(host: Host): void {
  if (PRESSED_WITH_SPACE.has(host)) {
    fortyWarn({
      code: 'FORCDK-KIT-002',
      message: `<${host.element.localName}> applies typeahead() after a trait that presses with Space.`,
      cause:
        'Traits handle a key in the order they are applied, so a space typed inside a search presses the item instead.',
      fix: 'Apply typeahead() before activate() and opens().',
    });
  }
}
