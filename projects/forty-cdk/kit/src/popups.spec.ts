import { Component, Directive, inject, signal, viewChild } from '@angular/core';

import { pressKey } from 'forty-cdk/testing';

import { flush, renderHost, stubPopover } from '../../src/test-utils';
import {
  beside,
  contextArea,
  item,
  items,
  linear,
  popup,
  role,
  rovingFocus,
  surface,
  trigger,
} from './public-api';

stubPopover();

@Directive({ selector: '[kitNotes]', exportAs: 'kitNotes' })
class Notes {
  readonly open = signal(false);
  readonly popup = popup(this.open, { primitive: 'kit', owner: '[kitNotes]', claimant: 'none' });
}

@Directive({ selector: '[kitNotesArea]' })
class NotesArea {
  constructor() {
    const notes = inject(Notes);
    contextArea(() => notes.popup);
  }
}

@Directive({ selector: '[kitNotesButton]' })
class NotesButton {
  constructor() {
    const notes = inject(Notes);
    trigger(() => notes.popup, { has: 'dialog' });
  }
}

@Directive({ selector: '[kitNotesCard]', host: { tabindex: '-1' } })
class NotesCard {
  constructor() {
    const notes = inject(Notes);
    surface(notes.popup, {
      place: beside({}),
      focus: () => notes.popup.surface()?.element ?? null,
      restore: (elsewhere) => !elsewhere,
    });
  }
}

@Component({
  imports: [Notes, NotesArea, NotesButton, NotesCard],
  template: `
    <div kitNotes #notes="kitNotes">
      <button kitNotesButton>Notes</button>
      <p kitNotesArea tabindex="-1">Text <a href="#a" id="link">link</a></p>
      @if (notes.open()) {
        <div kitNotesCard>Card</div>
      }
    </div>
  `,
})
class NotesHost {}

@Directive({ selector: '[kitBar]' })
class Bar {
  readonly list = items<string>();
  constructor() {
    role('toolbar', {});
    rovingFocus(this.list, linear());
  }
}

@Directive({ selector: '[kitBarButton]' })
class BarButton {
  constructor() {
    item(inject(Bar).list);
  }
}

@Component({
  imports: [Bar, BarButton],
  template: `
    <div kitBar>
      <button kitBarButton>One</button>
      @if (surface()) {
        <div data-for-surface><button id="inside">Inside</button></div>
      }
      @if (plain()) {
        <div><button id="plain">Plain</button></div>
      }
    </div>
  `,
})
class BarHost {
  readonly surface = signal(true);
  readonly plain = signal(true);
}

@Component({
  imports: [Notes, NotesArea, NotesButton, NotesCard],
  template: `
    <table>
      <tr kitNotes #notes="kitNotes">
        <td kitNotesArea>Text</td>
        <td><button kitNotesButton (click)="notes.popup.show()">Notes</button></td>
        <td id="last">Last</td>
        @if (notes.open()) {
          <div kitNotesCard>Card</div>
        }
      </tr>
    </table>
  `,
})
class RowHost {}

const card = (): HTMLElement | null => document.querySelector('[kitNotesCard]');

function rightClick(on: HTMLElement): void {
  const at = { bubbles: true, cancelable: true, button: 2, clientX: 30, clientY: 40 };
  on.dispatchEvent(new PointerEvent('pointerdown', at));
  on.dispatchEvent(new MouseEvent('contextmenu', at));
}

describe('kit: a context area', () => {
  it('opens any popup where the pointer was, and leaves the control unaware', async () => {
    const r = renderHost(NotesHost);
    const area = r.query<HTMLElement>('[kitNotesArea]')!;
    rightClick(area);
    await flush(r.fixture);

    expect(document.activeElement).toBe(card());
    expect(area.hasAttribute('aria-haspopup')).toBe(false);
    expect(area.getAttribute('data-state')).toBe('open');
    expect(r.query('[kitNotesButton]')!.getAttribute('aria-expanded')).toBe('true');
  });

  it('takes focus back to what had it inside the area', async () => {
    const r = renderHost(NotesHost);
    const link = r.query<HTMLElement>('#link')!;
    link.focus();
    pressKey(link, 'F10', { shiftKey: true });
    await flush(r.fixture);
    expect(document.activeElement).toBe(card());

    pressKey(card()!, 'Escape');
    await flush(r.fixture);

    expect(card()).toBeNull();
    expect(document.activeElement).toBe(link);
  });

  it('counts a press on it as outside', async () => {
    const r = renderHost(NotesHost);
    const area = r.query<HTMLElement>('[kitNotesArea]')!;
    rightClick(area);
    await flush(r.fixture);

    area.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
    await flush(r.fixture);

    expect(card()).toBeNull();
  });
});

