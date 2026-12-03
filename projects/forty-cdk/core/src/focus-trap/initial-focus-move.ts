let depth = 0;

/**
 * Runs `move` as the initial focus an overlay moves in as part of opening, so a
 * focus listener reached synchronously from it can tell that focus from one the
 * user caused through {@link isInitialFocusMove}.
 *
 * @returns What `move` returns.
 */
export function runInitialFocusMove<T>(move: () => T): T {
  depth++;
  try {
    return move();
  } finally {
    depth--;
  }
}

/**
 * Whether the focus being handled right now is the initial focus an overlay
 * moves in as part of opening. Only meaningful from a `focus` / `focusin`
 * listener, which the browser dispatches synchronously from `.focus()`.
 */
export function isInitialFocusMove(): boolean {
  return depth > 0;
}
