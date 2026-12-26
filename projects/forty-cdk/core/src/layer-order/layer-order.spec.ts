import { TestBed } from '@angular/core/testing';

import { fromSurfaceIn, LayerOrder, type OrderedLayer } from './layer-order';

function layer(element = document.createElement('div'), surface = false): OrderedLayer {
  return {
    element,
    contains: (node) => element.contains(node),
    owns: () => true,
    ...(surface ? { closedBy: () => false } : {}),
  };
}

describe('LayerOrder', () => {
  it('gives the overlays opened over one, the last one first', () => {
    const order = TestBed.inject(LayerOrder);
    const [first, second, third] = [layer(), layer(), layer()];
    order.enter(first);
    const leave = order.enter(second);
    order.enter(third);
    expect(order.above(first)).toEqual([third, second]);

    leave();
    leave();
    expect(order.above(first)).toEqual([third]);
    expect(order.above(second)).toEqual([]);
  });

  it('puts an overlay under the one it is told to', () => {
    const order = TestBed.inject(LayerOrder);
    const [child, parent] = [layer(), layer()];
    order.enter(child);
    order.enter(parent, child);

    expect(order.above(parent)).toEqual([child]);
  });

  it('puts an overlay under a surface of the kit written inside it', () => {
    const order = TestBed.inject(LayerOrder);
    const dialog = document.createElement('div');
    const inner = layer(dialog.appendChild(document.createElement('div')), true);
    const outer = layer(dialog);
    order.enter(inner);
    order.enter(outer);

    expect(order.above(outer)).toEqual([inner]);
  });

  it('finds a surface of the kit over a node, but not one under the overlay the node is in', () => {
    const order = TestBed.inject(LayerOrder);
    const dialog = layer();
    const node = dialog.element.appendChild(document.createElement('p'));
    order.enter(layer(undefined, true));
    expect(order.surfaceOver(node)).toBe(true);
    order.enter(dialog);
    expect(order.surfaceOver(node)).toBe(false);
    order.enter(layer());
    expect(order.surfaceOver(node)).toBe(false);

    order.enter(layer(undefined, true));
    expect(order.surfaceOver(node)).toBe(true);
  });

  it('is quiet until the outermost change ends, also when it throws', () => {
    const order = TestBed.inject(LayerOrder);
    const quiet = order.quietly(() => [order.quietly(() => order.quiet), order.quiet]);
    expect(quiet).toEqual([true, true]);
    expect(() =>
      order.quietly(() => {
        throw new Error('no');
      }),
    ).toThrow('no');

    expect(order.quiet).toBe(false);
  });
});

describe('fromSurfaceIn', () => {
  it('tells what bubbles from a surface inside an element, and not from the one it is in', () => {
    const outer = document.createElement('div');
    outer.innerHTML =
      '<div data-for-surface><p><b>text</b><i data-for-surface><u>item</u></i></p></div>';
    const cell = outer.querySelector('p')!;
    const from = (selector: string): boolean => {
      let heard = false;
      const listen = (event: Event) => (heard = fromSurfaceIn(cell, event));
      cell.addEventListener('click', listen, { once: true });
      outer.querySelector(selector)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      return heard;
    };

    expect([from('u'), from('i'), from('b')]).toEqual([true, true, false]);
  });
});
