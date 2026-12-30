---
title: Kit
group: utilities
archetype: [headless-utility]
---

# Kit

The blocks to build your own accessible primitives with: ARIA roles, lists with a single tab stop, keyboard movement, type-to-search and popups, each a function you call in the constructor of a directive. It is experimental and can change in any version.

> **Experimental.** Every export of `forty-cdk/kit` and of the `forty-cdk/kit-*` entry points can change or disappear in any version, a patch included. Pin the exact version of the package if you depend on them. Nothing else in the package changes for you: an app that imports only the published primitives loads none of this code.

## When to choose

- **Use a published primitive** when one fits. It is stable, and wrapping it in your design system takes less code than building it again.
- **Use the kit** when no primitive has the shape you need, such as a colour grid, a rating or a list that opens from an unusual control. You decide the pieces, the inputs and the behaviour, and the kit takes care of ids, roles, focus and dismissal.
- **Use plain Angular** when the platform already does it. A `<button>`, a `<dialog>` or a radio input needs no kit.
- **Do not use it** in a library that you publish with a stability promise of its own, because the kit has none yet.

You still choose the pattern. Start from the [WAI-ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/patterns/): it says which roles, states and keys your piece owes, and the kit does not check that you picked the right ones.

## Browsers

The surfaces of the kit need the [native popover](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API): Chrome and Edge 114, Safari 17 and Firefox 125, or later. This covers everything made with `surface()`, and so the menus, the popover, the tooltip, the hover card, the select, the combobox and the time picker of the kit.

There is no fallback and no warning. In an older browser the surface opens, but it is painted among the elements around it, so one of them can clip it or cover it. If you support one, use the published primitives, which do not need the popover.

## Examples

A button that opens a [listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/) to pick one value. Four directives make the piece, and the component at the end uses it.

```ts
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import {
  activate,
  beside,
  host,
  item,
  items,
  linear,
  opens,
  popup,
  ReplayedEvents,
  role,
  rovingFocus,
  surface,
  typeahead,
} from 'forty-cdk/kit';

@Directive({ selector: '[appPicker]', exportAs: 'appPicker' })
export class Picker {
  readonly value = model<string | null>(null);
  readonly open = signal(false);
  readonly popup = popup(this.open, {
    primitive: 'picker',
    owner: '[appPicker]',
    claimant: '[appPickerTrigger]',
  });

  pick(value: string, event: Event): void {
    this.value.set(value);
    this.popup.hide('select', event);
  }
}

@Directive({ selector: 'button[appPickerTrigger]', hostDirectives: [ReplayedEvents] })
export class PickerTrigger {
  constructor() {
    const picker = inject(Picker);
    opens(() => picker.popup, { has: 'listbox', keys: ['ArrowDown', 'ArrowUp'] });
  }
}

@Directive({ selector: '[appPickerList]' })
export class PickerList {
  readonly #picker = inject(Picker);
  readonly options = items<string>({ start: this.#picker.value, tabStop: () => false });

  constructor() {
    const { popup } = this.#picker;
    const self = host();
    self.attr('tabindex', () => -1);
    role('listbox', { labelledby: () => popup.trigger()?.id ?? null });
    surface(popup, {
      place: beside({ align: signal('start') }),
      focus: () => this.options.entryHost()?.element ?? self.element,
      restore: (elsewhere) => !elsewhere,
      tabOut: (event) => !event.shiftKey,
    });
    typeahead(() => this.options, {
      from: () => this.options.at(),
      onMatch: (index) => this.options.goTo(index),
    });
    rovingFocus(this.options, linear());
    activate(this.options, (value, event) => this.#picker.pick(value, event));
  }
}

@Directive({ selector: '[appPickerOption]' })
export class PickerOption {
  readonly value = input.required<string>({ alias: 'appPickerOption' });

  constructor() {
    const picker = inject(Picker);
    role('option', { selected: () => this.value() === picker.value() });
    item(inject(PickerList).options, { value: this.value, text: this.value });
  }
}

@Component({
  selector: 'app-kit-picker-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Picker, PickerTrigger, PickerList, PickerOption],
  template: `
    <div appPicker #picker="appPicker" [(value)]="priority">
      <button type="button" appPickerTrigger class="trigger">
        Priority: {{ priority() ?? 'None' }}
      </button>
      @if (picker.open()) {
        <div appPickerList class="list">
          @for (option of priorities; track option) {
            <div [appPickerOption]="option" class="option">{{ option }}</div>
          }
        </div>
      }
    </div>
  `,
})
export class KitPickerExample {
  protected readonly priorities = ['Low', 'Medium', 'High', 'Urgent'];
  protected readonly priority = signal<string | null>(null);
}
```

