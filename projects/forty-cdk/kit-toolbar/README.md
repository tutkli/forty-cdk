---
title: Toolbar on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# Toolbar on the kit

[Toolbar](../toolbar/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-toolbar`. It is experimental and can change in any version. A group of toggles inside it comes from [`forty-cdk/kit-toggle-group`](../kit-toggle-group/README.md): one from `forty-cdk/toggle` has a tab stop of its own.

## API

The pieces, selectors, inputs and outputs are the published ones. These differ:

| Where                                | Difference                                                                                                                  |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `ForToolbar`                         | Holds the list `items` instead of `roving`, `navigate()`, `isFirstFocusableItem()`, `registerItem()` and `unregisterItem()` |
| `ForToolbarButton`, `ForToolbarLink` | Have no `tabindex` member                                                                                                   |
| `FOR_TOOLBAR_CONTEXT`                | Holds `orientation`, `disabled` and the list `items`. There is no `ForToolbarItemHandle` type                               |
| Codes of the messages                | Are `FORCDK-KIT-TOOLBAR-…`                                                                                                  |

It also behaves differently here:

- **An arrow that opens a menu does only that.** In a vertical toolbar, `ArrowDown` on a button that is also a menu trigger opens its menu. The published one also moves the tab stop to the next control.
- **Enabling the toolbar again brings the tab stop back** to the last control used, and not to the first one.

A control of your own joins the toolbar with `item()` from `forty-cdk/kit`, called while it is constructed: `item(inject(FOR_TOOLBAR_CONTEXT).items, { disabled: () => this.disabled() })`. It then has its place in the arrows and the shared tab stop.
