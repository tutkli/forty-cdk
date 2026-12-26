import { installPopoverPolyfill } from './popover';

type PopoverMethods = Partial<Pick<HTMLElement, 'hidePopover' | 'showPopover'>>;

const proto = HTMLElement.prototype as PopoverMethods;

describe('installPopoverPolyfill', () => {
  let surface: HTMLElement;

  beforeEach(() => {
    surface = document.createElement('div');
    surface.setAttribute('popover', 'manual');
    surface.innerHTML = '<button>one</button>';
    document.body.append(surface);
  });

  afterEach(() => surface.remove());

  it('shows a popover so that what is inside takes focus, and hides it again', () => {
    const restore = installPopoverPolyfill();
    try {
      surface.showPopover();
      expect(getComputedStyle(surface).display).toBe('block');
      surface.querySelector('button')!.focus();
      expect(document.activeElement).toBe(surface.querySelector('button'));

      surface.hidePopover();
      expect(getComputedStyle(surface).display).toBe('none');
    } finally {
      restore();
    }
  });

  it('deletes on restore what it installed', () => {
    installPopoverPolyfill()();

    expect('showPopover' in HTMLElement.prototype).toBe(false);
    expect('hidePopover' in HTMLElement.prototype).toBe(false);
  });

  it('leaves the methods already there in place, also on restore', () => {
    const show = vi.fn();
    proto.showPopover = show;
    try {
      const restore = installPopoverPolyfill();
      expect(proto.showPopover).toBe(show);
      expect(typeof proto.hidePopover).toBe('function');
      restore();

      expect(proto.showPopover).toBe(show);
      expect('hidePopover' in HTMLElement.prototype).toBe(false);
    } finally {
      delete proto.showPopover;
    }
  });
});