describe('kit: a surface in a table row', () => {
  it('goes to the cell it was opened from, and leaves with it', async () => {
    const r = renderHost(RowHost);
    const area = r.query<HTMLElement>('[kitNotesArea]')!;
    rightClick(area);
    await flush(r.fixture);
    expect(card()!.parentElement).toBe(area);
    expect(document.activeElement).toBe(card());

    pressKey(card()!, 'Escape');
    await flush(r.fixture);
    expect(card()).toBeNull();
  });

  it('leaves what happens in it out of the area it is in', async () => {
    const r = renderHost(RowHost);
    rightClick(r.query<HTMLElement>('[kitNotesArea]')!);
    await flush(r.fixture);

    const again = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    card()!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 2 }));
    card()!.dispatchEvent(again);

    expect(again.defaultPrevented).toBe(false);
  });
});

describe('kit: a popup closed with Tab', () => {
  it('leaves its surface out of where Tab goes, until it has gone', async () => {
    const r = renderHost(NotesHost);
    const { popup: notes } = r.fixture.debugElement.children[0]!.injector.get(Notes);
    notes.show();
    await flush(r.fixture);
    const surface = card()!;

    notes.hide('tab');
    expect(surface.hasAttribute('inert')).toBe(true);

    await new Promise((resolve) => setTimeout(resolve));
    expect(surface.hasAttribute('inert')).toBe(false);
  });

  it('leaves its surface alone when the application keeps it open', async () => {
    const r = renderHost(NotesHost);
    const notes = r.fixture.debugElement.children[0]!.injector.get(Notes);
    notes.popup.show();
    await flush(r.fixture);
    const { set } = notes.open;
    notes.open.set = () => undefined;

    notes.popup.hide('tab');
    expect(card()!.hasAttribute('inert')).toBe(false);
    notes.open.set = set;
  });
});

describe('kit: a surface inside a list', () => {
  it('leaves focus to the surface when it closes', async () => {
    const r = renderHost(BarHost);
    r.query<HTMLElement>('#inside')!.focus();
    r.instance.surface.set(false);
    await flush(r.fixture);

    expect(document.activeElement).toBe(document.body);
  });

  it('keeps focus in the list when anything else that had it is removed', async () => {
    const r = renderHost(BarHost);
    r.query<HTMLElement>('#plain')!.focus();
    r.instance.plain.set(false);
    await flush(r.fixture);

    expect(document.activeElement).toBe(r.query('[kitBarButton]'));
  });
});

describe('kit: Escape beside the consumer', () => {
  @Component({
    imports: [Notes, NotesButton, NotesCard],
    template: `
      <div kitNotes #notes="kitNotes">
        <button kitNotesButton>Notes</button>
        @if (notes.open()) {
          <div kitNotesCard (keydown)="heard($event)"><input /></div>
        }
      </div>
    `,
  })
  class KeptHost {
    readonly notes = viewChild.required(Notes);
    readonly openWhenHeard: boolean[] = [];
    readonly keeps = signal(true);
    heard(event: Event): void {
      this.openWhenHeard.push(this.notes().open());
      if (this.keeps()) {
        event.preventDefault();
      }
    }
  }

  it('hears the consumer first, who keeps the surface open by preventing it', async () => {
    const { fixture, instance, query } = renderHost(KeptHost);
    instance.notes().popup.show();
    await flush(fixture);

    pressKey(query('input')!, 'Escape');
    expect(instance.notes().open()).toBe(true);

    instance.keeps.set(false);
    pressKey(query('input')!, 'Escape');
    expect(instance.notes().open()).toBe(false);
    expect(instance.openWhenHeard).toEqual([true, true]);
  });
});