## API

Call every function while a directive or component is constructed, unless its description says otherwise. The ones that act on an element act on the host of the class that calls them.

### The element

| Export           | What it does                                                                                                                                                                                                                |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `host()`         | The `Host` of the element, shared by every directive on it. `attr()` contributes an attribute the consumer can replace, `state()` one they cannot, `on()` a handler. `followId()` makes its `id` the one of an `[id]` input |
| `role()`         | Sets the role together with the ARIA states it takes. A state the role requires is required by the type too                                                                                                                 |
| `ReplayedEvents` | A host directive that hands the piece the clicks and keys made before hydration                                                                                                                                             |

### Lists

| Export                                        | What it does                                                                                                                   |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `items()`                                     | Creates a list: its values, where the user is in it and the elements that show it                                              |
| `item()`                                      | Makes the element an item of a list, with its tab stop and its disabled state. Each element that works the list has a tab stop |
| `member()`                                    | Joins a list without taking part in its tab stop, for an element that pairs with a value: a panel                              |
| `unsetInput()`                                | The initial value of an `input()` whose binding is mandatory but may arrive after the item is built                            |
| `highlight()`                                 | The item the user is on, by pointer or by focus                                                                                |
| `pointerHighlight()`, `pointerFocus()`        | Move the highlight with the pointer. The second makes the keyboard act on that item too                                        |
| `selectionOf()`, `rangeSelection()`           | Hold a selection of several values, and extend it with `Shift` and `Ctrl`                                                      |
| `activate()`, `removeOnKeys()`, `typeahead()` | Press an item, remove it with `Backspace` or `Delete`, and find it by typing                                                   |

### Keyboard movement

| Export                    | What it does                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| `rovingFocus()`           | Moves DOM focus through the list and keeps a single tab stop in it                               |
| `virtualFocus()`          | Keeps DOM focus on the element while the user moves, for a field or for items that are unmounted |
| `moveOnKeys()`            | Moves through a list that no single element contains                                             |
| `linear()`                | A movement in one dimension, with the arrows, `Home` and `End`                                   |
| `branches()`, `tabRing()` | Movements between the levels of a hierarchy, and round a few elements with `Tab`                 |
| `either()`                | Joins several movements. The first that knows the key wins                                       |

A movement is any function of type `Move`: it takes the key and the place the user is at, and returns the index to go to, `null` when there is nowhere to go or `undefined` when the key is not its own. Write one for a layout that `linear()` does not cover, such as a grid.

### Dragging

This is for a piece of your own. To reorder a list, or move items between lists, use the directives of [Drag & Drop](../drag-drop/README.md).

| Export         | What it does                                                                                                                                                                                               |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `drag()`       | Lets the user move the items of a list with the pointer or with the keyboard. It takes care of the keys to lift, drop and cancel, the copy under the pointer, the announcements and the focus after a drop |
| `dragHandle()` | Makes the element a handle. The pointer then drags its item only from it                                                                                                                                   |

You write `aim`, which says where an item goes with each gesture. It receives the items with their boxes and returns a place of the shape you need: an index in a list, or a parent and an index in a tree. The list never changes on its own: do it in `onDrop`.

What contains the list scrolls when the pointer is near an edge. When only part of the items is mounted, the others have `null` as their `rect`, and `shows` says which item to bring into view when the keyboard moves the lifted one. Focus must then stay on the element, as with `virtualFocus()`.

Here a place is the index the item will have:

<!-- snippet: fragment -->

