import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ForMenuContent, ForMenuItem, ForMenuSub, ForMenuSubTrigger } from 'forty-cdk/kit-menu';
import { ForMenubar, ForMenubarTrigger } from 'forty-cdk/kit-menubar';

/** A menubar of the kit, whose surfaces stay inside the bar, between two fields. */
@Component({
  selector: 'app-kit-menubar-fixture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ForMenubar,
    ForMenubarTrigger,
    ForMenuContent,
    ForMenuItem,
    ForMenuSub,
    ForMenuSubTrigger,
  ],
  template: `
    <input data-testid="before" aria-label="Before" />
    <div forMenubar [(value)]="open" ariaLabel="Application">
      <button data-testid="trigger-file" forMenubarTrigger value="file">File</button>
      @if (open() === 'file') {
        <div data-testid="menu-file" forMenuContent>
          <button data-testid="item-new" forMenuItem (activate)="chosen.set('new')">New</button>
          <div forMenuSub #recent="forMenuSub">
            <button data-testid="item-recent" forMenuSubTrigger>Open recent</button>
            @if (recent.open()) {
              <div data-testid="menu-recent" forMenuSubContent>
                <button data-testid="item-notes" forMenuItem>notes.txt</button>
              </div>
            }
          </div>
        </div>
      }
      <button data-testid="trigger-edit" forMenubarTrigger value="edit">Edit</button>
      @if (open() === 'edit') {
        <div data-testid="menu-edit" forMenuContent>
          <button data-testid="item-undo" forMenuItem>Undo</button>
        </div>
      }
    </div>
    <input data-testid="after" aria-label="After" />
    <output data-testid="chosen">{{ chosen() }}</output>
  `,
})
export class KitMenubarFixture {
  protected readonly open = signal<string | null>(null);
  protected readonly chosen = signal('');
}
