import { Component, computed, signal, viewChild } from '@angular/core';
import { describe, expect, it } from 'vitest';

import { pressKey, pressWithMouse } from 'forty-cdk/testing';

import { flush, renderHost } from '../../src/test-utils';
import type { Total } from 'forty-cdk/kit';
import { ForTree } from './tree';
import { ForTreeItem } from './tree-item';
import { ForTreeItemLabel } from './tree-item-label';
import { ForTreeItemToggle } from './tree-item-toggle';

interface Folder {
  readonly name: string;
  readonly children?: readonly Folder[];
}

const FOLDERS: readonly Folder[] = [
  { name: 'a', children: [{ name: 'a1' }, { name: 'a2', children: [{ name: 'a2x' }] }] },
  { name: 'b', children: [] },
  { name: 'c', children: Array.from({ length: 20 }, (_, index) => ({ name: `c${index}` })) },
  { name: 'zeta' },
];

@Component({
  imports: [ForTree, ForTreeItem, ForTreeItemLabel, ForTreeItemToggle],
  template: `
    <button type="button" id="before">Before</button>
    <div
      forTree
      #tree="forTree"
      aria-label="Folders"
      [(value)]="value"
      [(expanded)]="expanded"
      [items]="folders()"
      [childrenOf]="childrenOf"
      [isItemDisabled]="isDisabled"
      [itemToLabel]="labelOf"
      [totalOf]="totalOf()"
      [compareWith]="same"
      [multiple]="multiple()"
      [selectionMode]="mode()"
      [cascade]="mode() === 'checkbox'"
      [selectionFollowsFocus]="follow()"
      (scrollToIndex)="show($event)"
    >
      @for (node of shown(); track $any(node.value()).name) {
        <div forTreeItem [value]="$any(node.value())" [id]="$any(node.value()).name">
          <div forTreeItemLabel>
            <span forTreeItemToggle>+</span>
            {{ $any(node.value()).name }}
          </div>
          <input aria-label="Owner" />
        </div>
      }
    </div>
    <button type="button" id="after">After</button>
  `,
})
class Host {
  readonly tree = viewChild.required<ForTree<Folder>>('tree');
  readonly folders = signal(FOLDERS);
  readonly value = signal<readonly Folder[]>([]);
  readonly expanded = signal<readonly Folder[]>([]);
  readonly disabled = signal<readonly string[]>([]);
  readonly multiple = signal(false);
  readonly mode = signal<'highlight' | 'checkbox'>('highlight');
  readonly follow = signal(false);
  readonly from = signal(0);
  readonly scrolled: number[] = [];
  readonly shown = computed(() =>
    this.tree()
      .visible()
      .slice(this.from(), this.from() + 5),
  );
  readonly totalOf = signal<(parent: Folder | null) => Total | undefined>(() => undefined);
  readonly loaded = signal<readonly Folder[] | undefined>(undefined);
  readonly childrenOf = (folder: Folder) =>
    folder === B ? (this.loaded() ?? folder.children) : folder.children;
  readonly isDisabled = (folder: Folder) => this.disabled().includes(folder.name);
  readonly labelOf = (folder: Folder) => folder.name;
  readonly same = (one: Folder, other: Folder) => one.name === other.name;

  show(index: number): void {
    this.scrolled.push(index);
    this.from.set(Math.max(0, index - 2));
  }
}

async function setup(change: (host: Host) => void = () => undefined) {
  const { el, fixture, instance } = renderHost(Host);
  change(instance);
  await flush(fixture);
  const tree = el.querySelector<HTMLElement>('[forTree]')!;
  return {
    instance,
    tree,
    node: (name: string) => el.querySelector<HTMLElement>(`#${name}`)!,
    active: () => tree.getAttribute('aria-activedescendant'),
    names: () => instance.value().map((folder) => folder.name),
    focus: async () => {
      tree.focus();
      await flush(fixture);
    },
    press: async (key: string, init: KeyboardEventInit = {}) => {
      const event = pressKey(tree, key, init);
      await flush(fixture);
      return event;
    },
    settle: () => flush(fixture),
  };
}

