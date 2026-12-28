import {
  ChangeDetectionStrategy,
  Component,
  inject,
  model,
  signal,
  ViewEncapsulation,
} from '@angular/core';

import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent, ForMenuItem, ForMenuSub, ForMenuSubTrigger } from 'forty-cdk/kit-menu';
import {
  ForSelect,
  ForSelectContent,
  ForSelectOption,
  ForSelectTrigger,
} from 'forty-cdk/kit-select';
import { ForTabs, ForTabsList, ForTabsTrigger } from 'forty-cdk/kit-tabs';

@Component({
  selector: 'app-shadow-control',
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `<button (click)="pressed.set(true)">Inside</button>`,
})
class ShadowControl {
  readonly pressed = model(false);
}

@Component({
  selector: 'app-shadow-quantity',
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `<input aria-label="Quantity" /><a href="/kit-consumer-controls#there">There</a>`,
})
class ShadowQuantity {}

@Component({
  selector: 'app-shadow-tabs',
  encapsulation: ViewEncapsulation.ShadowDom,
  imports: [ForTabsTrigger],
  template: `
    <button forTabsTrigger value="a">A</button>
    @if (fixture.tab()) {
      <button forTabsTrigger value="b" (keydown.x)="fixture.tab.set(false)">B</button>
    }
    <button forTabsTrigger value="c">C</button>
  `,
})
class ShadowTabs {
  protected readonly fixture = inject(KitConsumerControlsFixture);
}

/**
 * Surfaces of the kit with controls of the application in them: fields, a web component and a frame.
 * There is another frame beside them, and two surfaces that can be open at once.
 */
@Component({
  selector: 'app-kit-consumer-controls-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
    ForMenuSub,
    ForMenuSubTrigger,
    ForSelect,
    ForSelectContent,
    ForSelectOption,
    ForSelectTrigger,
    ForTabs,
    ForTabsList,
    ShadowControl,
    ShadowQuantity,
    ShadowTabs,
  ],
  styles: `
    .list {
      width: 200px;
      padding: 8px;
      background: #eee;
    }
    .list button {
      display: block;
    }
    .side {
      position: fixed;
      top: 20px;
      right: 20px;
    }
    .corner {
      position: fixed;
      right: 20px;
      bottom: 20px;
    }
    iframe {
      width: 120px;
      height: 60px;
    }
  `,
  template: `
    <div forDropdownMenu #menu="forDropdownMenu" [(open)]="menuOpen">
      <button forDropdownMenuTrigger data-testid="menu-trigger">Menu</button>
      @if (menu.open()) {
        <div forMenuContent class="list" data-testid="menu">
          <input data-testid="menu-field" aria-label="Filter" />
          <button forMenuItem data-testid="apple">Apple</button>
          <button forMenuItem>Banana</button>
          <div forMenuSub #more="forMenuSub">
            <button forMenuSubTrigger data-testid="more-trigger">More</button>
            @if (more.open()) {
              <div forMenuSubContent class="list" data-testid="more">
                <button forMenuItem data-testid="cherry">Cherry</button>
                <input data-testid="more-field" aria-label="Filter more" />
                <button data-testid="more-clear">Clear</button>
              </div>
            }
          </div>
          <app-shadow-control data-testid="shadow" [(pressed)]="pressed" />
          <app-shadow-quantity forMenuItem data-testid="quantity" />
          <iframe data-testid="inner-frame" title="Help" srcdoc="<p id=in>Help</p>"></iframe>
          <button data-testid="apply">Apply</button>
        </div>
      }
    </div>

    <button data-testid="after-menu">After the menu</button>
    <div class="side">
      <div forSelect #size="forSelect">
        <button forSelectTrigger aria-label="Size" data-testid="size-trigger">Size</button>
        @if (size.open()) {
          <div forSelectContent class="list" data-testid="size">
            <input data-testid="size-field" aria-label="Find a size" />
            <button forSelectOption value="small">small</button>
            <button forSelectOption value="xl">xl</button>
          </div>
        }
      </div>
      <button data-testid="open-both" (click)="openBoth(size)">Both</button>
      <button data-testid="open-menu-last" (click)="openMenuLast(size)">Menu last</button>
    </div>
    <div class="corner">
      <button data-testid="outside">Outside</button>
      <iframe data-testid="frame" title="Page" srcdoc="<p id=in>Page</p>"></iframe>
    </div>
    <div forTabs value="a" activationMode="manual">
      <div forTabsList data-testid="tabs"><app-shadow-tabs /></div>
    </div>
    <output data-testid="pressed">{{ pressed() }}</output>
  `,
})
export class KitConsumerControlsFixture {
  protected readonly menuOpen = signal(false);
  protected readonly pressed = signal(false);
  readonly tab = signal(true);

  protected openBoth(size: ForSelect<string>): void {
    this.menuOpen.set(true);
    setTimeout(() => size.open.set(true), 100);
  }

  protected openMenuLast(size: ForSelect<string>): void {
    size.open.set(true);
    setTimeout(() => this.menuOpen.set(true), 100);
  }
}
