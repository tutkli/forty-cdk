import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ForDropdownMenu, ForDropdownMenuTrigger } from 'forty-cdk/kit-dropdown-menu';
import { ForMenuContent, ForMenuItem } from 'forty-cdk/kit-menu';
import { ForToggleGroup, ForToggleGroupItem } from 'forty-cdk/kit-toggle-group';
import { ForToolbar, ForToolbarButton, ForToolbarLink } from 'forty-cdk/kit-toolbar';

/**
 * A toolbar of the kit with a menu, a group of toggles and a link, then a group on its own with an
 * item pressed. `?orientation=vertical` turns the toolbar.
 */
@Component({
  selector: 'app-kit-toolbar-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ForDropdownMenu,
    ForDropdownMenuTrigger,
    ForMenuContent,
    ForMenuItem,
    ForToggleGroup,
    ForToggleGroupItem,
    ForToolbar,
    ForToolbarButton,
    ForToolbarLink,
  ],
  template: `
    <input data-testid="before" aria-label="Before" />
    <div forToolbar ariaLabel="Formatting" [orientation]="orientation">
      <button data-testid="undo" forToolbarButton>Undo</button>
      <div forDropdownMenu #menu="forDropdownMenu">
        <button data-testid="more" forToolbarButton forDropdownMenuTrigger>More</button>
        @if (menu.open()) {
          <div data-testid="menu" forMenuContent>
            <button data-testid="cut" forMenuItem>Cut</button>
            <button data-testid="copy" forMenuItem>Copy</button>
          </div>
        }
      </div>
      <div forToggleGroup multiple ariaLabel="Style" [(value)]="style">
        <button data-testid="bold" forToggleGroupItem value="bold">Bold</button>
        <button data-testid="italic" forToggleGroupItem value="italic">Italic</button>
      </div>
      <a data-testid="link" forToolbarLink href="#help" disabled>Help</a>
    </div>
    <input data-testid="between" aria-label="Between" />
    <div forToggleGroup ariaLabel="Alignment" [(value)]="align">
      <button data-testid="left" forToggleGroupItem value="left">Left</button>
      <button data-testid="center" forToggleGroupItem value="center">Center</button>
      <button data-testid="right" forToggleGroupItem value="right">Right</button>
    </div>
    <input data-testid="after" aria-label="After" />
  `,
})
export class KitToolbarFixture {
  protected readonly orientation: 'horizontal' | 'vertical' =
    inject(ActivatedRoute).snapshot.queryParamMap.get('orientation') === 'vertical'
      ? 'vertical'
      : 'horizontal';
  protected readonly style = signal<readonly string[]>([]);
  protected readonly align = signal<readonly string[]>(['center']);
}
