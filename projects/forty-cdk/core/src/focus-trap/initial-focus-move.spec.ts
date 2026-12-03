import { isInitialFocusMove, runInitialFocusMove } from './initial-focus-move';

describe('runInitialFocusMove', () => {
  it('marks focus as an initial focus move only while the move runs', () => {
    const seen: boolean[] = [];
    const button = document.createElement('button');
    button.addEventListener('focus', () => seen.push(isInitialFocusMove()));
    document.body.appendChild(button);
    try {
      runInitialFocusMove(() => button.focus());
      button.blur();
      button.focus();
    } finally {
      button.remove();
    }

    expect(seen).toEqual([true, false]);
  });

  it('returns what the move returns', () => {
    expect(runInitialFocusMove(() => 42)).toBe(42);
  });

  it('stays marked through a nested move and clears after the outer one', () => {
    const seen: boolean[] = [];

    runInitialFocusMove(() => {
      runInitialFocusMove(() => seen.push(isInitialFocusMove()));
      seen.push(isInitialFocusMove());
    });
    seen.push(isInitialFocusMove());

    expect(seen).toEqual([true, true, false]);
  });

  it('clears the mark when the move throws', () => {
    expect(() =>
      runInitialFocusMove(() => {
        throw new Error('boom');
      }),
    ).toThrow('boom');

    expect(isInitialFocusMove()).toBe(false);
  });
});
