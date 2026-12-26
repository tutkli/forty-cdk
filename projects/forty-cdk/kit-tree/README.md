---
title: Tree on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# Tree on the kit

[Tree](../tree/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-tree`. It is experimental and can change in any version. Dragging nodes is not available.

## API

The pieces, inputs and outputs are the published ones. These differ:

| Where                                    | Difference                                                                                                         |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `[items]`                                | The values at the first level, to mount only some nodes. It replaces `[forTreeVirtualized]` and the flattened list |
| `[childrenOf]`                           | The values under one of `[items]`, or `undefined` when it can have none                                            |
| `visible()`                              | The nodes to show, in order, each with its `value()`, `level()` and `expandable()`                                 |
| `[totalOf]`                              | How many nodes hang from one, or are at the first level for `null`, when only part is loaded. `'unknown'` is valid |
| `[isItemDisabled]`, `[isItemSelectable]` | What `[disabled]` and `[selectable]` say of a node, for the values of `[items]`                                    |
| `[itemToLabel]`                          | What typing looks for in a value of `[items]`                                                                      |
| `(scrollToIndex)`                        | The node at this index of `visible()` has to be shown, and it is not mounted                                       |
| `[forTreeItem]`                          | Has no `[level]`, `[setSize]`, `[posInSet]` or `itemIndex`: the tree knows them                                    |
| `checkState()`                           | Returns `true`, `false` or `'mixed'`                                                                               |
| `FOR_TREE_CONTAINER_CONTEXT`             | Does not exist. A node finds its parent by injection                                                               |
| `[forTreeNodeDrag]`, `moveTreeNode()`    | Do not exist                                                                                                       |

- With `[items]`, `[cascade]` needs no `[descendantsOf]`, and ranges, `*` and `[selectionFollowsFocus]` reach the nodes that are not mounted.
- `Ctrl+Shift+Home` and `Ctrl+Shift+End` select up to that end.
- `Tab` enters the tree at the selected node, and not at the last focused one. No node is highlighted while focus is outside.
- A tree of a thousand nodes with all of them mounted takes longer to render than the published one. Mount only the ones in view.

### Load by pages

`visible()` comes from the `[items]` that Angular last rendered. Load the next page only when the tree already has your current data, or the page that has just arrived does not count and you ask for one too many.

<!-- snippet: fragment -->

```ts
private readonly tree = viewChild.required<ForTree<string>>('tree');
private readonly upToDate = computed(() => this.tree().items() === this.rows());

constructor() {
  injectInfiniteScroll({
    range: this.virtualizer.range,
    count: computed(() => this.tree().visible().length),
    disabled: computed(() => this.loading() || !this.hasMore() || !this.upToDate()),
    onLoadMore: () => this.loadNextPage(),
  });
}
```
