import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';

import { pointerEvent, pressKey } from 'forty-cdk/testing';

import { dragStartFromPress, renderHost } from '../../../src/test-utils';
import { item, items } from '../items/items';
import { drag, type DragGesture, dragHandle, type DragRow } from './drag';

@Directive({ selector: '[songs]' })
class Songs {
  readonly on = signal(true);
  readonly taboo = signal<string | null>(null);
  readonly locked = signal<string | null>(null);
  readonly log: string[] = [];
  readonly list = items<string>();
  readonly drag = drag<string, number>(this.list, {
    when: this.on,
    canLift: (song) => song !== this.locked(),
    accepts: (song, target) => this.taboo() !== `${song}@${target}`,
    aim: (rows, gesture, _song, target) => this.#aim(rows, gesture, target),
    onLift: (song) => this.log.push(`lift ${song}`),
    onEnd: (song) => this.log.push(`end ${song}`),
    onDrop: (song, target) => this.log.push(`drop ${song} at ${target}`),
    announce: {
      lift: (name) => `Lifted ${name}`,
      move: (name, target) => `Moved ${name} to ${target}`,
      drop: (name, target) => `Dropped ${name} at ${target}`,
      cancel: (name) => `Cancelled ${name}`,
      refuse: (name) => `Refused ${name}`,
    },
  });

  #aim(rows: readonly DragRow<string>[], gesture: DragGesture, target: number | null) {
    switch (gesture.type) {
      case 'lift':
        return gesture.at;
      case 'point':
        return Math.min(rows.length, Math.max(0, Math.round((gesture.to.y - gesture.from.y) / 10)));
      case 'key': {
        const step = { ArrowDown: 1, ArrowUp: -1 }[gesture.event.key];
        return step ? Math.min(rows.length, Math.max(0, target! + step)) : null;
      }
      default:
        return target;
    }
  }
}

@Directive({ selector: '[song]' })
class Song {
  readonly value = input.required<string>({ alias: 'song' });
  readonly off = input(false);

  constructor() {
    item(inject(Songs).list, { value: this.value, disabled: this.off });
  }
}

@Directive({ selector: '[grip]', host: { '[style.touch-action]': 'grip.handleTouchAction()' } })
class Grip {
  readonly off = input(false);
  readonly grip = dragHandle(inject(Songs).drag, this.off);
}

