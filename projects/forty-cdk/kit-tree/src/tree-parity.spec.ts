import { Component, computed, signal, viewChild } from '@angular/core';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { pressKey } from 'forty-cdk/testing';
import type { Total } from 'forty-cdk/kit';

import { flush, renderHost } from '../../src/test-utils';
import { ForTree, type ForTreeItemActivateEvent } from './tree';
import { ForTreeGroup } from './tree-group';
import { ForTreeItem } from './tree-item';
import { ForTreeItemLabel } from './tree-item-label';
import { ForTreeItemToggle } from './tree-item-toggle';

type Data = Readonly<Record<string, readonly string[]>>;

const DATA: Data = { a: ['a1', 'a2'], a2: ['a2x', 'a2y'], lazy: [] };

@Component({
  imports: [ForTree, ForTreeItem, ForTreeItemLabel, ForTreeItemToggle],
  template: `
    <div
      forTree
      #tree="forTree"
      aria-label="Folders"
      [(value)]="value"
      [(expanded)]="expanded"
      [items]="roots()"
      [childrenOf]="childrenOf"
      [descendantsOf]="descendantsOf()"
      [isItemDisabled]="isDisabled"
      [isItemSelectable]="isSelectable"
      [totalOf]="totalOf()"
      [offsetOf]="offsetOf()"
      [firstLevel]="firstLevel()"
      [selectionMode]="mode()"
      [cascade]="mode() === 'checkbox'"
      (itemActivate)="activate($event)"
    >
      @for (node of tree.visible(); track node.value()) {
        <div
          forTreeItem
          [value]="$any(node.value())"
          [id]="$any(node.value())"
          [disabled]="ownDisabled().includes($any(node.value()))"
          [selectable]="!ownStructural().includes($any(node.value()))"
          [textValue]="ownText()"
        >
          <div forTreeItemLabel><span forTreeItemToggle>+</span>{{ node.value() }}</div>
        </div>
      }
    </div>
  `,
})
class ItemsHost {
  readonly tree = viewChild.required<ForTree<string>>('tree');
  readonly roots = signal<readonly string[]>(['a', 'lazy', 'b']);
  readonly value = signal<readonly string[]>([]);
  readonly expanded = signal<readonly string[]>([]);
  readonly disabled = signal<readonly string[]>([]);
  readonly structural = signal<readonly string[]>([]);
  readonly mode = signal<'highlight' | 'checkbox'>('checkbox');
  readonly descendantsOf = signal<((value: string) => readonly string[]) | undefined>(undefined);
  readonly totalOf = signal<(parent: string | null) => Total | undefined>(() => undefined);
  readonly offsetOf = signal<(parent: string | null) => number>(() => 0);
  readonly firstLevel = signal(1);
  readonly ownDisabled = signal<readonly string[]>([]);
  readonly ownStructural = signal<readonly string[]>([]);
  readonly ownText = signal('');
  readonly activated: string[] = [];
  readonly vetoes = signal(false);
  readonly childrenOf = (value: string) => DATA[value];
  readonly isDisabled = (value: string) => this.disabled().includes(value);
  readonly isSelectable = (value: string) => !this.structural().includes(value);

  activate(event: ForTreeItemActivateEvent<string>): void {
    this.activated.push(event.value);
    if (this.vetoes()) {
      event.preventDefault();
    }
  }
}

const knownUnder = (value: string): readonly string[] =>
  value === 'lazy'
    ? ['l1', 'l2']
    : (DATA[value] ?? []).flatMap((child) => [child, ...knownUnder(child)]);

async function setup(change: (host: ItemsHost) => void = () => undefined) {
  const { el, fixture, instance } = renderHost(ItemsHost);
  change(instance);
  await flush(fixture);
  const tree = el.querySelector<HTMLElement>('[forTree]')!;
  const node = (id: string) => el.querySelector<HTMLElement>(`#${id}`)!;
  return {
    instance,
    tree,
    node,
    values: () => [...instance.value()].sort(),
    aria: (id: string, ...names: string[]) =>
      names.map((name) => node(id).getAttribute(`aria-${name}`)),
    click: async (id: string) => {
      node(id).querySelector<HTMLElement>('[forTreeItemLabel]')!.click();
      await flush(fixture);
    },
    press: async (key: string) => {
      tree.focus();
      await flush(fixture);
      pressKey(tree, key);
      await flush(fixture);
    },
    settle: () => flush(fixture),
  };
}

