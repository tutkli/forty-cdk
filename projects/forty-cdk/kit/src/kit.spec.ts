import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  Directive,
  inject,
  input,
  PLATFORM_ID,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';

import { pressKey } from 'forty-cdk/testing';

import { renderHost } from '../../src/test-utils';
import { hydrationHarness, settleHydration } from '../../src/test-utils/hydration';
import {
  activate,
  host,
  isolate,
  item,
  items,
  linear,
  member,
  moveOnKeys,
  removeOnKeys,
  role,
  ReplayedEvents,
  type RoleStates,
  rovingFocus,
  tabRing,
  typeahead,
  virtualFocus,
} from './public-api';

@Directive({ selector: '[kitList]' })
class List {
  readonly data = input<readonly string[]>([], { alias: 'kitList' });
  readonly start = input<string | null>(null);
  readonly picked = signal<string | null>(null);
  readonly list = items<string>({
    from: this.data,
    start: this.start,
    isDisabled: (value) => value === 'off',
  });

  constructor() {
    role('toolbar', {});
    rovingFocus(this.list, linear({ loop: () => true }));
    activate(this.list, (value) => this.picked.set(value));
  }
}

@Directive({ selector: '[kitItem]' })
class Item {
  readonly value = input('', { alias: 'kitItem' });

  constructor() {
    item(inject(List).list, { value: this.value });
  }
}

@Directive({ selector: '[kitNamed]' })
class Named {
  readonly name = input<string | null>(null, { alias: 'kitNamed' });

  constructor() {
    host().attr('aria-label', this.name);
  }
}

@Directive({ selector: '[kitDescribedBy]' })
class DescribedBy {
  readonly by = input.required<string>({ alias: 'kitDescribedBy' });

  constructor() {
    host().attr('aria-describedby', this.by);
  }
}

@Directive({ selector: '[kitHint]' })
class Hint {
  constructor() {
    host().attr('aria-describedby', () => 'hint');
    host().attr('aria-label', () => 'from hint');
  }
}

@Directive({ selector: '[kitPanel]' })
class Panel {
  constructor() {
    role('tabpanel', { labelledby: () => 'heading' });
  }
}

