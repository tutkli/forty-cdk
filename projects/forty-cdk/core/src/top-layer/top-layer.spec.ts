import { TestBed } from '@angular/core/testing';

import { TopLayer } from './top-layer';

type Popover = Partial<Pick<HTMLElement, 'hidePopover' | 'showPopover'>>;

describe('TopLayer', () => {
  const proto = HTMLElement.prototype as Popover;
  let painted: string[] = [];
  let added: HTMLElement[] = [];

  beforeEach(() => {
    painted = [];
    added = [];
    proto.showPopover = function (this: HTMLElement) {
      painted.push(this.id);
    };
    proto.hidePopover = function (this: HTMLElement) {
      painted = painted.filter((id) => id !== this.id);
    };
  });

  afterEach(() => {
    added.forEach((element) => element.remove());
    delete proto.showPopover;
    delete proto.hidePopover;
  });

  function add(id: string, parent: Element = document.body): HTMLElement {
    const element = document.createElement('div');
    element.id = id;
    parent.append(element);
    added.push(element);
    return element;
  }

  function show(id: string): () => void {
    const surface = add(id);
    surface.showPopover();
    return TestBed.inject(TopLayer).enter(surface);
  }

  const join = (element: HTMLElement, above?: Element): (() => void) =>
    TestBed.inject(TopLayer).join(element, above);
  const keepInFront = (element: HTMLElement): void =>
    TestBed.runInInjectionContext(() => TestBed.inject(TopLayer).keepInFront(element));

  it('touches no element while there is no surface', () => {
    const toasts = add('toasts');
    keepInFront(toasts);
    join(toasts);
    const popover = add('popover');
    join(popover);

    expect(painted).toEqual([]);
    expect(toasts.outerHTML).toBe('<div id="toasts"></div>');
    expect(popover.outerHTML).toBe('<div id="popover"></div>');
  });

  it('puts an overlay in front of the surface shown before it, and of no other', () => {
    show('list');
    join(add('popover'));
    show('menu');

    expect(painted).toEqual(['list', 'popover', 'menu']);
  });

  it('stops once the surface is gone, unless an overlay in front of it is still there', () => {
    const hide = show('list');
    const close = join(add('dialog'));
    hide();
    join(add('popover'))();
    close();
    join(add('late'));

    expect(painted).toEqual(['list', 'dialog', 'popover']);
  });

  it('keeps toasts and tooltips in front of what opens, tooltips over toasts', () => {
    const toasts = add('toasts');
    keepInFront(toasts);
    join(toasts);
    show('list');
    const tooltip = add('tooltip');
    keepInFront(tooltip);
    join(tooltip);
    join(add('dialog'));

    expect(painted).toEqual(['list', 'dialog', 'toasts', 'tooltip']);
  });

  it('keeps a dialog over a backdrop that arrives after it', () => {
    show('list');
    const dialog = add('dialog');
    join(dialog);
    join(add('backdrop'), dialog);

    expect(painted).toEqual(['list', 'backdrop', 'dialog']);
  });

  it('leaves alone an overlay in a container, or one that is already a popover', () => {
    show('list');
    const contained = add('contained', add('frame'));
    join(contained);
    const own = add('own');
    own.setAttribute('popover', 'auto');
    join(own);

    expect(painted).toEqual(['list']);
    expect(contained.hasAttribute('popover')).toBe(false);
    expect(own.getAttribute('popover')).toBe('auto');
  });
});
