import { Component, Directive, input, signal } from '@angular/core';

import { hostStaticAttribute } from 'forty-cdk/core';
import { ForDisclosure, ForDisclosureTrigger } from 'forty-cdk/disclosure';
import {
  ForField,
  ForFieldControl,
  ForFieldDescription,
  ForFieldError,
  ForLabel,
  injectFieldWiring,
} from 'forty-cdk/field';
import { ForFieldset, ForFieldsetLegend } from 'forty-cdk/fieldset';
import { ForListbox } from 'forty-cdk/listbox';

import { hydrationHarness, settleHydration } from '../../test-utils';

@Directive({
  selector: '[staticProbe]',
  host: { '[attr.for]': 'resolvedFor()' },
})
class StaticProbe {
  readonly owned = input<string | null>(null);

  protected readonly resolvedFor = hostStaticAttribute('for', () => this.owned());
}

@Component({
  selector: 'for-host-metadata',
  hostDirectives: [ForListbox],
  host: { 'aria-label': 'Metadata' },
  template: '',
})
class HostMetadataListbox {}

@Directive({ selector: '[retargetProbe]' })
class RetargetProbe {
  readonly target = input<HTMLElement | null>(null);

  constructor() {
    injectFieldWiring({ labelledElement: this.target });
  }
}

@Component({
  selector: 'for-hydrated-attributes',
  imports: [
    ForDisclosure,
    ForDisclosureTrigger,
    ForField,
    ForFieldControl,
    ForFieldDescription,
    ForFieldError,
    ForFieldset,
    ForFieldsetLegend,
    ForLabel,
    ForListbox,
    HostMetadataListbox,
    RetargetProbe,
    StaticProbe,
  ],
  template: `
    <div forListbox [ariaLabel]="name()" data-testid="bound-name"></div>
    <div forListbox aria-label="Static" [ariaLabel]="name()" data-testid="static-name"></div>
    <for-host-metadata data-testid="metadata-name" />

    <div forFieldset data-testid="fieldset">
      @if (named()) {
        <span forFieldsetLegend>Legend</span>
      }
    </div>
    <div forFieldset aria-labelledby="own" data-testid="static-fieldset">
      <span forFieldsetLegend>Legend</span>
    </div>

    <div forField>
      @if (named()) {
        <label forLabel data-testid="label">Email</label>
      }
      <input forFieldControl [invalid]="true" [touched]="true" data-testid="control" />
      @if (described()) {
        <p forFieldDescription data-testid="description">Hint</p>
      }
      @if (failing()) {
        <p forFieldError data-testid="error">Error</p>
      }
    </div>

    <div forField>
      <input forFieldControl aria-describedby="own" data-testid="static-control" />
      @if (described()) {
        <p forFieldDescription>Hint</p>
      }
    </div>

    <div forField>
      <label forLabel>Composite</label>
      <div retargetProbe [target]="second() ? b : a">
        <input #a data-testid="target-a" />
        <input #b data-testid="target-b" />
      </div>
    </div>

    <div forDisclosure [disabled]="locked()">
      <button forDisclosureTrigger data-testid="trigger">Toggle</button>
      <button forDisclosureTrigger disabled data-testid="static-trigger">Toggle</button>
    </div>
    <div forField>
      <input
        forFieldControl
        [required]="locked()"
        [disabled]="locked()"
        data-testid="locked-control"
      />
    </div>
    <div forField>
      <input forFieldControl required [required]="locked()" data-testid="static-required" />
    </div>

    <label staticProbe [owned]="owned()" data-testid="probe"></label>
    <label staticProbe for="own" [owned]="owned()" data-testid="static-probe"></label>
  `,
})
class AttributesFixture {
  readonly name = signal<string | null>('Server');
  readonly named = signal(true);
  readonly described = signal(true);
  readonly failing = signal(true);
  readonly owned = signal<string | null>('generated');
  readonly second = signal(false);
  readonly locked = signal(true);
}

function el(testid: string): HTMLElement {
  return document.querySelector(`[data-testid="${testid}"]`) as HTMLElement;
}