describe('kit: host attributes', () => {
  it('unites the ids of the template and of every trait', () => {
    @Component({
      selector: 'kit-ids-host',
      imports: [DescribedBy, Hint],
      template: `<p aria-describedby="own" kitDescribedBy="error" kitHint></p>`,
    })
    class IdsHost {}
    const { query } = renderHost(IdsHost);

    const ids = query('p')!.getAttribute('aria-describedby')!.split(' ');
    expect(ids[0]).toBe('own');
    expect([...ids].sort()).toEqual(['error', 'hint', 'own']);
  });

  it('keeps a value written in the template over the one of a trait', () => {
    @Component({
      selector: 'kit-authored-host',
      imports: [Named],
      template: `<p aria-label="written" kitNamed="trait"></p>`,
    })
    class AuthoredHost {}

    expect(renderHost(AuthoredHost).query('p')!.getAttribute('aria-label')).toBe('written');
  });

  it('keeps what the host of a directive of the consumer says over the value of a trait', async () => {
    @Directive({
      selector: '[kitWrapped]',
      hostDirectives: [Named, { directive: DescribedBy, inputs: ['kitDescribedBy'] }, Panel],
      host: { role: 'region', 'aria-label': 'wrapper', 'aria-describedby': 'own' },
    })
    class Wrapped {}
    @Directive({ selector: '[kitSubclass]', host: { 'aria-label': 'subclass' } })
    class Subclass extends Named {}
    @Component({
      selector: 'kit-wrapped-host',
      imports: [Wrapped, Subclass],
      template: `<p kitWrapped kitDescribedBy="error"></p>
        <p kitSubclass kitNamed="trait"></p>`,
    })
    class WrappedHost {}
    const { queryAll, flush: settle } = renderHost(WrappedHost);
    await settle();
    const [wrapped, subclass] = queryAll('p');

    expect(wrapped!.getAttribute('role')).toBe('region');
    expect(wrapped!.getAttribute('aria-label')).toBe('wrapper');
    expect(wrapped!.getAttribute('aria-describedby')).toBe('own error');
    expect(subclass!.getAttribute('aria-label')).toBe('subclass');
  });

  it('takes an empty name as none', () => {
    @Component({
      selector: 'kit-empty-host',
      imports: [Named],
      template: `<p aria-label="" kitNamed="trait"></p>`,
    })
    class EmptyHost {}

    expect(renderHost(EmptyHost).query('p')!.getAttribute('aria-label')).toBe('trait');
  });

  it('keeps an empty attribute that is on by being there', async () => {
    const off = signal(true);
    @Directive({ selector: '[kitOff]' })
    class Off {
      constructor() {
        host().attr('disabled', () => (off() ? '' : null));
      }
    }
    @Component({
      selector: 'kit-off-host',
      imports: [Off],
      template: `<button kitOff disabled></button><button kitOff></button>`,
    })
    class OffHost {}
    const { queryAll, flush: settle } = renderHost(OffHost);
    off.set(false);
    await settle();

    expect(queryAll('button').map((button) => button.hasAttribute('disabled'))).toEqual([
      true,
      false,
    ]);
  });

  it('is named by the label the consumer wrote, and not by the element a trait points at', () => {
    @Component({
      selector: 'kit-labelled-host',
      imports: [Panel],
      template: `<p kitPanel></p>
        <p kitPanel aria-label="written"></p>
        <p kitPanel aria-label="written" aria-labelledby="own"></p>
        <p kitPanel aria-label=""></p>`,
    })
    class LabelledHost {}
    const names = renderHost(LabelledHost)
      .queryAll('p')
      .map((each) => [each.getAttribute('aria-label'), each.getAttribute('aria-labelledby')]);

    expect(names).toEqual([
      [null, 'heading'],
      ['written', null],
      ['written', 'own'],
      ['', 'heading'],
    ]);
  });

  it('leaves a bound attribute alone while no trait has a value for it', async () => {
    @Component({
      selector: 'kit-bound-host',
      imports: [Named],
      template: `<p [attr.aria-label]="label()" [kitNamed]="name()"></p>`,
    })
    class BoundHost {
      readonly label = signal('bound');
      readonly name = signal<string | null>(null);
    }
    const { query, instance, flush: settle } = renderHost(BoundHost);
    expect(query('p')!.getAttribute('aria-label')).toBe('bound');

    instance.label.set('bound again');
    await settle();
    expect(query('p')!.getAttribute('aria-label')).toBe('bound again');

    instance.name.set('trait');
    await settle();
    expect(query('p')!.getAttribute('aria-label')).toBe('trait');
  });

  it('warns once when two traits give an attribute different values', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({
      selector: 'kit-conflict-host',
      imports: [Named, Hint],
      template: `<p [kitNamed]="name()" kitHint></p>`,
    })
    class ConflictHost {
      readonly name = signal('one');
    }
    const { instance, flush: settle } = renderHost(ConflictHost);
    instance.name.set('two');
    await settle();

    expect(warn).toHaveBeenCalledOnce();
    expect(String(warn.mock.calls[0]![0])).toContain('FORCDK-KIT-001');
  });
});

@Component({
  selector: 'kit-list-host',
  imports: [List, Item],
  template: `
    <div [kitList]="data()" [start]="start()">
      @for (value of shown(); track value) {
        <button [kitItem]="value" [attr.data-value]="value">{{ value }}</button>
      }
    </div>
  `,
})
class ListHost {
  readonly data = signal<readonly string[]>(['a', 'off', 'b', 'c']);
  readonly shown = signal<readonly string[]>(['c', 'b', 'off', 'a']);
  readonly start = signal<string | null>(null);
}

describe('kit: a list over data', () => {
  const at = (el: HTMLElement, value: string): HTMLElement =>
    el.querySelector<HTMLElement>(`[data-value="${value}"]`)!;

  it('moves in the order of the data, not of the DOM, and skips disabled values', async () => {
    const { el, flush: settle } = renderHost(ListHost);
    expect(at(el, 'a').getAttribute('tabindex')).toBe('0');

    at(el, 'a').focus();
    pressKey(at(el, 'a'), 'ArrowRight');
    await settle();

    expect(document.activeElement).toBe(at(el, 'b'));
    expect(at(el, 'off').getAttribute('aria-disabled')).toBe('true');
  });

  it('enters at the start value only when it is in the data', async () => {
    const { el, instance, flush: settle } = renderHost(ListHost);
    instance.start.set('c');
    await settle();
    expect(at(el, 'c').getAttribute('tabindex')).toBe('0');

    instance.start.set('gone');
    await settle();
    expect(at(el, 'a').getAttribute('tabindex')).toBe('0');
  });

  it('keeps a button of the list from submitting a form, whatever its type says', () => {
    @Component({
      selector: 'kit-submit-host',
      imports: [List, Item],
      template: `<div [kitList]="['a']"><button type="submit" kitItem="a">a</button></div>`,
    })
    class SubmitHost {}

    expect(renderHost(SubmitHost).query('button')!.getAttribute('type')).toBe('button');
  });

  it('leaves a key that no trait uses to the browser', () => {
    const { el } = renderHost(ListHost);

    expect(pressKey(at(el, 'a'), 'x').defaultPrevented).toBe(false);
  });
});

