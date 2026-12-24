import { EventPhase } from '@angular/core/primitives/event-dispatch';

import { cancelDefault, claimKey, isReplayedEvent } from './event-replay';

function dispatchKey(key: string, host: HTMLElement): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  host.dispatchEvent(event);
  return event;
}

function replayedKey(key: string, tag = 'div', attributes: Record<string, string> = {}) {
  const host = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    host.setAttribute(name, value);
  }
  const event = dispatchKey(key, host);
  Object.defineProperty(event, 'target', { value: host });
  Object.defineProperty(event, 'eventPhase', { value: EventPhase.REPLAY });
  Object.defineProperty(event, 'preventDefault', {
    value: () => {
      throw new Error('`preventDefault` called during event replay.');
    },
  });
  return event;
}

describe('event replay', () => {
  it('recognises the phase Angular marks a replayed event with', () => {
    expect(isReplayedEvent(replayedKey('ArrowDown'))).toBe(true);
    expect(isReplayedEvent(dispatchKey('ArrowDown', document.createElement('div')))).toBe(false);
  });

  it('marks a replayed event as prevented without calling the method that throws', () => {
    const event = replayedKey('ArrowDown');
    expect(() => cancelDefault(event)).not.toThrow();
    expect(event.defaultPrevented).toBe(true);
  });

  it('cancels a live event', () => {
    const event = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    cancelDefault(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('claims every live key', () => {
    for (const key of ['Enter', ' ', 'Tab', 'Backspace', 'ArrowDown']) {
      expect(claimKey(dispatchKey(key, document.createElement('button')))).toBe(true);
    }
  });

  it('declines a replayed key the browser already handled', () => {
    expect(claimKey(replayedKey('Enter', 'button'))).toBe(false);
    expect(claimKey(replayedKey(' ', 'button'))).toBe(false);
    expect(claimKey(replayedKey('Enter', 'a', { href: '#' }))).toBe(false);
    expect(claimKey(replayedKey(' ', 'input', { type: 'checkbox' }))).toBe(false);
    expect(claimKey(replayedKey('Backspace', 'input'))).toBe(false);
    expect(claimKey(replayedKey('Tab'))).toBe(false);
  });

  it('claims a replayed key the browser does nothing with', () => {
    expect(claimKey(replayedKey('Enter'))).toBe(true);
    expect(claimKey(replayedKey(' ', 'a', { href: '#' }))).toBe(true);
    expect(claimKey(replayedKey('ArrowDown', 'button'))).toBe(true);
    expect(claimKey(replayedKey('Backspace'))).toBe(true);
  });
});