const [A, B, C, ZETA] = FOLDERS as [Folder, Folder, Folder, Folder];

describe('ForTree with [items]', () => {
  it('keeps the tab stop on the tree, and no node takes it', async () => {
    const { tree, node, active } = await setup();
    expect(tree.getAttribute('tabindex')).toBe('0');
    expect(node('a').getAttribute('tabindex')).toBe('-1');
    expect(active()).toBeNull();
  });

  it('shows the node it is entered at when that one is not mounted', async () => {
    const { focus, active, instance } = await setup((host) => {
      host.expanded.set([C]);
      host.value.set([ZETA]);
    });
    await focus();
    expect(instance.scrolled).toEqual([23]);
    expect(active()).toBe('zeta');
  });

  it('keeps a value that is not loaded, and is entered at the first node', async () => {
    const { focus, active, instance, names } = await setup((host) => {
      host.folders.set([A, B]);
      host.value.set([ZETA]);
    });
    await focus();
    expect(active()).toBe('a');
    expect(instance.scrolled).toEqual([]);
    expect(names()).toEqual(['zeta']);
  });

  it('stays on the node it was entered at when the selected one is loaded', async () => {
    const { focus, press, active, instance, settle } = await setup((host) => {
      host.expanded.set([C]);
      host.folders.set([A, B, C]);
      host.value.set([ZETA]);
    });
    await focus();
    instance.folders.set(FOLDERS);
    await settle();
    expect(active()).toBe('a');
    expect(instance.scrolled).toEqual([]);
    await press('ArrowDown');
    expect(active()).toBe('b');
  });

  it('shows the selected node when the first ones are loaded with focus on the tree', async () => {
    const { focus, active, instance, settle } = await setup((host) => {
      host.expanded.set([C]);
      host.folders.set([]);
      host.value.set([ZETA]);
    });
    await focus();
    expect(active()).toBeNull();
    instance.folders.set(FOLDERS);
    await settle();
    expect(active()).toBe('zeta');
    expect(instance.scrolled).toEqual([23]);
  });

  it('does not show a node that is loaded after focus leaves the tree', async () => {
    const { focus, tree, active, instance, settle } = await setup((host) => {
      host.expanded.set([C]);
      host.folders.set([]);
      host.value.set([ZETA]);
    });
    await focus();
    tree.blur();
    instance.folders.set(FOLDERS);
    await settle();
    expect(active()).toBeNull();
    expect(instance.scrolled).toEqual([]);
  });

  it('stays where it is scrolled when a node is pressed', async () => {
    const { node, settle, active, instance } = await setup((host) => {
      host.expanded.set([C]);
      host.value.set([ZETA]);
    });
    pressWithMouse(node('b').querySelector<HTMLElement>('[forTreeItemToggle]')!);
    await settle();
    expect(instance.scrolled).toEqual([]);
    expect(active()).toBe('b');
  });

  it('takes level, position and expandable from the data', async () => {
    const { node } = await setup((host) => host.expanded.set([A]));
    const aria = (name: string) =>
      ['level', 'posinset', 'setsize', 'expanded'].map((state) =>
        node(name).getAttribute(`aria-${state}`),
      );
    expect(aria('a')).toEqual(['1', '1', '4', 'true']);
    expect(aria('a1')).toEqual(['2', '1', '2', null]);
    expect(aria('a2')).toEqual(['2', '2', '2', 'false']);
    expect(aria('b')).toEqual(['1', '2', '4', 'false']);
  });

  it('says how many there are at a level that is not loaded whole', async () => {
    const { node, instance, settle } = await setup((host) => {
      host.expanded.set([A]);
      host.totalOf.set((parent) => (parent ? 40 : 'unknown'));
    });
    const place = (name: string) =>
      ['posinset', 'setsize'].map((state) => node(name).getAttribute(`aria-${state}`));
    expect(place('b')).toEqual(['2', '-1']);
    expect(place('a2')).toEqual(['2', '40']);
    instance.totalOf.set((parent) => (parent ? 'unknown' : undefined));
    await settle();
    expect(place('b')).toEqual(['2', '4']);
    expect(place('a2')).toEqual(['2', '-1']);
  });

  it('enters at the first enabled node, or at the selected one', async () => {
    const first = await setup((host) => host.disabled.set(['a']));
    await first.focus();
    expect(first.active()).toBe('b');
    first.tree.blur();
    first.instance.value.set([C]);
    await first.focus();
    expect(first.active()).toBe('c');
  });

  it('leaves no active node while focus is elsewhere, and comes back to the same one', async () => {
    const { focus, press, active, node, settle } = await setup();
    await focus();
    await press('ArrowDown');
    node('after').focus();
    await settle();
    expect(active()).toBeNull();
    await focus();
    expect(active()).toBe('b');
  });

  it('opens, enters, leaves and closes with the arrows', async () => {
    const { focus, press, active, instance } = await setup();
    await focus();
    await press('ArrowRight');
    expect(instance.expanded().map((folder) => folder.name)).toEqual(['a']);
    expect(active()).toBe('a');
    await press('ArrowRight');
    expect(active()).toBe('a1');
    await press('ArrowDown');
    expect(active()).toBe('a2');
    await press('ArrowLeft');
    expect(active()).toBe('a');
    await press('ArrowLeft');
    expect(instance.expanded()).toEqual([]);
  });

  it('stays on an open node with nothing under it', async () => {
    const { focus, press, active } = await setup((host) => host.expanded.set([B]));
    await focus();
    await press('ArrowDown');
    await press('ArrowRight');
    expect(active()).toBe('b');
  });

  it('enters what hangs from a node once it is loaded', async () => {
    const { focus, press, active, node, instance, settle } = await setup();
    await focus();
    await press('ArrowDown');
    await press('ArrowRight');
    instance.loaded.set([{ name: 'b1' }, { name: 'b2' }]);
    await settle();
    expect(active()).toBe('b');
    expect(node('b2').getAttribute('aria-setsize')).toBe('2');
    await press('ArrowRight');
    expect(active()).toBe('b1');
  });

  it('asks for a node that is not mounted, and is on it at once', async () => {
    const { focus, press, active, instance } = await setup((host) => host.expanded.set([C]));
    await focus();
    await press('End');
    expect(instance.scrolled).toEqual([23]);
    expect(active()).toBe('zeta');
  });

  it('goes to a parent that is not mounted', async () => {
    const { focus, press, active, instance } = await setup((host) => host.expanded.set([C]));
    await focus();
    await press('End');
    await press('ArrowUp');
    expect(active()).toBe('c19');
    await press('ArrowLeft');
    expect(active()).toBe('c');
    expect(instance.scrolled.at(-1)).toBe(2);
  });

  it('acts on the node it is on after its element is scrolled away', async () => {
    const { focus, press, instance, active, names, settle } = await setup((host) =>
      host.expanded.set([C]),
    );
    await focus();
    await press('ArrowDown');
    instance.from.set(15);
    await settle();
    expect(active()).toBeNull();
    await press('Enter');
    expect(names()).toEqual(['b']);
    await press('ArrowDown');
    expect(active()).toBe('c');
  });

  it('finds by typing a node that is not mounted', async () => {
    const { focus, press, active } = await setup((host) => host.expanded.set([C]));
    await focus();
    await press('z');
    expect(active()).toBe('zeta');
  });

  it('goes to the parent when the node it is on is hidden', async () => {
    const { focus, press, active, instance, settle } = await setup((host) =>
      host.expanded.set([A]),
    );
    await focus();
    await press('ArrowDown');
    instance.expanded.set([]);
    await settle();
    expect(active()).toBe('a');
  });

  it('goes to the node before the one that is removed, although another one is selected', async () => {
    const { focus, press, active, instance, settle } = await setup((host) =>
      host.value.set([ZETA]),
    );
    await focus();
    await press('ArrowUp');
    expect(active()).toBe('c');
    instance.folders.set(FOLDERS.filter(({ name }) => name !== 'c'));
    await settle();
    expect(active()).toBe('b');
    await press('ArrowUp');
    expect(active()).toBe('a');
  });

  it('stays on its node, and presses it, when the data is loaded again as new objects', async () => {
    const { focus, press, active, instance, settle, names, node } = await setup((host) =>
      host.value.set([ZETA]),
    );
    await focus();
    await press('ArrowUp');
    await press('ArrowUp');
    expect(active()).toBe('b');
    instance.folders.set(FOLDERS.map((folder) => ({ ...folder })));
    await settle();
    expect(active()).toBe('b');
    expect(node('b').getAttribute('aria-posinset')).toBe('2');

    await press('ArrowDown');
    expect(active()).toBe('c');
    await press('Enter');
    expect(names()).toEqual(['c']);
  });

  it('opens every sibling with *', async () => {
    const { focus, press, instance } = await setup();
    await focus();
    await press('*');
    expect(instance.expanded().map((folder) => folder.name)).toEqual(['a', 'b', 'c']);
  });

  it('selects ranges and everything, mounted or not', async () => {
    const { focus, press, names } = await setup((host) => host.multiple.set(true));
    await focus();
    await press('ArrowDown', { shiftKey: true });
    expect(names()).toEqual(['b']);
    await press('a', { ctrlKey: true });
    expect(names()).toEqual(['b', 'a', 'c', 'zeta']);
  });

  it('checks what hangs from a node without [descendantsOf]', async () => {
    const { focus, press, names, node, instance, settle } = await setup((host) =>
      host.mode.set('checkbox'),
    );
    await focus();
    await press(' ');
    expect(names().sort()).toEqual(['a', 'a1', 'a2', 'a2x']);
    instance.expanded.set([A]);
    await settle();
    pressWithMouse(node('a1').querySelector<HTMLElement>('[forTreeItemLabel]')!);
    await settle();
    expect(node('a').getAttribute('aria-checked')).toBe('mixed');
    expect(names().sort()).toEqual(['a2', 'a2x']);
  });

  it('selects on every move with [selectionFollowsFocus]', async () => {
    const { focus, press, names } = await setup((host) => host.follow.set(true));
    await focus();
    await press('ArrowDown');
    expect(names()).toEqual(['b']);
  });

  it('lets a press focus a control written in a node', async () => {
    const { node, tree } = await setup();
    const press = (on: Element): boolean =>
      on.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    expect(press(node('b').querySelector('input')!)).toBe(true);
    expect(press(node('b').querySelector('[forTreeItemLabel]')!)).toBe(false);
    expect(press(tree)).toBe(true);
  });

  it('takes focus on a press, and stays on the pressed node', async () => {
    const { tree, node, settle, active, instance } = await setup();
    pressWithMouse(node('b').querySelector<HTMLElement>('[forTreeItemToggle]')!);
    await settle();
    expect(document.activeElement).toBe(tree);
    expect(active()).toBe('b');
    expect(instance.expanded()).toEqual([B]);
    expect(instance.value()).toEqual([]);
  });
});

@Component({
  imports: [ForTree, ForTreeItem, ForTreeItemLabel],
  template: `
    <ul forTree ariaLabel="Folders">
      <li forTreeItem value="a"><span forTreeItemLabel>a</span></li>
      <li forTreeItem value="b"><span forTreeItemLabel>b</span></li>
    </ul>
  `,
})
class WholeHost {}

describe('ForTree without [items]', () => {
  it('names no active node, because the nodes take focus', async () => {
    const { el, fixture } = renderHost(WholeHost);
    await flush(fixture);
    const [first, second] = el.querySelectorAll<HTMLElement>('[forTreeItem]');
    first!.focus();
    pressKey(first!, 'ArrowDown');
    await flush(fixture);
    expect(document.activeElement).toBe(second);
    expect(el.querySelector('[forTree]')!.hasAttribute('aria-activedescendant')).toBe(false);
  });
});