describe('kit: a list with items in a shadow root', () => {
  @Component({
    selector: 'kit-shadow-items',
    imports: [Item],
    encapsulation: ViewEncapsulation.ShadowDom,
    template: `<button kitItem="a">a</button>`,
  })
  class ShadowItems {}

  @Component({
    selector: 'kit-moved-host',
    imports: [List, ShadowItems],
    template: `
      @if (listed()) {
        <div [kitList]="['a']"><kit-shadow-items /></div>
      }
    `,
  })
  class MovedHost {
    readonly listed = signal(true);
  }

  it('leaves nothing listening in it when the list goes', async () => {
    const listen = vi.spyOn(ShadowRoot.prototype, 'addEventListener');
    const { query, instance, flush: settle } = renderHost(MovedHost);
    query('kit-shadow-items')!.shadowRoot!.querySelector('button')!.focus();
    const signals = new Set(
      listen.mock.calls.map(([, , options]) => (options as AddEventListenerOptions).signal),
    );
    expect([...signals].map((each) => each?.aborted)).toEqual([false]);

    instance.listed.set(false);
    await settle();
    expect([...signals].map((each) => each?.aborted)).toEqual([true]);
  });
});

describe('kit: beside the listeners of the consumer', () => {
  @Component({
    selector: 'kit-listening-host',
    imports: [List, Item],
    template: `
      <div [kitList]="['a', 'b']" (keydown)="heard('list', $event)" (click)="heard('list', $event)">
        <button kitItem="a" (keydown)="heard('item', $event)" (click)="heard('item', $event)">
          <span (keydown)="stops($event)" (click)="stops($event)">a</span>
        </button>
        <button kitItem="b" (focus)="arrived.set(root().list.at())">b</button>
      </div>
    `,
  })
  class ListeningHost {
    readonly root = viewChild.required(List);
    readonly arrived = signal(-1);
    readonly log: string[] = [];
    readonly stopping = signal(false);
    heard(where: string, event: Event): void {
      const focused = document.activeElement?.textContent?.trim();
      this.log.push(`${where} ${event.type}: ${this.root().picked()} ${focused}`);
    }
    stops(event: Event): void {
      if (this.stopping()) {
        event.stopPropagation();
      } else {
        event.preventDefault();
      }
    }
  }

  it('has handled an event when the consumer hears it on the item', () => {
    const { instance, query } = renderHost(ListeningHost);
    const first = query<HTMLElement>('button')!;
    first.focus();
    first.click();
    pressKey(first, 'ArrowRight');

    expect(instance.log).toEqual([
      'item click: a a',
      'list click: a a',
      'item keydown: a b',
      'list keydown: a b',
    ]);
  });

  it('handles once an event that goes through an item and its list', () => {
    const { instance, query } = renderHost(ListeningHost);
    const presses = vi.spyOn(instance.root().picked, 'set');
    query<HTMLElement>('button')!.click();

    expect(presses).toHaveBeenCalledOnce();
  });

  it('knows where focus is when the consumer hears it arrive', () => {
    const { instance, query } = renderHost(ListeningHost);
    query<HTMLElement>('button:last-child')!.focus();

    expect(instance.arrived()).toBe(1);
  });

  it('handles an event whose default action was prevented', () => {
    const { instance, query } = renderHost(ListeningHost);
    const inner = query<HTMLElement>('span')!;
    query<HTMLElement>('button')!.focus();
    inner.click();
    expect(instance.root().picked()).toBe('a');

    const event = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      bubbles: true,
      cancelable: true,
    });
    event.preventDefault();
    query('button')!.dispatchEvent(event);
    expect(document.activeElement).toBe(query('button:last-child'));
  });

  it('leaves alone an event stopped inside the item, or before it gets there', () => {
    const { el, instance, query } = renderHost(ListeningHost);
    instance.stopping.set(true);
    query<HTMLElement>('span')!.click();
    expect(instance.root().picked()).toBeNull();

    const first = query<HTMLElement>('button')!;
    first.focus();
    el.addEventListener('keydown', (event) => event.stopPropagation(), { capture: true });
    pressKey(first, 'ArrowRight');
    expect(document.activeElement).toBe(first);
  });
});

