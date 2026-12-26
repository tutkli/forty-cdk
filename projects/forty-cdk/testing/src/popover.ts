type PopoverMethods = Partial<Pick<HTMLElement, 'hidePopover' | 'showPopover'>>;

/**
 * Installs `showPopover()` and `hidePopover()` where the environment lacks them, and returns a
 * callback that removes them again.
 *
 * jsdom has neither, and its own stylesheet hides every `[popover]` element, so a surface of
 * `forty-cdk/kit` stays `display: none` in it and nothing inside can take focus. The stubs show and
 * hide the element. They say nothing about what is painted in front, which only a browser decides.
 *
 * A method already present is left alone, and the restore removes only what this call added:
 *
 * ```ts
 * let restorePopover: () => void;
 * beforeAll(() => (restorePopover = installPopoverPolyfill()));
 * afterAll(() => restorePopover());
 * ```
 */
export function installPopoverPolyfill(): () => void {
  const proto = HTMLElement.prototype as PopoverMethods;
  const lacksShow = typeof proto.showPopover !== 'function';
  const lacksHide = typeof proto.hidePopover !== 'function';
  if (lacksShow) {
    proto.showPopover = function (this: HTMLElement) {
      this.style.display = 'block';
    };
  }
  if (lacksHide) {
    proto.hidePopover = function (this: HTMLElement) {
      this.style.removeProperty('display');
    };
  }

  return () => {
    if (lacksShow) {
      delete proto.showPopover;
    }
    if (lacksHide) {
      delete proto.hidePopover;
    }
  };
}