describe('ForTree with [items]: the cascade', () => {
  it('checks and counts the values only [descendantsOf] knows', async () => {
    const { click, values, aria, instance, settle } = await setup((host) =>
      host.descendantsOf.set(knownUnder),
    );
    await click('lazy');
    expect(values()).toEqual(['l1', 'l2', 'lazy']);

    instance.value.set(['l1']);
    await settle();
    expect(aria('lazy', 'checked')).toEqual(['mixed']);
  });

  it('leaves alone a disabled value that only [descendantsOf] knows', async () => {
    const { click, values, aria } = await setup((host) => {
      host.descendantsOf.set(knownUnder);
      host.disabled.set(['l2']);
    });
    await click('lazy');
    expect(values()).toEqual(['l1']);
    expect(aria('lazy', 'checked')).toEqual(['mixed']);
  });

  it('leaves alone a value left out of [descendantsOf]', async () => {
    const { click, values } = await setup((host) =>
      host.descendantsOf.set((value) => knownUnder(value).filter((id) => id !== 'a2x')),
    );
    await click('a');
    expect(values()).toEqual(['a', 'a1', 'a2', 'a2y']);
  });

  it.each([{ open: [] }, { open: ['a'] }, { open: ['a', 'a2'] }])(
    'checks neither a disabled node nor the ones above it, with $open expanded',
    async ({ open }) => {
      const { click, values, aria } = await setup((host) => {
        host.expanded.set(open);
        host.disabled.set(['a2x']);
      });
      await click('a');
      expect(values()).toEqual(['a1', 'a2y']);
      expect(aria('a', 'checked')).toEqual(['mixed']);
      await click('a');
      expect(values()).toEqual([]);
    },
  );

  it('checks the ones above a disabled node that was already checked', async () => {
    const { click, values } = await setup((host) => {
      host.disabled.set(['a2x']);
      host.value.set(['a2x']);
    });
    await click('a');
    expect(values()).toEqual(['a', 'a1', 'a2', 'a2x', 'a2y']);
    await click('a');
    expect(values()).toEqual(['a2x']);
  });
});

describe('ForTree with [items]: what cannot be selected, and the activation', () => {
  it('skips in the cascade a node that is not selectable, collapsed or not', async () => {
    const { click, values, instance, settle, aria } = await setup((host) =>
      host.structural.set(['a2']),
    );
    await click('a');
    expect(values()).toEqual(['a', 'a1', 'a2x', 'a2y']);

    instance.expanded.set(['a']);
    await settle();
    expect(aria('a2', 'checked', 'selected', 'disabled')).toEqual([null, null, null]);
    await click('a2');
    expect(values()).toEqual(['a', 'a1', 'a2x', 'a2y']);
  });

  it('does not select a node that is not selectable, by pointer, keyboard or code', async () => {
    const { click, press, values, instance, aria } = await setup((host) => {
      host.mode.set('highlight');
      host.structural.set(['a', 'a1']);
    });
    expect(aria('a', 'selected')).toEqual([null]);
    expect(aria('b', 'selected')).toEqual(['false']);
    await click('a');
    await press('Enter');
    instance.tree().select('a1');
    expect(values()).toEqual([]);
    expect(instance.activated).toEqual(['a', 'a']);
    await click('b');
    expect(values()).toEqual(['b']);
  });

  it('emits (itemActivate) on a press and on Enter, and preventing it selects nothing', async () => {
    const { click, press, values, instance } = await setup((host) => host.mode.set('highlight'));
    await click('b');
    expect(values()).toEqual(['b']);
    instance.vetoes.set(true);
    await click('lazy');
    await press('Enter');
    expect(instance.activated).toEqual(['b', 'lazy', 'lazy']);
    expect(values()).toEqual(['b']);
  });
});

describe('ForTree with [items]: a part of a larger tree', () => {
  it('announces the place of a page that does not start at the beginning', async () => {
    const { aria, instance, settle } = await setup((host) => {
      host.expanded.set(['a']);
      host.offsetOf.set((parent) => (parent === null ? 500 : 0));
      host.totalOf.set((parent) => (parent === null ? 900 : undefined));
    });
    expect(aria('a', 'posinset', 'setsize')).toEqual(['501', '900']);
    expect(aria('b', 'posinset', 'setsize')).toEqual(['503', '900']);
    expect(aria('a2', 'posinset', 'setsize')).toEqual(['2', '2']);

    instance.totalOf.set(() => undefined);
    await settle();
    expect(aria('b', 'posinset', 'setsize')).toEqual(['503', '503']);
    instance.totalOf.set(() => 'unknown');
    await settle();
    expect(aria('b', 'posinset', 'setsize')).toEqual(['503', '-1']);
  });

  it('starts at the level of [firstLevel]', async () => {
    const { aria } = await setup((host) => {
      host.expanded.set(['a']);
      host.firstLevel.set(3);
    });
    expect(aria('a', 'level')).toEqual(['3']);
    expect(aria('a1', 'level')).toEqual(['4']);
  });
});