@Directive({ selector: '[kitPlainList]' })
class PlainList {
  readonly list = items<string>();

  constructor() {
    rovingFocus(this.list);
  }
}

@Directive({ selector: '[kitPlainItem]' })
class PlainItem {
  readonly value = input('', { alias: 'kitPlainItem' });

  constructor() {
    item(inject(PlainList).list, { value: this.value });
  }
}

describe('kit: a list of mounted elements', () => {
  it('moves through items that share a value and keeps the tab stop where focus was', async () => {
    @Component({
      selector: 'kit-plain-host',
      imports: [PlainList, PlainItem],
      template: `
        <div kitPlainList>
          <button kitPlainItem="same">1</button>
          <button kitPlainItem="same">2</button>
          <button kitPlainItem="other">3</button>
        </div>
      `,
    })
    class PlainHost {}
    const { el, flush: settle } = renderHost(PlainHost);
    const buttons = [...el.querySelectorAll('button')];

    buttons[0]!.focus();
    pressKey(buttons[0]!, 'ArrowDown');
    expect(document.activeElement).toBe(buttons[1]);
    pressKey(buttons[1]!, 'ArrowDown');
    expect(document.activeElement).toBe(buttons[2]);
    pressKey(buttons[2]!, 'ArrowUp');
    buttons[1]!.blur();
    await settle();

    expect(buttons.map((button) => button.tabIndex)).toEqual([-1, 0, -1]);
  });
});

describe('kit: where the tab stop goes', () => {
  @Component({
    selector: 'kit-closable-host',
    imports: [List, Item],
    template: `
      <div [kitList]="values()" [start]="start()">
        @for (value of values(); track value) {
          <button [kitItem]="value" [attr.data-value]="value">{{ value }}</button>
        }
      </div>
    `,
  })
  class ClosableHost {
    readonly values = signal<readonly string[]>(['a', 'b', 'c', 'd']);
    readonly start = signal<string | null>(null);
  }

  const at = (el: HTMLElement, value: string): HTMLElement =>
    el.querySelector<HTMLElement>(`[data-value="${value}"]`)!;

  it('moves focus to the item before the focused one when that one is removed', async () => {
    const { el, instance, flush: settle } = renderHost(ClosableHost);
    at(el, 'c').focus();
    await settle();

    instance.values.set(['a', 'b', 'd']);
    await settle();

    expect(document.activeElement).toBe(at(el, 'b'));
  });

  it('moves focus beside the removed item although another one is the start value', async () => {
    const { el, instance, flush: settle } = renderHost(ClosableHost);
    instance.start.set('a');
    at(el, 'c').focus();
    await settle();
    instance.values.set(['a', 'b', 'd']);
    await settle();
    expect(document.activeElement).toBe(at(el, 'b'));

    instance.start.set('d');
    await settle();
    at(el, 'a').focus();
    await settle();
    instance.values.set(['off', 'b', 'd']);
    await settle();
    expect(document.activeElement).toBe(at(el, 'b'));
  });

  it('returns to the start value when focus is out of the list as the item goes', async () => {
    const { el, fixture, instance, flush: settle } = renderHost(ClosableHost);
    const outside = el.appendChild(document.createElement('button'));
    instance.start.set('d');
    at(el, 'c').focus();
    outside.focus();
    await settle();
    instance.values.set(['a', 'b', 'd']);
    await settle();
    expect(at(el, 'd').tabIndex).toBe(0);

    at(el, 'b').focus();
    await settle();
    instance.values.set(['a', 'd']);
    fixture.detectChanges();
    outside.focus();
    await settle();
    expect(document.activeElement).toBe(outside);
    expect(at(el, 'd').tabIndex).toBe(0);
  });

  it('follows focus while it is in the list, and returns to the start value after', async () => {
    const { el, instance, flush: settle } = renderHost(ClosableHost);
    instance.start.set('d');
    await settle();
    at(el, 'b').focus();
    await settle();
    expect(at(el, 'b').tabIndex).toBe(0);

    at(el, 'b').blur();
    await settle();
    expect(at(el, 'd').tabIndex).toBe(0);
    expect(at(el, 'b').tabIndex).toBe(-1);
  });

  it('remembers the last focused item when there is no start value', async () => {
    const { el, flush: settle } = renderHost(ClosableHost);
    at(el, 'c').focus();
    at(el, 'c').blur();
    await settle();

    expect(at(el, 'c').tabIndex).toBe(0);
  });
});

