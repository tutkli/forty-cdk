import { provideZonelessChangeDetection } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { installPopoverPolyfill, pressKey, pressWithMouse } from 'forty-cdk/testing';

import { flush } from '../../../../forty-cdk/src/test-utils/flush';
import { KitPickerExample } from '../demos/kit/examples/picker.example';

describe('the piece the Kit page builds', () => {
  let restorePopover: () => void;
  let fixture: ComponentFixture<KitPickerExample>;
  let root: HTMLElement;

  beforeAll(() => {
    restorePopover = installPopoverPolyfill();
  });

  afterAll(() => restorePopover());

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    fixture = TestBed.createComponent(KitPickerExample);
    root = fixture.nativeElement as HTMLElement;
    document.body.append(root);
    await flush(fixture);
  });

  afterEach(() => root.remove());

  const trigger = () => root.querySelector<HTMLElement>('[appPickerTrigger]')!;
  const list = () => root.querySelector<HTMLElement>('[appPickerList]');
  const options = () => [...root.querySelectorAll<HTMLElement>('[role="option"]')];
  const press = async (key: string) => {
    pressKey(document.activeElement!, key);
    await flush(fixture);
  };
  const open = async () => {
    trigger().focus();
    await press('ArrowDown');
  };

  it('relates the button and the list, and names the list after the button', async () => {
    expect(trigger().getAttribute('aria-haspopup')).toBe('listbox');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');

    await open();

    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(list()!.id);
    expect(list()!.getAttribute('role')).toBe('listbox');
    expect(list()!.getAttribute('aria-labelledby')).toBe(trigger().id);
    expect(options().map((option) => option.getAttribute('aria-selected'))).toEqual([
      'false',
      'false',
      'false',
      'false',
    ]);
  });

  it('moves with the arrows, the ends and typing', async () => {
    await open();
    expect(document.activeElement).toBe(options()[0]);

    await press('ArrowDown');
    expect(document.activeElement).toBe(options()[1]);
    await press('End');
    expect(document.activeElement).toBe(options()[3]);
    await press('Home');
    expect(document.activeElement).toBe(options()[0]);
    await press('h');
    expect(document.activeElement).toBe(options()[2]);
  });

  it('picks with Enter, gives focus back and reopens on the pick', async () => {
    await open();
    await press('End');
    await press('Enter');

    expect(list()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(trigger().textContent?.trim()).toBe('Priority: Urgent');

    await open();
    expect(document.activeElement).toBe(options()[3]);
    expect(options()[3]!.getAttribute('aria-selected')).toBe('true');
  });

  it('picks with a press', async () => {
    pressWithMouse(trigger());
    await flush(fixture);
    pressWithMouse(options()[1]!);
    await flush(fixture);

    expect(list()).toBeNull();
    expect(trigger().textContent?.trim()).toBe('Priority: Medium');
  });

  it('closes with Escape and with a press outside, and picks nothing', async () => {
    await open();
    await press('Escape');
    expect(list()).toBeNull();
    expect(document.activeElement).toBe(trigger());

    await open();
    pressWithMouse(document.body);
    await flush(fixture);
    expect(list()).toBeNull();
    expect(trigger().textContent?.trim()).toBe('Priority: None');
  });
});