describe('ForTree with [items]: inputs of a node that are not read', () => {
  afterEach(() => vi.restoreAllMocks());

  it('warns once per tree, naming them and what replaces them', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { instance, settle } = await setup((host) => {
      host.ownDisabled.set(['a', 'b']);
      host.ownStructural.set(['a']);
      host.ownText.set('Name');
    });
    expect(warn).toHaveBeenCalledTimes(1);
    const [message] = warn.mock.calls[0] as [string];
    expect(message).toContain('FORCDK-KIT-TREE-007');
    expect(message).toContain('"a" binds [disabled], [selectable], [textValue]');
    expect(message).toContain('[isItemDisabled], [isItemSelectable], [itemToLabel]');
    instance.ownDisabled.set(['lazy']);
    await settle();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('says nothing when the functions of the tree agree with them', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await setup((host) => {
      host.ownDisabled.set(['a']);
      host.disabled.set(['a']);
      host.ownStructural.set(['b']);
      host.structural.set(['b']);
    });
    expect(warn).not.toHaveBeenCalled();
  });
});

@Component({
  imports: [ForTree, ForTreeGroup, ForTreeItem, ForTreeItemLabel, ForTreeItemToggle],
  template: `
    <ul forTree ariaLabel="Outer" [(value)]="outer" [firstLevel]="2" [offsetOf]="offsetOf">
      <li forTreeItem value="x" id="x">
        <div forTreeItemLabel>x</div>
        <ul forTree ariaLabel="Inner" [(value)]="inner" [expanded]="['i2']">
          <li forTreeItem value="i1" id="i1"><div forTreeItemLabel>i1</div></li>
          <li forTreeItem value="i2" id="i2">
            <div forTreeItemLabel><span forTreeItemToggle>+</span>i2</div>
            <ul forTreeGroup>
              <li forTreeItem value="i3" id="i3"><div forTreeItemLabel>i3</div></li>
            </ul>
          </li>
        </ul>
      </li>
      <li forTreeItem value="y" id="y"><div forTreeItemLabel>y</div></li>
    </ul>
  `,
})
class NestedHost {
  readonly outer = signal<readonly string[]>([]);
  readonly inner = signal<readonly string[]>([]);
  readonly offsetOf = (parent: string | null): number => (parent === null ? 10 : 0);
  readonly both = computed(() => [this.outer(), this.inner()]);
}

describe('ForTree without [items]', () => {
  const nested = () => {
    const { el, fixture, instance } = renderHost(NestedHost);
    const node = (id: string) => el.querySelector<HTMLElement>(`#${id}`)!;
    return { fixture, instance, node };
  };

  it('starts at [firstLevel], and counts from [offsetOf]', async () => {
    const { node, fixture } = nested();
    await flush(fixture);
    const place = ['level', 'posinset', 'setsize'].map((name) =>
      node('y').getAttribute(`aria-${name}`),
    );
    expect(place).toEqual(['2', '12', '12']);
  });

  it('keeps a tree inside a node of another one apart from it', async () => {
    const { node, fixture, instance } = nested();
    await flush(fixture);
    const seen = (id: string) =>
      ['aria-level', 'aria-disabled', 'tabindex'].map((name) => node(id).getAttribute(name));
    expect(seen('i1')).toEqual(['1', null, '0']);
    expect(seen('i3')).toEqual(['2', null, '-1']);

    node('i1').focus();
    pressKey(node('i1'), 'ArrowDown');
    await flush(fixture);
    expect(document.activeElement).toBe(node('i2'));
    pressKey(node('i2'), 'ArrowRight');
    await flush(fixture);
    expect(document.activeElement).toBe(node('i3'));
    pressKey(node('i3'), 'ArrowDown');
    pressKey(node('i3'), 'Enter');
    await flush(fixture);
    expect(document.activeElement).toBe(node('i3'));
    expect(instance.both()).toEqual([[], ['i3']]);

    node('i1').querySelector<HTMLElement>('[forTreeItemLabel]')!.click();
    await flush(fixture);
    expect(instance.both()).toEqual([[], ['i1']]);
    expect(document.activeElement).toBe(node('i1'));
  });
});