@Directive({ selector: '[kitIsolated]' })
class Isolated {
  readonly page = isolate();
}

describe('kit: going to an item', () => {
  @Directive({ selector: '[kitGoTo]' })
  class GoTo {
    readonly virtual = input(false);
    readonly scrolledTo: number[] = [];
    readonly list = items<string>({
      from: () => ['a', 'b', 'c'],
      scrollTo: (index) => this.scrolledTo.push(index),
    });

    constructor() {
      rovingFocus(this.list, linear(), { when: () => !this.virtual() });
      virtualFocus(this.list, linear(), { when: this.virtual });
    }
  }

  @Directive({ selector: '[kitGoToItem]' })
  class GoToItem {
    readonly value = input('', { alias: 'kitGoToItem' });

    constructor() {
      item(inject(GoTo).list, { value: this.value });
    }
  }

  @Component({
    selector: 'kit-go-to-host',
    imports: [GoTo, GoToItem],
    template: `<div kitGoTo tabindex="0" [virtual]="virtual()">
      <button kitGoToItem="a">a</button><button kitGoToItem="b">b</button>
    </div>`,
  })
  class GoToHost {
    readonly virtual = signal(false);
    readonly root = viewChild.required(GoTo);
  }

  it('moves focus to a mounted item', () => {
    const { instance, query } = renderHost(GoToHost);
    instance.root().list.goTo(1);
    expect(document.activeElement).toBe(query('button:last-child'));
  });

  it('asks for an item that is not mounted to be scrolled to', () => {
    const { instance } = renderHost(GoToHost);
    instance.root().list.goTo(2);
    expect(instance.root().scrolledTo).toEqual([2]);
  });

  it('leaves focus on the element that holds it for the items', async () => {
    const { instance, query, flush: settle } = renderHost(GoToHost);
    instance.virtual.set(true);
    await settle();
    query<HTMLElement>('div')!.focus();
    instance.root().list.goTo(1);
    await settle();
    expect(document.activeElement).toBe(query('div'));
    expect(query('div')!.getAttribute('aria-activedescendant')).toBe(
      query('button:last-child')!.id,
    );
  });
});

describe('kit: the order of the traits', () => {
  const found = { from: () => -1, onMatch: () => undefined };

  @Directive({ selector: '[kitPressFirst]' })
  class PressFirst {
    constructor() {
      const list = items<string>();
      activate(list, () => undefined);
      typeahead(() => list, found);
    }
  }

  @Directive({ selector: '[kitSearchFirst]' })
  class SearchFirst {
    constructor() {
      const list = items<string>();
      typeahead(() => list, found);
      activate(list, () => undefined);
    }
  }

  it('warns when a search is applied after what presses with Space', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({
      selector: 'kit-order-host',
      imports: [PressFirst, SearchFirst],
      template: `<p kitSearchFirst></p>
        <p kitPressFirst></p>`,
    })
    class OrderHost {}
    renderHost(OrderHost);

    expect(warn).toHaveBeenCalledOnce();
    expect(String(warn.mock.calls[0]![0])).toContain('FORCDK-KIT-002');
  });
});

describe('kit: isolate', () => {
  it('makes the page inert, what is added later included, and gives it back as it was', async () => {
    @Component({
      imports: [Isolated],
      template: `
        <p id="before"></p>
        <p id="already" inert></p>
        <div id="toasts" data-for-modal-exempt></div>
        <section>
          <button id="beside"></button>
          <div kitIsolated></div>
        </section>
      `,
    })
    class PageHost {
      readonly isolated = viewChild.required(Isolated);
    }
    const { el, instance } = renderHost(PageHost);
    const inert = (): string[] => Array.from(el.querySelectorAll('[inert]'), ({ id }) => id);
    const leave = instance.isolated().page.enter();
    expect(inert()).toEqual(['before', 'already', 'beside']);

    const late = document.createElement('p');
    late.id = 'late';
    el.append(late);
    await Promise.resolve();
    expect(inert()).toEqual(['before', 'already', 'beside', 'late']);

    leave();
    expect(inert()).toEqual(['already']);
  });
});

