import { findTypeaheadMatch, injectTypeahead } from 'forty-cdk/core';

import { host } from '../host/host';
import { warnIfPressedFirst } from '../host/order';
import type { Items } from '../items/items';

/**
 * Where {@link typeahead} searches from, and what it does with a match.
 *
 * @experimental It can change in any version.
 */
export interface TypeaheadOptions {
  /** Index the user is on. A first letter searches after it, and longer text from it. */
  readonly from: (event: KeyboardEvent) => number;
  /** Called with the index that matches what was typed. */
  readonly onMatch: (index: number) => void;
  /** Whether this key searches. */
  readonly when?: (event: KeyboardEvent) => boolean;
}

/**
 * Finds an enabled item of a list by the text the user types on the element. Apply it before
 * {@link activate}, so that a space inside a search is not a press.
 *
 * @experimental It can change in any version.
 */
export function typeahead<T>(
  list: () => Items<T>,
  { from, onMatch, when }: TypeaheadOptions,
): void {
  const self = host();
  if (typeof ngDevMode === 'undefined' || ngDevMode) {
    warnIfPressedFirst(self);
  }
  const typed = injectTypeahead();
  self.on('keydown', (event) => {
    if (when?.(event) === false || !typed.handle(event)) {
      return false;
    }
    const entries = list().known();
    const match = findTypeaheadMatch(
      entries,
      { buffer: typed.buffer(), repeated: typed.isRepeatedChar(), anchorIndex: from(event) },
      (entry) => entry.search(),
      (entry) => entry.disabled,
    );
    if (match) {
      onMatch(entries.indexOf(match));
    }
    return true;
  });
}