@Component({
  imports: [Songs, Song, Grip],
  template: `
    @if (shown()) {
      <ul songs>
        <li song="ay" data-testid="ay">Ay</li>
        <li song="be" data-testid="be"><i grip data-testid="grip" aria-hidden="true">#</i>Be</li>
        <li song="ce" data-testid="ce" [off]="true">Ce</li>
        <li song="de" data-testid="de">De</li>
      </ul>
    }
    <button data-testid="outside">Outside</button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class SongsHost {
  readonly shown = signal(true);
  readonly songs = viewChild.required(Songs);
}

const said = (politeness: 'polite' | 'assertive'): string =>
  document.querySelector(`[aria-live="${politeness}"]`)?.textContent ?? '';
const copy = (): HTMLElement | null => document.querySelector('[data-for-drag-preview]');

async function mount() {
  const { instance, query, flush } = renderHost(SongsHost);
  await flush();
  const songs = instance.songs();
  const at = (id: string): HTMLElement => query(`[data-testid="${id}"]`)!;
  const pointer = async (type: string, target: EventTarget, y: number, init = {}) => {
    target.dispatchEvent(pointerEvent(type, { clientX: 10, clientY: y, ...init }));
    await flush();
  };
  return {
    instance,
    songs,
    at,
    flush,
    press: (id: string, init = {}) => pointer('pointerdown', at(id), 100, init),
    move: (y: number) => pointer('pointermove', document, y),
    release: (y: number) => pointer('pointerup', document, y),
    lift: async (id: string) => {
      at(id).focus();
      pressKey(at(id), 'Enter', { shiftKey: true });
      await flush();
    },
    key: async (key: string, init = {}) => {
      const event = pressKey(document.activeElement as HTMLElement, key, init);
      await flush();
      return event;
    },
  };
}

describe('drag', () => {
  afterEach(() => {
    document.querySelectorAll('[aria-live], [data-for-drag-preview]').forEach((el) => el.remove());
  });

  it('lifts, moves and drops with the keyboard, and says so', async () => {
    const { songs, lift, key } = await mount();
    await lift('ay');
    expect(songs.drag.current()).toEqual({ item: 'ay', target: 0, accepted: true });
    expect(said('assertive')).toBe('Lifted Ay');

    await key('ArrowDown');
    expect(songs.drag.current()?.target).toBe(1);
    expect(said('polite')).toBe('Moved Ay to 1');

    await key(' ');
    expect(songs.drag.current()).toBeNull();
    expect(songs.log).toEqual(['lift ay', 'end ay', 'drop ay at 1']);
    expect(said('assertive')).toBe('Dropped Ay at 1');
  });

  it.each(['Escape', 'Tab'])('cancels with %s', async (pressed) => {
    const { songs, lift, key } = await mount();
    await lift('de');
    expect(songs.drag.current()?.target).toBe(3);
    await key(pressed);
    expect(songs.drag.current()).toBeNull();
    expect(songs.log).toEqual(['lift de', 'end de']);
    expect(said('assertive')).toBe('Cancelled De');
  });

  it('keeps the other keys from the items while one is lifted', async () => {
    const { songs, at, lift } = await mount();
    const heard = vi.fn();
    at('ay').addEventListener('keydown', heard);
    await lift('ay');
    pressKey(at('ay'), 'x');
    pressKey(at('ay'), 'ArrowDown', { altKey: true });
    expect(heard).not.toHaveBeenCalled();
    expect(songs.drag.current()?.target).toBe(0);
  });

  it('cancels when focus leaves the list, and not on a focusout that stays in it', async () => {
    const { songs, at, lift, flush } = await mount();
    await lift('ay');
    at('ay').dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await flush();
    expect(songs.drag.current()).not.toBeNull();

    at('outside').focus();
    await flush();
    expect(songs.drag.current()).toBeNull();
    expect(songs.log).toEqual(['lift ay', 'end ay']);
  });

  it('drops with the pointer, with a copy under it, and swallows the click', async () => {
    const { songs, at, press, move, release } = await mount();
    const clicked = vi.fn();
    at('de').addEventListener('click', clicked);
    await press('de');
    await move(102);
    expect(songs.drag.current()).toBeNull();

    await move(120);
    expect(songs.drag.current()?.target).toBe(2);
    expect(copy()?.textContent).toBe('De');

    await release(110);
    expect(songs.log).toEqual(['lift de', 'end de', 'drop de at 1']);
    expect(copy()).toBeNull();

    at('de').dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 10, clientY: 110 }));
    expect(clicked).not.toHaveBeenCalled();
  });

  it('drags an item with a handle only from it, and binds its touch-action', async () => {
    const { songs, at, press, move, release, flush } = await mount();
    await press('be');
    await move(120);
    expect(songs.drag.current()).toBeNull();
    await release(120);

    await press('grip');
    await move(120);
    expect(songs.drag.current()?.item).toBe('be');
    await release(120);

    expect(at('grip').style.touchAction).toBe('none');
    songs.on.set(false);
    await flush();
    expect(at('grip').style.touchAction).toBe('');
  });

  it('cancels a pointer drag with Escape', async () => {
    const { songs, press, move, key } = await mount();
    await press('ay');
    await move(120);
    await key('Escape');
    expect(songs.log).toEqual(['lift ay', 'end ay']);
    expect(copy()).toBeNull();
  });

  it('says nothing of a press that never moved and is taken away', async () => {
    const { songs, press } = await mount();
    await press('ay');
    document.dispatchEvent(pointerEvent('pointercancel'));
    expect(songs.log).toEqual([]);
    expect(said('assertive')).toBe('');
  });

  it('refuses a drop that is not accepted', async () => {
    const { songs, lift, key } = await mount();
    songs.taboo.set('ay@1');
    await lift('ay');
    await key('ArrowDown');
    expect(songs.drag.current()?.accepted).toBe(false);
    expect(said('polite')).toBe('Refused Ay');

    await key('Enter');
    expect(songs.log).toEqual(['lift ay', 'end ay']);
    expect(said('assertive')).toBe('Refused Ay');
  });

  it('lifts nothing that is disabled, not allowed, or while it is off', async () => {
    const { songs, lift, press, move, release } = await mount();
    songs.locked.set('de');
    const tryAll = async (id: string): Promise<void> => {
      await lift(id);
      await press(id);
      await move(120);
      await release(120);
    };
    await tryAll('ce');
    await tryAll('de');
    songs.on.set(false);
    await tryAll('ay');
    expect(songs.log).toEqual([]);
  });

  it('cancels the keyboard drag when another item is pressed, and not when it is the same', async () => {
    const { songs, lift, press, release } = await mount();
    await lift('ay');
    await press('ay');
    await release(100);
    expect(songs.drag.current()?.item).toBe('ay');
    await press('de');
    expect(songs.drag.current()).toBeNull();
  });

  it('leaves nothing behind when the list is destroyed during a drag', async () => {
    const { instance, songs, press, move, flush } = await mount();
    await press('ay');
    await move(120);
    expect(copy()).not.toBeNull();
    instance.shown.set(false);
    await flush();
    expect(copy()).toBeNull();
    expect(songs.log).toEqual(['lift ay']);
    await move(140);
    expect(songs.log).toEqual(['lift ay']);
  });

  it.each(['ay', 'grip'])('cancels the native drag of a press on %s', async (id) => {
    const { at } = await mount();
    expect(dragStartFromPress(at(id)).defaultPrevented).toBe(true);
  });
});
