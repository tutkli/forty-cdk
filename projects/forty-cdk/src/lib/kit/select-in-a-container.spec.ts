import { Component, Directive, signal } from '@angular/core';
import { ForDialog } from 'forty-cdk/dialog';
import { ForDrawer } from 'forty-cdk/drawer';
import { ForField, ForLabel } from 'forty-cdk/field';
import { ForPopover, ForPopoverContent, ForPopoverTrigger } from 'forty-cdk/popover';
import {
  ForSelect as PublishedSelect,
  ForSelectContent as PublishedSelectContent,
  ForSelectOption as PublishedSelectOption,
  ForSelectTrigger as PublishedSelectTrigger,
} from 'forty-cdk/select';
import {
  ForTable,
  ForTableCell,
  ForTableHeaderCell,
  ForTableHeaderRow,
  ForTableRow,
} from 'forty-cdk/table';
import { installObserverPolyfills, pressKey, pressWithMouse } from 'forty-cdk/testing';
import { ForTree, ForTreeItem, ForTreeItemLabel } from 'forty-cdk/tree';
import { afterEachOverlayCleanup, flush, renderHost, stubPopover } from '../../test-utils';
import {
  ForSelect,
  ForSelectContent,
  ForSelectOption,
  ForSelectTrigger,
} from 'forty-cdk/kit-select';
import {
  ForTree as KitTree,
  ForTreeItem as KitTreeItem,
  ForTreeItemLabel as KitTreeItemLabel,
} from 'forty-cdk/kit-tree';

const SELECT = `
  <div forSelect #select="forSelect" [(open)]="open" [(value)]="value">
    <button forSelectTrigger id="trigger" aria-label="Size">t</button>
    @if (select.open()) {
      <div forSelectContent id="list">
        <button forSelectOption value="small" id="small">Small</button>
        <button forSelectOption value="large" id="large">Large</button>
      </div>
    }
  </div>
`;

const TEMPLATE = `
  <p id="page">page</p>
  @switch (container()) {
    @case ('table') {
      <div forTable mode="grid" selectionMode="multiple">
        <div forTableHeaderRow><div forTableHeaderCell name="a">a</div></div>
        <div forTableRow [value]="1" (activate)="heard.push('row')" id="around">
          <div forTableCell name="a">${SELECT}</div>
        </div>
      </div>
    }
    @case ('tree') {
      <ul forTree ariaLabel="T" (itemActivate)="heard.push('node')">
        <li forTreeItem value="n" id="around"><div forTreeItemLabel>${SELECT}</div></li>
        <li forTreeItem value="small tree"><div forTreeItemLabel>Large node</div></li>
      </ul>
    }
    @case ('dialog') {
      @if (shown()) {
        <div forDialog ariaLabel="D" id="around" (dismiss)="shown.set(false)">${SELECT}</div>
      }
    }
    @case ('drawer') {
      @if (shown()) {
        <div forDrawer ariaLabel="D" id="around" (dismiss)="shown.set(false)">${SELECT}</div>
      }
    }
    @case ('popover') {
      <span forPopover ariaLabel="P" [(open)]="shown">
        <button forPopoverTrigger>p</button>
        @if (shown()) {
          <div forPopoverContent id="around">${SELECT}</div>
        }
      </span>
    }
    @case ('form') {
      <form (submit)="$event.preventDefault(); heard.push('submit')">
        <div forField id="around">
          <span forLabel>Size</span>
          ${SELECT}
        </div>
        <button>send</button>
      </form>
    }
  }
`;

const PIECES = [
  ForDialog,
  ForDrawer,
  ForField,
  ForLabel,
  ForPopover,
  ForPopoverContent,
  ForPopoverTrigger,
  ForTable,
  ForTableCell,
  ForTableHeaderCell,
  ForTableHeaderRow,
  ForTableRow,
];
const TREE = [ForTree, ForTreeItem, ForTreeItemLabel];
const KIT = [ForSelect, ForSelectContent, ForSelectOption, ForSelectTrigger];

