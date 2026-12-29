import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  inject,
  input,
  type InputSignal,
  signal,
  viewChild,
} from '@angular/core';

import { type Unset, unsetInput } from 'forty-cdk/core';
import { pointerEvent, pressKey } from 'forty-cdk/testing';

import { dragStartFromPress, renderHost } from '../../../src/test-utils';
import { item, items } from '../items/items';
import { linear, virtualFocus } from '../focus/focus';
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

@Directive({ selector: '[numbers]', host: { tabindex: '0' } })
class Numbers {
  readonly scrolled: number[] = [];
  readonly dropped: string[] = [];
  readonly order = signal(Array.from({ length: 100 }, (_, index) => `n${index}`));
  readonly list = items<string>({
    from: this.order,
    text: (value) => `Number ${value.slice(1)}`,
    scrollTo: (index) => this.scrolled.push(index),
    tabStop: () => false,
    auto: () => true,
  });
  readonly rows: DragRow<string>[][] = [];
  readonly drag = drag<string, number>(this.list, {
    aim: (rows, gesture, _value, target) => {
      this.rows.push([...rows]);
      return gesture.type === 'lift'
        ? gesture.at
        : gesture.type === 'key'
          ? gesture.event.key === 'End'
            ? rows.length
            : null
          : target;
    },
    shows: (target) => target,
    onDrop: (value, target) => {
      this.dropped.push(`${value}@${target}`);
      this.order.update((all) => {
        const others = all.filter((other) => other !== value);
        return [...others.slice(0, target), value, ...others.slice(target)];
      });
    },
    announce: {
      lift: (name) => `Lifted ${name}`,
      move: (name, target) => `Moved ${name} to ${target}`,
      drop: (name, target) => `Dropped ${name} at ${target}`,
      cancel: (name) => `Cancelled ${name}`,
      refuse: (name) => `Refused ${name}`,
    },
  });

  constructor() {
    virtualFocus(this.list, linear());
  }
}

@Directive({ selector: '[number]' })
class Num {
  readonly value: InputSignal<string | Unset> = input(unsetInput<string>(), { alias: 'number' });

  constructor() {
    item(inject(Numbers).list, { value: this.value });
  }
}

@Component({
  imports: [Numbers, Num],
  template: `
    <div numbers data-testid="numbers">
      @for (value of shown(); track value) {
        <div [number]="value" [attr.data-testid]="value">{{ value }}</div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class NumbersHost {
  readonly shown = signal(['n0', 'n1', 'n2']);
  readonly numbers = viewChild.required(Numbers);
}

describe('drag — a list of which only part is mounted', () => {
  afterEach(() => {
    document.querySelectorAll('[aria-live], [data-for-drag-preview]').forEach((el) => el.remove());
  });

  async function mountNumbers() {
    const { instance, query, flush } = renderHost(NumbersHost);
    await flush();
    const element = query<HTMLElement>('[data-testid="numbers"]')!;
    const numbers = instance.numbers();
    return {
      instance,
      numbers,
      flush,
      query,
      key: async (key: string, init = {}) => {
        element.focus();
        pressKey(element, key, init);
        await flush();
      },
    };
  }

  it('gives every row to the aim, without a box for the ones that are not mounted', async () => {
    const { numbers, key } = await mountNumbers();
    await key('Enter', { shiftKey: true });
    const rows = numbers.rows.at(-1)!;
    expect(rows).toHaveLength(99);
    expect(rows.filter(({ rect }) => rect).map(({ value }) => value)).toEqual(['n1', 'n2']);
  });

  it('shows where the keyboard goes, and leaves the user on the item it dropped', async () => {
    const { instance, numbers, key, flush } = await mountNumbers();
    await key('Enter', { shiftKey: true });
    await key('End');
    expect(numbers.scrolled).toEqual([99]);
    instance.shown.set(['n98', 'n99']);
    await flush();
    expect(numbers.drag.current()?.item).toBe('n0');

    await key(' ');
    expect(numbers.dropped).toEqual(['n0@99']);
    expect(numbers.list.at()).toBe(99);
    expect(said('assertive')).toBe('Dropped n0 at 99');
  });

  it('goes back to the lifted item when the keyboard cancels', async () => {
    const { instance, numbers, key, flush } = await mountNumbers();
    await key('Enter', { shiftKey: true });
    await key('End');
    instance.shown.set(['n98', 'n99']);
    await flush();
    await key('Escape');
    expect(numbers.scrolled).toEqual([99, 0]);
    expect(numbers.list.at()).toBe(0);
  });

  it('lifts an item that is not mounted, by the name it has in the list', async () => {
    const { numbers, key } = await mountNumbers();
    numbers.list.focused(50);
    await key('Enter', { shiftKey: true });
    expect(numbers.drag.current()?.item).toBe('n50');
    expect(numbers.scrolled).toEqual([50]);
    expect(said('assertive')).toBe('Lifted Number 50');
  });

  it('keeps a pointer drag whose item unmounts, and aims again after a scroll', async () => {
    const { instance, numbers, query, flush } = await mountNumbers();
    query('[data-testid="n0"]')!.dispatchEvent(
      pointerEvent('pointerdown', { clientX: 10, clientY: 100 }),
    );
    document.dispatchEvent(pointerEvent('pointermove', { clientX: 10, clientY: 120 }));
    await flush();
    const before = numbers.rows.length;
    await flush();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(numbers.rows.length).toBe(before);

    instance.shown.set(['n40', 'n41']);
    query('[data-testid="numbers"]')!.dispatchEvent(new Event('scroll'));
    await flush();
    expect(numbers.rows.length).toBe(before + 1);
    const mounted = numbers.rows.at(-1)!.filter(({ rect }) => rect);
    expect(mounted.map(({ value }) => value)).toEqual(['n40', 'n41']);

    document.dispatchEvent(pointerEvent('pointerup', { clientX: 10, clientY: 120 }));
    expect(numbers.dropped).toEqual(['n0@0']);
  });
});
