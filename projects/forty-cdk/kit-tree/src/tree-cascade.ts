import { appendMissing, dedupeValues, isUnset, lookupByValue, membership } from 'forty-cdk/core';

import type { Selection } from 'forty-cdk/kit';
import type { ForTreeNode } from './tree-context';

export interface CascadeOptions<T> {
  readonly value: {
    (): readonly T[];
    set(next: readonly T[]): void;
  };
  readonly compareWith: () => (a: T, b: T) => boolean;
  /** The nodes that can be reached now, in depth-first order. */
  readonly nodes: () => readonly ForTreeNode<T>[];
  /** Every selectable value under one. */
  readonly descendantsOf: (value: T) => readonly T[];
  /** Which values are disabled, whether or not they can be reached now. */
  readonly isDisabled: () => (value: T) => boolean;
}

/**
 * A selection where checking a node checks everything under it. A disabled descendant keeps its
 * state, and a parent is in the value only while everything under it is.
 */
export function cascade<T>(options: CascadeOptions<T>): Selection<T> {
  const { value, compareWith, nodes, descendantsOf } = options;

  /** Those of `values` with one of `inner` under them, from the deepest. */
  const above = (values: readonly T[], inner: readonly T[]): T[] => {
    if (inner.length === 0) {
      return [];
    }
    const isInner = membership(inner, compareWith());
    return values
      .map((candidate) => ({ candidate, under: descendantsOf(candidate) }))
      .filter(({ under }) => under.some(isInner))
      .sort((a, b) => a.under.length - b.under.length)
      .map(({ candidate }) => candidate);
  };

  const groupOf = (values: readonly T[]) => {
    const equals = compareWith();
    const isDisabled = options.isDisabled();
    const group: T[] = [];
    const locked: T[] = [];
    const deciding: T[] = [];
    for (const target of values) {
      const descendants = descendantsOf(target);
      const free = descendants.filter((descendant) => !isDisabled(descendant));
      group.push(target, ...free);
      locked.push(...descendants.filter(isDisabled));
      deciding.push(...(descendants.length > 0 ? free : [target]));
    }
    const unique = dedupeValues(group, equals);
    const blocked = above(unique, dedupeValues(locked, equals));
    const isBlocked = membership(blocked, equals);
    return {
      group: unique,
      parents: [
        ...blocked.filter((parent) => !isDisabled(parent)),
        ...valuesOf(ancestorsOf(values).filter((node) => node.selectable() && !node.disabled())),
      ],
      deciding: deciding.filter((candidate) => !isBlocked(candidate)),
    };
  };

  const ancestorsOf = (values: readonly T[]): ForTreeNode<T>[] => {
    const nodeOf = lookupByValue(
      nodes().filter((node) => !isUnset(node.value())),
      (node) => node.value() as T,
      compareWith(),
    );
    const found = new Set<ForTreeNode<T>>();
    for (const target of values) {
      let node = nodeOf(target)?.parent;
      while (node && !found.has(node)) {
        found.add(node);
        node = node.parent;
      }
    }
    return [...found].sort((a, b) => b.level() - a.level());
  };

  /** Writes `next`, with each of `parents` in it only when everything under it is. */
  const settle = (parents: readonly T[], next: readonly T[]): void => {
    const equals = compareWith();
    let result = next;
    for (const ancestor of parents) {
      const isChecked = membership(result, equals);
      const descendants = descendantsOf(ancestor);
      const full = descendants.every(isChecked);
      if (descendants.length > 0 && full !== isChecked(ancestor)) {
        result = full ? [...result, ancestor] : result.filter((other) => !equals(other, ancestor));
      }
    }
    value.set(result);
  };

  return {
    add: (values) => {
      const { group, parents } = groupOf(values);
      settle(parents, appendMissing(value(), group, compareWith()));
    },
    toggle: (values) => {
      const { group, parents, deciding } = groupOf(values);
      const inGroup = membership(group, compareWith());
      settle(
        parents,
        deciding.every(membership(value(), compareWith()))
          ? value().filter((selected) => !inGroup(selected))
          : appendMissing(value(), group, compareWith()),
      );
    },
  };
}

/** The values of `nodes` that are written. */
export function valuesOf<T>(nodes: readonly ForTreeNode<T>[]): T[] {
  return nodes.map((node) => node.value()).filter((value): value is T => !isUnset(value));
}