describe('kit: role', () => {
  it('requires the states the role cannot do without', () => {
    expectTypeOf<{ checked: () => boolean }>().toExtend<RoleStates['radio']>();
    expectTypeOf<{ label: () => string }>().not.toExtend<RoleStates['radio']>();
    expectTypeOf<{ label: () => string }>().not.toExtend<RoleStates['tab']>();
    expectTypeOf<object>().not.toExtend<RoleStates['tabpanel']>();
  });
});

describe('kit: hydration', () => {
  const harness = hydrationHarness();

  it('lets two directives of one element hand it the events replayed', () => {
    const presses: string[] = [];
    @Directive({ selector: '[kitOne]', hostDirectives: [ReplayedEvents] })
    class One {
      constructor() {
        host().on('click', () => void presses.push('one'));
      }
    }
    @Directive({ selector: '[kitTwo]', hostDirectives: [ReplayedEvents] })
    class Two {
      constructor() {
        host().on('click', () => void presses.push('two'));
      }
    }
    @Component({
      selector: 'kit-two-host',
      imports: [One, Two],
      template: `<button kitOne kitTwo></button>`,
    })
    class TwoHost {}
    renderHost(TwoHost).query<HTMLElement>('button')!.click();

    expect(presses).toEqual(['one', 'two']);
  });

  it('does not take a value written by the server for one written in the template', async () => {
    @Component({
      selector: 'kit-hydrated-host',
      imports: [Named],
      template: `<p [kitNamed]="name()"></p>`,
    })
    class HydratedHost {
      readonly name = signal('first');
    }
    const run = await harness.renderThenHydrate(HydratedHost, 'kit-hydrated-host');
    expect(run.serverHtml).toContain('aria-label="first"');

    run.instance.name.set('second');
    await settleHydration(run.appRef);
    expect(document.querySelector('kit-hydrated-host p')!.getAttribute('aria-label')).toBe(
      'second',
    );
  });

  it('drops what a trait wrote on the server alone, and nothing the consumer wrote', async () => {
    @Directive({ selector: '[kitServed]' })
    class Served {
      readonly alsoHere = input(false);

      constructor() {
        const server = !isPlatformBrowser(inject(PLATFORM_ID));
        const read = (): string | null => (server || this.alsoHere() ? 'true' : null);
        host().state('aria-hidden', read);
        host().shared('aria-setsize', () => (read() ? 3 : null));
        host().attr('aria-label', () => (read() ? 'trait' : null));
        host().attr('aria-describedby', () => (read() ? 'hint' : null));
      }
    }
    @Directive({ selector: '[kitQuiet]' })
    class Quiet {
      constructor() {
        host().state('aria-hidden', () => null);
        host().attr('aria-label', () => null);
        host().attr('aria-describedby', () => null);
      }
    }
    @Component({
      selector: 'kit-served-host',
      imports: [Served, Quiet],
      template: `<p id="gone" kitServed></p>
        <p id="same" kitServed [alsoHere]="true"></p>
        <p
          id="static"
          kitServed
          aria-hidden="false"
          aria-label="written"
          aria-describedby="own"
        ></p>
        <p id="bound" kitServed [attr.aria-hidden]="'false'" [attr.aria-label]="'bound'"></p>
        <p
          id="quiet"
          kitQuiet
          [attr.aria-hidden]="'true'"
          [attr.aria-label]="label"
          [attr.aria-describedby]="label"
        ></p>`,
    })
    class ServedHost {
      readonly label = isPlatformBrowser(inject(PLATFORM_ID)) ? 'browser' : 'server';
    }
    const run = await harness.renderThenHydrate(ServedHost, 'kit-served-host');
    const names = ['aria-hidden', 'aria-setsize', 'aria-label', 'aria-describedby'];
    const read = (root: ParentNode, id: string): (string | null)[] =>
      names.map((name) => root.querySelector(`#${id}`)!.getAttribute(name));
    const server = new DOMParser().parseFromString(run.serverHtml, 'text/html');

    expect(read(server, 'gone')).toEqual(['true', '3', 'trait', 'hint']);
    expect(read(server, 'quiet')).toEqual(['true', null, 'server', 'server']);
    expect(read(document, 'gone')).toEqual([null, null, null, null]);
    expect(read(document, 'same')).toEqual(['true', '3', 'trait', 'hint']);
    expect(read(document, 'static')).toEqual(['false', null, 'written', 'own']);
    expect(read(document, 'bound')).toEqual(['false', null, 'bound', null]);
    expect(read(document, 'quiet')).toEqual(['true', null, 'browser', 'browser']);
  });
});

