import { ChangeDetectionStrategy, Component } from '@angular/core';

import { EXAMPLE_SOURCES } from '../../doc/example-source';
import { DemoLayout } from '../../ui/demo-layout';
import { PrimitivePage } from '../../ui/primitive-page';
import { KitPickerExample } from './examples/picker.example';
import { SOURCES } from './sources.generated';
import { DOC } from '../../../generated/docs/primitives/kit.generated';

@Component({
  selector: 'app-kit-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PrimitivePage, DemoLayout, KitPickerExample],
  providers: [{ provide: EXAMPLE_SOURCES, useValue: SOURCES }],
  template: `
    <primitive-page slug="kit" [doc]="doc">
      <demo-layout hero sourcePath="kit/examples/picker.example.ts">
        <app-kit-picker-example />
      </demo-layout>
    </primitive-page>
  `,
})
export class KitPage {
  protected readonly doc = DOC;
}