```ts
protected readonly dragged = drag<string, number>(this.list, {
  aim: (rows, gesture, item, index) => {
    switch (gesture.type) {
      case 'lift':
        return gesture.at;
      case 'point': {
        const below = rows.findIndex(({ rect }) => rect && gesture.to.y < rect.top + rect.height / 2);
        return below < 0 ? rows.length : below;
      }
      case 'key': {
        const step = { ArrowUp: -1, ArrowDown: 1 }[gesture.event.key];
        return step ? Math.max(0, Math.min(rows.length, (index ?? 0) + step)) : null;
      }
      case 'stay':
        return index;
    }
  },
  onDrop: (item, index) => this.moved.emit({ item, index }),
  announce: {
    lift: (name) => `${name} lifted`,
    move: (name, index) => `${name}: position ${index + 1}`,
    drop: (name, index) => `${name} dropped at position ${index + 1}`,
    cancel: (name) => `${name} is back in its place`,
    refuse: (name) => `${name} cannot go there`,
  },
});
```

### Popups

| Export                            | What it does                                                                                                     |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `popup()`                         | Relates an `open` signal, the elements that open it and the surface it shows                                     |
| `opens()`                         | Makes a button open and close it, with its ARIA attributes                                                       |
| `trigger()`, `controls()`         | Relate an element that opens it in its own way, or one that holds it, such as a text field                       |
| `surface()`                       | Makes the element the surface: above the page, dismissed with `Escape` and outside presses, with focus managed   |
| `beside()`, `over()`              | Place the surface next to what it refers to, or a list with the selected item over it                            |
| `arrow()`                         | An arrow for `beside()`, on the edge of the surface that faces the reference                                     |
| `isolate()`                       | Makes the rest of the page inert while the surface is open                                                       |
| `hover()`, `contextArea()`        | Open it by resting the pointer, or with a right click, a long press and `Shift+F10`                              |
| `peek()`, `peekTrigger()`         | Show it while the user is on an element, with the pointer or with keyboard focus, as a tooltip or a preview does |
| `gate()`, `cause()`, `mayClose()` | Refuse a change of `open`, know why it is changing, and emit the cancelable outputs that go with it              |
| `dismisses()`                     | Closes the popup on `Escape` from an element that works it from outside the surface                              |

`popup.closedBy()` says why it closed. `PopupReason` has the reasons of the kit, and any other string is yours. To have all of them checked, name them: `popup<PopupReason | 'select'>(…)`. The menus, the popover, the tooltip, the hover card, the select, the combobox and the time picker export theirs as `ForMenuCloseReason`, `ForPopoverCloseReason`, `ForTooltipCloseReason`, `ForHoverCardCloseReason`, `ForSelectCloseReason`, `ForComboboxCloseReason` and `ForTimePickerCloseReason`.

## Rules for a piece

