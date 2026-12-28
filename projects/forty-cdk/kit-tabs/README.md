---
title: Tabs on the kit
group: none
archetype: [headless-utility]
foldInto: kit#primitives-on-the-kit
---

# Tabs on the kit

[Tabs](../tabs/README.md) rebuilt on the [kit](../kit/README.md), from `forty-cdk/kit-tabs`. It is experimental and can change in any version.

## API

The pieces, inputs and outputs are the published ones. These differ:

| Where              | Difference                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ForTabs`          | Has no `roving`, `navigate()`, `isSelected()`, `triggerIdFor()`, `contentIdFor()`, `isFirstEnabledTrigger()` or `hasSelectedTrigger`. `select()` stays |
| `ForTabsTrigger`   | Works only inside `[forTabsList]`, which handles its clicks and keys. It has no `id` member                                                            |
| `ForTabsContent`   | Has no `id` member                                                                                                                                     |
| `FOR_TABS_CONTEXT` | Holds the lists `triggers` and `panels` instead of the registration methods                                                                            |

Two `[forTabsList]` with the same tabs, such as one for wide windows and one for narrow ones, each have a tab stop. Hide the one you do not show with `display: none`.

In manual activation, `Tab` comes back to the list at the selected tab, and not at the last focused one.
