---
title: Tree on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# Tree on the kit

[Tree](../tree/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-tree`. It is experimental and can change in any version.

## API

The pieces, inputs and outputs are the published ones. These differ:

| Where                                       | Difference                                                                                                                                  |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `[items]`                                   | The values at the first level, to mount only some nodes. It replaces `[forTreeVirtualized]` with its inputs, and the flattened list         |
| `[childrenOf]`                              | The values under one of `[items]`, or `undefined` when it can have none. Return `[]` for the ones that are not loaded yet                   |
| `visible()`                                 | The nodes to show, in order, each with its `value()`, `level()` and `expandable()`. It replaces `visibleNodes()`                            |
| `[totalOf]`                                 | How many nodes hang from one, or are at the first level for `null`, when only part is loaded. `'unknown'` is valid. It replaces `[setSize]` |
| `[offsetOf]`                                | How many nodes come before the first loaded one, with the same argument. It replaces `[posInSet]`                                           |
| `[firstLevel]`                              | The level of the first nodes, for a tree that shows a branch of a larger one. It replaces `[level]`                                         |
| `[isItemDisabled]`, `[isItemSelectable]`    | What `[disabled]` and `[selectable]` say of a node, for the values of `[items]`                                                             |
| `[itemToLabel]`                             | What typing looks for in a value of `[items]`, and its name when it is dragged. The label and the `[textValue]` of a node do not count then |
| `(scrollToIndex)`                           | On `[forTree]`. The node at this index of `visible()` has to be shown, and it is not mounted                                                |
| `checkState()`                              | Returns `true`, `false` or `'mixed'`                                                                                                        |
| The members of the root and of a node       | Have other names: see [Members](#members)                                                                                                   |
| `FOR_TREE_CONTEXT`, `FOR_TREE_ITEM_CONTEXT` | Hold the root and the node themselves                                                                                                       |
| `FOR_TREE_CONTAINER_CONTEXT`                | Does not exist. A node finds its parent by injection, and a subclass of the root provides only `FOR_TREE_CONTEXT`                           |
| `[forTreeNodeDrag]`                         | Also works with `[items]`, and scrolls near an edge: see [Dragging nodes](#dragging-nodes)                                                  |
| `FOR_TREE_NODE_DRAG_CONTEXT`                | Holds the `ForTreeNodeDrag` itself. There is no `ForTreeNodeDragContext` type                                                               |
| Types                                       | There is no `ForTreeContainerContext`, `ForTreeItemContext`, `ForTreeItemHandle` or `ForTreeVisibleNode`. A node is a `ForTreeNode`         |
| Codes of the messages                       | Are `FORCDK-KIT-TREE-…`                                                                                                                     |

It also behaves differently here:

- **`Tab` enters the tree at the selected node**, and not at the last focused one. No node is highlighted while focus is outside, except the one under the pointer.
- **`Ctrl+Shift+Home` and `Ctrl+Shift+End` select up to that end** with `multiple`. The published one only moves.
- **A press on `[forTreeItemToggle]` or `[forTreeItemCheckbox]` goes up through your elements.** A `(click)` of yours on the row hears it: look at `event.target` before acting.
- **Focus is already on the pressed node when `(itemActivate)` emits**, so you can move it from there.
- **`Ctrl+A` with `[cascade]` clears the selection when everything under each parent is in `value`**, also if the parent itself is not. The published one adds the parent first.
- **A tree of a thousand nodes with all of them mounted takes longer to render.** Mount only the ones in view.

### Members

| Published                                                  | Here                                            |
| ---------------------------------------------------------- | ----------------------------------------------- |
| `navigate()`, `roving`                                     | `highlight.goTo(index)`, or `focusNode(node)`   |
| `expandOrEnter()`, `collapseOrLeave()`, `expandSiblings()` | `setExpanded(value, open)`, or write `expanded` |
| `extendByArrow()`, `selectRangeToFocused()`, `selectAll()` | Write `value`                                   |
| `activeDescendantId()`                                     | `highlight.host()?.id`                          |
| `totalCount()`                                             | `visible().length`                              |
| `id()` of a node                                           | The `id` of its element                         |
| `posinset()`, `setsize()` of a node                        | `tree.positionOf(item)`                         |
| `checkboxMode()` of a node                                 | `tree.selectionMode() === 'checkbox'`           |
| `focusItem()` of a node                                    | `focus()`                                       |

### Trees with `[items]`

- **`[cascade]` finds what hangs from a node with `[childrenOf]`.** Bind `[descendantsOf]` too when some children are not loaded: it then says every value under a node, so return the loaded ones as well.
- **A disabled node keeps its state in the cascade, also inside a collapsed branch.** The tree asks `[isItemDisabled]` and `[isItemSelectable]` about every value under a node, the ones of `[descendantsOf]` included. The published one only knows the nodes that are mounted.
- **`[disabled]`, `[selectable]` and `[textValue]` of a node are not read.** In development, a warning says so when they contradict what the tree has.
- **Ranges, `Ctrl+A`, `*`, typing and `[selectionFollowsFocus]` reach the nodes that are not mounted.** The `selectionFollowsFocus` of `provideForTreeDefaults()` counts too, so an app that turns it on changes the value of these trees with the arrows. The published one leaves virtualized trees out of the default.
- **The values must be in memory.** `End` goes to the last loaded node. A tree that only knows how many rows there are cannot jump to one that is not loaded, as `[totalCount]` allows.
- **A selected value that is not loaded is kept**, and focus enters the tree at the first enabled node. The user stays there when the value is loaded. Load its page first if the user has to start at it.
- **Leave no gaps in `[items]` or in what `[childrenOf]` returns.** Only the loaded values go there, one after another. See [what happens with a gap](../kit/README.md#virtualized-lists-take-items). To jump to nodes that are not loaded, use the [published Tree](../tree/README.md#virtualization).

### Dragging nodes

`[forTreeNodeDrag]`, `[forTreeNodeDragHandle]` and `moveTreeNode()` have the inputs, outputs, keys, attributes and `dragAnnounce…` defaults of the [published ones](../tree/README.md#drag--drop).

- **What contains the tree scrolls while you drag.** With the pointer, when it is near an edge: `autoScrollEdgeSize` and `autoScrollMaxSpeed` of `provideForDragDropDefaults()` say how near and how fast. With the keyboard, to show where the node goes.
- **A tree with `[items]` can be dragged too.** The lifted node can be unmounted, and the keyboard goes past the mounted ones with `(scrollToIndex)`. Nothing else is needed.
- **With pages, the indexes of `(nodeDrop)` count only the loaded nodes**, as `moveTreeNode()` needs. If you save them, add what `[offsetOf]` returns for that parent. Announcements already count every node, with `[offsetOf]` and `[totalOf]`.
- **Moving sideways changes the level.** Each level is as wide as the difference between the elements of the nodes, or 24 pixels when they all start at the same place, as when you indent with padding.
- **The pointer reaches every place inside an open node.** In the published one, the upper half of what an open node shows counts as the node itself.
- **A `[forTreeNodeDragHandle]` must be inside a node.** Outside of one it fails with `FORCDK-KIT-TREE-003`.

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
