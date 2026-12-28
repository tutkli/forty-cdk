import {
  Component,
  Directive,
  inject,
  signal,
  viewChild,
  viewChildren,
  ViewEncapsulation,
} from '@angular/core';

import { pressKey } from 'forty-cdk/testing';

import { flush, renderHost, stubPopover } from '../../src/test-utils';
import {
  activate,
  beside,
  contextArea,
  host,
  item,
  items,
  linear,
  popup,
  role,
  rovingFocus,
  surface,
  trigger,
  typeahead,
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
    r.query<HTMLElement>('[kitBarButton]')!.focus();
    r.query<HTMLElement>('#plain')!.focus();
    await flush(r.fixture);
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

@Directive({ selector: '[kitLinks]', host: { tabindex: '-1' } })
class Links {
  readonly list = items<string>({ tabStop: () => false });
  pressed = 0;
  constructor() {
    const notes = inject(Notes);
    surface(notes.popup, {
      place: beside({}),
      focus: () => null,
      restore: () => false,
      tabOut: () => true,
    });
    typeahead(() => this.list, {
      from: (event) => this.list.keyedAt(event),
      onMatch: (index) => this.list.goTo(index),
    });
    rovingFocus(this.list, linear());
    activate(this.list, () => this.pressed++);
  }
}

@Directive({ selector: '[kitLink]', host: { tabindex: '-1' } })
class Link {
  constructor() {
    const { element } = host();
    item(inject(Links).list, { value: () => 'link', text: () => element.textContent });
  }
}

@Component({
  selector: 'kit-shadow-field',
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `<input /><button>Clear</button>`,
})
class ShadowField {}

@Component({
  selector: 'kit-shadow-link',
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `<a href="#there"><b>There</b></a>`,
})
class ShadowLink {}

@Component({
  imports: [Notes, NotesButton, Links, Link, ShadowField, ShadowLink],
  template: `
    @for (id of ['one', 'two']; track id) {
      <div kitNotes #notes="kitNotes" [id]="id">
        <button kitNotesButton (click)="notes.popup.show()">Notes</button>
        @if (notes.open()) {
          <div kitLinks>
            <input />
            <a class="apple" kitLink>Apple</a>
            <a class="banana" kitLink>Banana</a>
            <kit-shadow-field />
            <kit-shadow-field class="cherry" kitLink />
            <kit-shadow-link kitLink />
            <iframe title="Help"></iframe>
          </div>
        }
      </div>
    }
    <button id="outside">Outside</button>
    <iframe id="frame" title="Page"></iframe>
  `,
})
class LinksHost {
  readonly notes = viewChildren(Notes);
  readonly links = viewChildren(Links);
}

describe('kit: what is in a surface and what is not', () => {
  const render = async (...open: number[]) => {
    const r = renderHost(LinksHost);
    await r.flush();
    for (const at of open) {
      r.instance.notes()[at]!.popup.show();
      await r.flush();
    }
    return { ...r, state: () => r.instance.notes().map((notes) => notes.open()) };
  };
  const pressFrame = (frame: Element): void => {
    const active = vi.spyOn(document, 'activeElement', 'get').mockReturnValue(frame);
    window.dispatchEvent(new FocusEvent('blur'));
    active.mockRestore();
  };

  it('leaves the keys of a control to it, also in a shadow root', async () => {
    const { query, queryAll, instance } = await render(0);
    const field = query<HTMLElement>('#one input')!;
    const inner = queryAll('#one kit-shadow-field').map((box) =>
      box.shadowRoot!.querySelector('input')!,
    );
    expect(inner).toHaveLength(2);
    for (const control of [field, ...inner]) {
      for (const key of ['b', 'ArrowDown', 'Home', ' ', 'Enter']) {
        control.focus();
        expect([key, pressKey(control, key).defaultPrevented]).toEqual([key, false]);
        control.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, composed: true }));
      }
    }
    expect(instance.links()[0]!.pressed).toBe(0);
    const apple = query<HTMLElement>('#one .apple')!;
    apple.focus();
    expect(pressKey(apple, 'b').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(query('#one .banana'));
  });

  it('leaves Enter to a link that a shadow root in an item has', async () => {
    const { query, instance } = await render(0);
    const link = query('#one kit-shadow-link')!.shadowRoot!.querySelector('a')!;
    link.focus();
    expect(pressKey(link, 'Enter', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(pressKey(link, 'Enter').defaultPrevented).toBe(false);
    expect(instance.links()[0]!.pressed).toBe(0);
    link.click();
    expect(instance.links()[0]!.pressed).toBe(1);
  });

  it('closes with Tab from an item or from the last control, not from another one', async () => {
    const { query, flush: settle, state } = await render(0);
    const field = query<HTMLElement>('#one input')!;
    field.focus();
    pressKey(field, 'Tab');
    expect(state()).toEqual([true, false]);

    pressKey(field, 'Tab', { shiftKey: true });
    expect(state()).toEqual([false, false]);

    query<HTMLElement>('#one button')!.click();
    await settle();
    const apple = query<HTMLElement>('#one .apple')!;
    apple.focus();
    pressKey(apple, 'Tab');
    expect(state()).toEqual([false, false]);
  });

  it('leaves Tab to a control in the shadow root of an item while there is another', async () => {
    const { query, state } = await render(0);
    const inner = query('#one .cherry')!.shadowRoot!.querySelector('input')!;
    inner.focus();
    pressKey(inner, 'Tab');

    expect(state()).toEqual([true, false]);
  });

  it('stays open while the user presses and focuses what a shadow root in it has', async () => {
    const { query, state } = await render(0);
    const inner = query('#one kit-shadow-field')!.shadowRoot!.querySelector('button')!;
    const init = { bubbles: true, composed: true };
    inner.dispatchEvent(new PointerEvent('pointerdown', init));
    inner.dispatchEvent(new FocusEvent('focusin', init));

    expect(state()).toEqual([true, false]);
  });

  it('closes when a frame of the page takes focus, not when one in it does', async () => {
    const { query, state } = await render(0);
    pressFrame(query('#one iframe')!);
    expect(state()).toEqual([true, false]);

    pressFrame(query('#frame')!);
    expect(state()).toEqual([false, false]);
  });

  it('closes one of two unrelated surfaces for each press', async () => {
    const { query, state } = await render(0, 1);
    const outside = query<HTMLElement>('#outside')!;
    outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    outside.focus();
    expect(state()).toEqual([true, false]);

    outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(state()).toEqual([false, false]);
  });
});

@Component({
  selector: 'kit-shadow-links',
  hostDirectives: [Links],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `<input /><button>Clear</button><slot></slot>`,
})
class ShadowLinks {}

@Directive({ selector: '[kitFinder]' })
class Finder {
  readonly found = signal(-1);
  readonly list = items<string>();
  constructor() {
    typeahead(() => this.list, { from: () => -1, onMatch: (index) => this.found.set(index) });
  }
}

@Directive({ selector: '[kitFound]' })
class Found {
  constructor() {
    const { element } = host();
    item(inject(Finder, { skipSelf: true }).list, { text: () => element.textContent });
  }
}

@Component({
  selector: 'kit-shadow-finder',
  hostDirectives: [Finder],
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `<input /><button>Find</button><slot></slot>`,
})
class ShadowFinder {}

@Component({
  imports: [Notes, NotesButton, ShadowLinks, Link, ShadowFinder, Found],
  template: `
    <div kitNotes #notes="kitNotes">
      <button kitNotesButton>Notes</button>
      @if (notes.open()) {
        <kit-shadow-links><a id="apple" kitLink>Apple</a></kit-shadow-links>
      }
    </div>
    <kit-shadow-finder><p kitFound>Apple</p></kit-shadow-finder>
  `,
})
class ShadowSurfaceHost {
  readonly notes = viewChild.required(Notes);
  readonly finder = viewChild.required(ShadowFinder, { read: Finder });
}

describe('kit: a surface with a shadow root of its own', () => {
  const render = async () => {
    const r = renderHost(ShadowSurfaceHost);
    r.instance.notes().popup.show();
    await r.flush();
    const root = r.query('kit-shadow-links')!.shadowRoot!;
    return { ...r, field: root.querySelector('input')!, button: root.querySelector('button')! };
  };

  it('leaves Tab to a control in it while there is another, and closes from the last', async () => {
    const { instance, field, button } = await render();
    field.focus();
    pressKey(field, 'Tab');
    expect(instance.notes().open()).toBe(true);

    button.focus();
    pressKey(button, 'Tab');
    expect(instance.notes().open()).toBe(false);
  });

  it('leaves its keys to a button in it', async () => {
    const { button, query } = await render();
    for (const key of ['a', 'ArrowDown', 'End']) {
      button.focus();
      expect([key, pressKey(button, key).defaultPrevented]).toEqual([key, false]);
    }
    expect(document.activeElement).toBe(query('kit-shadow-links'));
  });

  it('hears what is typed on a button of an element that only searches the list', async () => {
    const { instance, query } = await render();
    const { shadowRoot } = query('kit-shadow-finder')!;
    pressKey(shadowRoot!.querySelector('input')!, 'a');
    expect(instance.finder().found()).toBe(-1);

    pressKey(shadowRoot!.querySelector('button')!, 'a');
    expect(instance.finder().found()).toBe(0);
  });
});