describe('kit: a link in a list', () => {
  @Component({
    imports: [List, Item],
    template: `<div [kitList]="['a']"><a href="#a" kitItem="a">a</a></div>`,
  })
  class LinksHost {
    readonly list = viewChild.required(List);
  }

  it.each([{}, { ctrlKey: true }, { shiftKey: true }, { metaKey: true }])(
    'leaves Enter to the browser with %o, and is pressed once by the click it makes',
    (modifiers) => {
      const { query, instance } = renderHost(LinksHost);
      const link = query<HTMLElement>('a')!;
      const clicks = vi.fn((event: Event) => event.preventDefault());
      link.addEventListener('click', clicks);

      expect(pressKey(link, 'Enter', modifiers).defaultPrevented).toBe(false);
      expect(clicks).not.toHaveBeenCalled();
      expect(instance.list().picked()).toBeNull();

      link.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, ...modifiers }),
      );
      expect(instance.list().picked()).toBe('a');
    },
  );
});

@Directive({ selector: '[kitTags]' })
class Tags {
  readonly locked = input(false);
  readonly left = signal(0);
  readonly removed = signal<readonly string[]>([]);
  readonly list = items<string>({ tabStop: () => false });

  constructor() {
    const leave = (): void => this.left.update((count) => count + 1);
    rovingFocus(this.list, linear({ axis: () => 'horizontal', ends: false, past: leave }));
    removeOnKeys(this.list, (value) => this.removed.update((all) => [...all, value]), {
      when: () => !this.locked(),
      emptied: leave,
    });
  }
}

@Directive({ selector: '[kitTag]', host: { tabindex: '-1' } })
class Tag {
  readonly value = input('', { alias: 'kitTag' });
  readonly off = input(false);

  constructor() {
    member(inject(Tags).list, { value: this.value, disabled: this.off });
  }
}

@Component({
  imports: [Tags, Tag],
  template: `<div kitTags [locked]="locked()">
    @for (tag of tags(); track tag) {
      <button [kitTag]="tag" [off]="off() === tag">{{ tag }}</button>
    }
  </div>`,
})
class TagsHost {
  readonly tags = signal<readonly string[]>(['a', 'b', 'c']);
  readonly off = signal('');
  readonly locked = signal(false);
  readonly list = viewChild.required(Tags);
}

describe('kit: a list that is left past its end', () => {
  function render(): {
    host: TagsHost;
    press: (from: string, key: string) => KeyboardEvent;
    settle: () => void;
  } {
    const { el, fixture, instance } = renderHost(TagsHost);
    return {
      host: instance,
      settle: () => fixture.detectChanges(),
      press: (from, key) => {
        const tag = [...el.querySelectorAll('button')].find((each) => each.textContent === from)!;
        tag.focus();
        return pressKey(tag, key);
      },
    };
  }

  it('goes on after the last item, stops at the first, and leaves Home and End', () => {
    const { host: tags, press } = render();
    press('b', 'ArrowRight');
    expect(document.activeElement?.textContent).toBe('c');
    expect(tags.list().left()).toBe(0);
    press('c', 'ArrowRight');
    expect(tags.list().left()).toBe(1);
    press('a', 'ArrowLeft');
    expect(document.activeElement?.textContent).toBe('a');
    expect(press('b', 'Home').defaultPrevented).toBe(false);
    expect(document.activeElement?.textContent).toBe('b');
  });

  it.each(['Backspace', 'Delete'])(
    'removes an item with %s and goes to the one beside it',
    (key) => {
      const { host: tags, press } = render();
      expect(press('b', key).defaultPrevented).toBe(true);
      expect(document.activeElement?.textContent).toBe('a');
      press('a', key);
      expect(document.activeElement?.textContent).toBe('b');
      expect(tags.list().removed()).toEqual(['b', 'a']);
    },
  );

  it('goes past a disabled item, which cannot be removed', () => {
    const { host: tags, press, settle } = render();
    tags.off.set('b');
    settle();
    press('b', 'Delete');
    expect(tags.list().removed()).toEqual([]);
    press('c', 'Delete');
    expect(document.activeElement?.textContent).toBe('a');
  });

  it('leaves the list when the only item is removed', () => {
    const { host: tags, press, settle } = render();
    tags.tags.set(['a']);
    settle();
    press('a', 'Delete');
    expect(tags.list().left()).toBe(1);
  });

  it('leaves the keys to the browser while nothing can be removed', () => {
    const { host: tags, press, settle } = render();
    tags.locked.set(true);
    settle();
    expect(press('b', 'Delete').defaultPrevented).toBe(false);
    expect(tags.list().removed()).toEqual([]);
  });
});

