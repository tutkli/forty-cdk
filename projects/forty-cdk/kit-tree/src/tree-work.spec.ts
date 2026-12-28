import { Component, signal } from '@angular/core';

import { pressKey } from 'forty-cdk/testing';

import { renderHost } from '../../src/test-utils';
import { ForTree } from './tree';
import { ForTreeGroup } from './tree-group';
import { ForTreeItem } from './tree-item';
import { ForTreeItemLabel } from './tree-item-label';
import { ForTreeItemToggle } from './tree-item-toggle';

const PARENTS = 10;
const CHILDREN = 9;
const NODES = PARENTS * (CHILDREN + 1);

@Component({
  imports: [ForTree, ForTreeGroup, ForTreeItem, ForTreeItemLabel, ForTreeItemToggle],
  template: `
    @if (shown()) {
      <ul forTree ariaLabel="Files" [(expanded)]="expanded" [totalOf]="totalOf">
        @for (parent of parents; track parent) {
          <li forTreeItem [value]="parent">
            <div forTreeItemLabel><span forTreeItemToggle>+</span>{{ parent }}</div>
            @if (expanded().includes(parent)) {
              <ul forTreeGroup>
                @for (child of children; track child) {
                  <li forTreeItem [value]="parent + child">
                    <div forTreeItemLabel>{{ child }}</div>
                  </li>
                }
              </ul>
            }
          </li>
        }
      </ul>
    }
  `,
})
class LongTreeHost {
  readonly shown = signal(true);
  readonly parents = Array.from({ length: PARENTS }, (_, index) => `Parent ${index}`);
  readonly children = Array.from({ length: CHILDREN }, (_, index) => `.${index}`);
  readonly expanded = signal<readonly string[]>(this.parents);
  readonly totalOf = vi.fn(() => undefined);
}

describe('kit Tree: the work a tree with every node mounted does', () => {
  it('listens for a click and two keys on each node, and for a click on its label', async () => {
    const { instance, flush } = renderHost(LongTreeHost);
    instance.shown.set(false);
    await flush();
    const onNodes = vi.spyOn(HTMLLIElement.prototype, 'addEventListener');
    const onLabels = vi.spyOn(HTMLDivElement.prototype, 'addEventListener');
    instance.shown.set(true);
    await flush();

    expect(onNodes).toHaveBeenCalledTimes(NODES * 3);
    expect(onLabels.mock.calls.map(([type]) => type)).toEqual(Array(NODES).fill('click'));
  });

  it('reads of each node only the attribute the consumer can replace, once', async () => {
    const { instance, queryAll, flush } = renderHost(LongTreeHost);
    instance.shown.set(false);
    await flush();
    const read = vi.spyOn(Element.prototype, 'getAttribute');
    instance.shown.set(true);
    await flush();
    const names = read.mock.calls
      .filter((_, call) => read.mock.contexts[call] instanceof HTMLLIElement)
      .map(([name]) => name);

    expect(queryAll('[role="treeitem"][aria-level][aria-posinset]')).toHaveLength(NODES);
    expect([...new Set(names)]).toEqual(['role']);
    expect(names).toHaveLength(NODES);
  });

  it('places each node once as it mounts, and none as focus moves', async () => {
    const { instance, query, flush } = renderHost(LongTreeHost);
    await flush();
    expect(instance.totalOf.mock.calls.length).toBeLessThanOrEqual(NODES * 2);

    const first = query<HTMLElement>('[tabindex="0"]')!;
    first.focus();
    await flush();
    instance.totalOf.mockClear();
    pressKey(first, 'ArrowDown');
    await flush();

    expect(query('[tabindex="0"]')).not.toBe(first);
    expect(instance.totalOf).not.toHaveBeenCalled();
  });
});