describe('hydration — a server-rendered library value is not adopted as the consumer one', () => {
  const harness = hydrationHarness();

  async function hydrate() {
    const run = await harness.renderThenHydrate(AttributesFixture, 'for-hydrated-attributes');
    const parsed = new DOMParser().parseFromString(run.serverHtml, 'text/html');
    return {
      ...run,
      server: (testid: string) => parsed.querySelector(`[data-testid="${testid}"]`) as HTMLElement,
    };
  }

  it('hostAriaLabel follows [ariaLabel] after hydration', async () => {
    const { appRef, instance, server } = await hydrate();
    expect(server('bound-name').getAttribute('aria-label')).toBe('Server');

    instance.name.set('Client');
    await settleHydration(appRef);
    expect(el('bound-name').getAttribute('aria-label')).toBe('Client');

    instance.name.set(null);
    await settleHydration(appRef);
    expect(el('bound-name').hasAttribute('aria-label')).toBe(false);
  });

  it('hostAriaLabel keeps a static name from the template and from host metadata', async () => {
    const { appRef, instance, server } = await hydrate();
    expect(server('static-name').getAttribute('aria-label')).toBe('Static');
    expect(server('metadata-name').getAttribute('aria-label')).toBe('Metadata');

    instance.name.set('Client');
    await settleHydration(appRef);
    expect(el('static-name').getAttribute('aria-label')).toBe('Static');
    expect(el('metadata-name').getAttribute('aria-label')).toBe('Metadata');
  });

  it('hostLabelledBy drops the server id when the naming piece unmounts', async () => {
    const { appRef, instance, server } = await hydrate();
    expect(server('fieldset').getAttribute('aria-labelledby')).toBeTruthy();

    instance.named.set(false);
    await settleHydration(appRef);
    expect(el('fieldset').hasAttribute('aria-labelledby')).toBe(false);
    expect(el('static-fieldset').getAttribute('aria-labelledby')).toBe('own');
  });

  it('the field wiring drops the server ids of the pieces that unmount', async () => {
    const { appRef, instance, server } = await hydrate();
    const describedBy = server('control').getAttribute('aria-describedby');
    expect(describedBy).toContain(server('description').id);
    expect(server('control').getAttribute('aria-labelledby')).toBe(server('label').id);
    expect(server('control').getAttribute('aria-errormessage')).toBe(server('error').id);
    expect(el('control').getAttribute('aria-describedby')).toBe(describedBy);
    expect(el('control').id).toBe(server('control').id);
    expect(el('label').getAttribute('for')).toBe(el('control').id);

    instance.failing.set(false);
    instance.named.set(false);
    await settleHydration(appRef);
    expect(el('control').getAttribute('aria-describedby')).toBe(el('description').id);
    expect(el('control').hasAttribute('aria-errormessage')).toBe(false);
    expect(el('control').hasAttribute('aria-labelledby')).toBe(false);

    instance.described.set(false);
    await settleHydration(appRef);
    expect(el('control').hasAttribute('aria-describedby')).toBe(false);
    expect(el('static-control').getAttribute('aria-describedby')).toBe('own');
  });

  it('hostStaticAttribute falls back to the static value, never to the server one', async () => {
    const { appRef, instance, server } = await hydrate();
    expect(server('probe').getAttribute('for')).toBe('generated');
    expect(server('static-probe').getAttribute('for')).toBe('generated');

    instance.owned.set(null);
    await settleHydration(appRef);
    expect(el('probe').hasAttribute('for')).toBe(false);
    expect(el('static-probe').getAttribute('for')).toBe('own');
  });

  it('the field wiring takes back the id the server gave a target it migrates off', async () => {
    const { appRef, instance, server } = await hydrate();
    const id = server('target-a').id;
    expect(id).toBeTruthy();

    instance.second.set(true);
    await settleHydration(appRef);
    expect(el('target-a').hasAttribute('id')).toBe(false);
    expect(el('target-b').id).toBe(id);
  });

  it('reflectDisabled and reflectRequired release what the server wrote', async () => {
    const { appRef, instance, server } = await hydrate();
    expect(server('trigger').hasAttribute('disabled')).toBe(true);
    expect(server('locked-control').hasAttribute('required')).toBe(true);
    expect(server('locked-control').hasAttribute('disabled')).toBe(true);

    instance.locked.set(false);
    await settleHydration(appRef);
    expect(el('trigger').hasAttribute('disabled')).toBe(false);
    expect(el('locked-control').hasAttribute('required')).toBe(false);
    expect(el('locked-control').hasAttribute('disabled')).toBe(false);
    expect(el('static-trigger').hasAttribute('disabled')).toBe(true);
    expect(el('static-required').hasAttribute('required')).toBe(true);
  });
});
