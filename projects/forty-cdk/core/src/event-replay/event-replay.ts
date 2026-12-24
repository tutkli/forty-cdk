const REPLAY_EVENT_PHASE = 101;

/**
 * Elements on which the browser gives a key an effect of its own that the page
 * observes separately: a `click`, an edit or a focus move.
 */
const NATIVELY_HANDLED_ON: Readonly<Record<string, string>> = {
  Enter: 'button, a[href]',
  ' ': 'button, input',
  Backspace: 'input',
  Tab: '*',
};

/**
 * Whether `event` was dispatched before hydration and is being replayed by
 * Angular (`withEventReplay()`, which incremental hydration turns on too).
 *
 * The browser has already run the default action of such an event, and Angular
 * makes its `preventDefault()` and `composedPath()` throw. Angular marks it with
 * `EventPhase.REPLAY`, a value no browser assigns to `eventPhase`.
 */
export function isReplayedEvent(event: Event): boolean {
  return event.eventPhase === REPLAY_EVENT_PHASE;
}

/**
 * `event.preventDefault()` for an event that may be a replayed one. On a
 * replayed event it cannot undo the default action, but `defaultPrevented`
 * still becomes `true`, so an ancestor handler can tell the event was consumed.
 */
export function cancelDefault(event: Event): void {
  if (isReplayedEvent(event)) {
    Event.prototype.preventDefault.call(event);
    return;
  }
  event.preventDefault();
}

/**
 * {@link cancelDefault} for a key whose default action the caller replaces with
 * its own. Returns whether the caller must still act: `false` for a replayed key
 * the browser already handled. `Enter` on a `<button>` has fired a `click` that
 * is replayed as well, so acting on both would activate twice, and `Tab` has
 * already moved focus.
 */
export function claimKey(event: KeyboardEvent): boolean {
  cancelDefault(event);
  if (!isReplayedEvent(event)) {
    return true;
  }
  const selector = NATIVELY_HANDLED_ON[event.key];
  return selector === undefined || !(event.target as Element).matches(selector);
}