@Directive()
abstract class ContainerHost {
  readonly container = signal('');
  readonly shown = signal(true);
  readonly open = signal(false);
  readonly value = signal<readonly string[]>([]);
  readonly heard: string[] = [];
}

@Component({
  imports: [
    ...PIECES,
    ...TREE,
    PublishedSelect,
    PublishedSelectContent,
    PublishedSelectOption,
    PublishedSelectTrigger,
  ],
  template: TEMPLATE,
})
class PublishedHost extends ContainerHost {}

@Component({
  imports: [...PIECES, ...TREE, ...KIT],
  host: { 'data-host': 'kit' },
  template: TEMPLATE,
})
class KitHost extends ContainerHost {}

@Component({
  imports: [...PIECES, ...KIT, KitTree, KitTreeItem, KitTreeItemLabel],
  host: { 'data-host': 'kit-tree' },
  template: TEMPLATE,
})
class KitTreeHost extends ContainerHost {}

const byId = (id: string) => document.getElementById(id)!;
const nameOf = (element: Element) =>
  element.getAttribute('aria-label') ??
  element
    .getAttribute('aria-labelledby')
    ?.split(' ')
    .map((id) => byId(id).textContent)
    .join(' ');
const CONTAINERS = ['table', 'tree', 'dialog', 'drawer', 'popover', 'form'];

describe.each([
  { which: 'published', Host: PublishedHost, containers: CONTAINERS },
  { which: 'kit', Host: KitHost, containers: CONTAINERS },
  { which: 'kit, in its own tree', Host: KitTreeHost, containers: ['tree'] },
])('kit: a Select written in something that listens ($which)', ({ Host, containers }) => {
  let restore: () => void;
  beforeAll(() => (restore = installObserverPolyfills()));
  afterAll(() => restore());
  stubPopover();
  afterEachOverlayCleanup();

  async function render(container: string) {
    const { fixture, instance } = renderHost<ContainerHost>(Host);
    const settle = async () => {
      await flush(fixture);
      await flush(fixture);
    };
    instance.container.set(container);
    await settle();
    byId('trigger').focus();
    instance.open.set(true);
    await settle();
    expect(document.activeElement).toBe(byId('small'));
    return { instance, settle };
  }

  it.each(containers)('selects the option pressed and tells nothing to the %s', async (name) => {
    const { instance, settle } = await render(name);

    pressWithMouse(byId('large'));
    await settle();
    expect(instance.value()).toEqual(['large']);
    expect([instance.open(), instance.shown(), instance.heard]).toEqual([false, true, []]);
    expect(document.activeElement).toBe(byId('trigger'));
  });

  it.each(containers)('keeps the keys of the list from the %s', async (name) => {
    const { instance, settle } = await render(name);

    pressKey(document.activeElement!, 'ArrowDown');
    expect(document.activeElement).toBe(byId('large'));
    pressKey(document.activeElement!, 's');
    expect(document.activeElement).toBe(byId('small'));
    pressKey(document.activeElement!, 'End');
    expect(document.activeElement).toBe(byId('large'));

    pressKey(document.activeElement!, 'Escape');
    await settle();
    expect([instance.open(), instance.shown(), instance.heard]).toEqual([false, true, []]);
    expect(document.activeElement).toBe(byId('trigger'));
  });

  it.each(containers)('tells nothing to the %s about a press between the options', async (name) => {
    const { instance, settle } = await render(name);

    pressWithMouse(byId('list'));
    await settle();
    expect([instance.open(), instance.shown(), instance.heard]).toEqual([true, true, []]);
    expect(byId('around').getAttribute('aria-selected')).not.toBe('true');
  });

  it.each(containers)('names the list as the control in the %s', async (name) => {
    await render(name);
    expect(nameOf(byId('list'))).toBe('Size');
  });
});
