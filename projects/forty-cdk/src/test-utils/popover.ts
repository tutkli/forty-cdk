import { installPopoverPolyfill } from 'forty-cdk/testing';

/** Installs the popover methods jsdom lacks around each test of the file or `describe` calling it. */
export function stubPopover(): void {
  let restore: () => void;
  beforeEach(() => {
    restore = installPopoverPolyfill();
  });
  afterEach(() => restore());
}