@Directive({ selector: '[kitRing]' })
class Ring {
  readonly list = items<string>({ tabStop: () => false });
}

@Directive({ selector: '[kitStop]' })
class Stop {
  readonly off = input(false);

  constructor() {
    const { list } = inject(Ring);
    member(list, { disabled: this.off });
    moveOnKeys(list, tabRing());
  }
}

@Directive({ selector: '[kitTaken]' })
class Taken {
  constructor() {
    host().takeId('given');
  }
}

@Component({
  imports: [Ring, Stop, Taken],
  template: `<div kitRing>
      <input kitStop id="one" />
      <button kitStop id="two" [off]="true">2</button>
      <button kitStop id="three">3</button>
    </div>
    <p kitTaken></p>
    <p kitTaken id="own"></p>`,
})
class RingHost {}

describe('kit: elements that keep Tab among them', () => {
  it('goes round the enabled ones, both ways', () => {
    const { query } = renderHost(RingHost);
    const [one, three] = [query<HTMLElement>('#one')!, query<HTMLElement>('#three')!];
    one.focus();
    expect(pressKey(one, 'Tab').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(three);
    pressKey(three, 'Tab');
    expect(document.activeElement).toBe(one);
    pressKey(one, 'Tab', { shiftKey: true });
    expect(document.activeElement).toBe(three);
    expect(pressKey(three, 'Tab', { ctrlKey: true }).defaultPrevented).toBe(false);
  });

  it('takes an id decided before it exists, unless the template gives one', () => {
    const { el } = renderHost(RingHost);
    expect([...el.querySelectorAll('[kitTaken]')].map(({ id }) => id)).toEqual(['given', 'own']);
  });
});

@Directive({ selector: '[kitSometimes]' })
class Sometimes {
  readonly on = signal(true);

  constructor() {
    role('combobox', { required: () => true }, () => this.on());
  }
}

@Component({
  host: { 'data-fixture': 'kit-sometimes' },
  imports: [Sometimes],
  template: `<button kitSometimes></button>`,
})
class SometimesHost {
  readonly piece = viewChild.required(Sometimes);
}

describe('kit: a role the element has only at times', () => {
  it('goes away with its states, and comes back', () => {
    const { fixture, instance, query } = renderHost(SometimesHost);
    const button = query('button')!;
    expect(button.getAttribute('role')).toBe('combobox');
    expect(button.getAttribute('aria-required')).toBe('true');

    instance.piece().on.set(false);
    fixture.detectChanges();
    expect(button.hasAttribute('role')).toBe(false);
    expect(button.hasAttribute('aria-required')).toBe(false);

    instance.piece().on.set(true);
    fixture.detectChanges();
    expect(button.getAttribute('role')).toBe('combobox');
  });
});

@Directive({ selector: '[kitTimes]' })
class Times {
  readonly found = signal<string | null>(null);
  readonly list = items<string>({
    from: () => ['01:00', '06:00', '12:00'],
    search: (time) => [time, time.replace(/^0/, '')],
  });

  constructor() {
    typeahead(() => this.list, {
      from: () => -1,
      onMatch: (index) => this.found.set(this.list.known()[index]!.value as string),
    });
  }
}

@Component({
  host: { 'data-fixture': 'kit-times' },
  imports: [Times],
  template: `<button kitTimes></button>`,
})
class TimesHost {
  readonly times = viewChild.required(Times);
}

describe('kit: an item that is found by several texts', () => {
  it.each(['06', '6'])('finds it by %s', (typed) => {
    const { instance, query } = renderHost(TimesHost);
    [...typed].forEach((key) => pressKey(query('button')!, key));
    expect(instance.times().found()).toBe('06:00');
  });
});