- **The order of the calls is the order of the handlers.** When two handlers take the same key, the first call wins. Call `typeahead()` before `activate()`, so that a space inside a search is not a press.
- **Your handlers run before the listeners of whoever uses the piece.** They cannot prevent one with `preventDefault()`, so give them a way: a cancelable output, or an input that you read in the `when` option.
- **An item says its own text.** `typeahead()` searches the `text` that you give to `item()`, and never reads the element. Without it, typing finds nothing.
- **Say when two values are the same.** If the data can be loaded again as new objects, give `items()` a `compareWith`. The list then stays on the same item, and finds one painted with a copy of its value. It is only asked about a value that is not found by its identity, so a long list costs the same.
- **An element whose value is not in `from` is not an item**, unless you give `items()` `extras: true`. It then goes before or after all of the data, for an "Add new…" beside a virtualized list.
- **The user goes beside an item that leaves the list** while they are on it. With `whenGone: 'start'` they go to where the list is entered, usually the selected item.
- **Ask the list with the event.** `indexAt(event)` and `keyedAt(event)` find an item inside an open shadow root, and `event.target` does not.
- **A control beside the items keeps its keys.** In a text field of yours inside a list or a surface, typing and the arrows are for the field. `Tab` goes to the next control, and closes the surface when there is none.
- **An outside press closes one surface and the ones it was opened from.** Another surface that is open on its own waits for the next press, unless its `cascade` option says otherwise. `Escape` is for the surface opened last.
- **What opens with `peek()` needs a `passive` surface.** It closes when the user leaves, not with an outside press, and the surface below still hears that press.
- **Read your inputs inside functions.** They have no value yet while the directive is constructed, and that is why the options are functions or signals.
- **Announce what the user cannot see.** When something changes away from where they are, such as the number of results, inject `LiveAnnouncer` from [`forty-cdk/visually-hidden`](../visually-hidden/README.md). `drag()` already announces its own changes.
- **The surface mounts when you say.** Render it inside `@if (open())`, and keep `open` in a signal of the root.
- **Test it in a browser too.** jsdom has no popovers: [`installPopoverPolyfill()`](../testing/README.md#browser-apis-jsdom-lacks) makes your unit specs work, and focus, layers and position need a real browser.

## What changes from the published primitives

Fifteen primitives are also available rebuilt on the kit, with the same names and selectors. They work beside the published ones in one app, as long as each family comes from a single place: do not mix pieces of `forty-cdk/select` with pieces of `forty-cdk/kit-select`.

### The surface stays where you write it

A published menu or list of options moves to the end of `<body>`. A surface of the kit stays at its place in the document, and the browser paints it above everything.

- **It inherits the styles around it.** In a table header it takes the bold weight, and in a clickable cell the pointer cursor. Set on the surface every property you depend on: `cursor`, `font-weight`, `font-variant-numeric`, `overflow-wrap`, `text-align` and `white-space` are the usual ones.
- **Its events go up through your elements.** A `(click)` on a row hears the presses inside a menu written in that row. The published Table and Tree already ignore them. In your own listener, look at `event.target` before acting.
- **`:hover` on an ancestor applies** while the pointer is over the surface.
- **Selectors that count on `body > …` stop matching**, and so do tests that look for the surface there.

### `preventDefault()` in a template no longer vetoes

A primitive answers a click or a key on its own element before your listeners, whether or not the default action was prevented. To keep a surface open or an item from being chosen, prevent the event of the matching output: `(escapeKeyDown)`, `(interactOutside)`, `(activate)` or `(itemActivate)`. `Escape` is the exception: an element inside the surface hears it first, and preventing it keeps the surface open.

### Virtualized lists take `[items]`

Select, Combobox and Tree have no `[for…Virtualized]` companion. Bind the whole data in `[items]`, render the part you want and answer `(scrollToIndex)`. Ranges, typing and selection then work over every item, mounted or not. The values must be in memory, at least the pages loaded so far: the keyboard cannot go to a position that has no value yet.

- **Leave no gaps.** An array with holes can throw when the list opens. With `null` or `undefined` in the place of each missing value, the arrows get stuck, because all of them are the same value. With a different placeholder object in each place, the user can choose one as the value, and loses their place when the real one arrives.
- **A selected value that is not loaded is kept, and the list opens at its first enabled item.** Nothing asks you for its page. Load the page before the list opens if the user has to start there.
- **For a list served by random access, use the published primitive.** With `[totalCount]` it goes to any position, and you load the values once it asks for them.

### Wait before loading the next page

An input is updated when Angular renders. Between the moment your data changes and that render, the list still counts the old items, so an infinite scroll that looks at the count asks for one page too many. Compare the input with your data before loading: `tree.items() === rows()`. The [Tree on the kit](../kit-tree/README.md#load-by-pages) shows it.

### The contexts are different

The tokens keep their names, such as `FOR_SELECT_CONTEXT`, but what they hold does not match the published ones. A piece of your own that injects a context must be written again for the kit, and must take the token from the same entry point as the root. `FOR_MENU_CONTEXT` in `forty-cdk/shared` is the published one, and the one of the kit is in `forty-cdk/kit-menu`.

## Primitives on the kit

Each one lists only what differs from the published page. The rest of that page applies.

## SSR

Everything here renders on the server. A popup that starts open is in the server markup with its roles and relations, and it is placed in the browser after hydration. With event replay enabled, add `ReplayedEvents` to the `hostDirectives` of each piece that handles clicks or keys, so that it receives the ones made before hydration.
