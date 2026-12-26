/**
 * Exact public names of every `ForRadioGroup` input, its models included. Spread it into the
 * `inputs` array of a `hostDirectives` entry so a wrapper component re-exposes the
 * primitive's full surface — the Signal Forms members `[formField]` binds among them —
 * without hand-maintaining the list. Always spread into an inline object literal as shown
 * below: the literal is what keeps the entry statically analyzable for consumers compiling
 * against the published package. An anti-drift spec fails when this list no longer matches
 * the directive's actual API. See `docs/wrapping-form-primitives.md` for both supported
 * wrapping patterns.
 *
 * @experimental It can change in any version.
 * @example
 * ```ts
 * @Component({
 *   selector: 'div[myRadioGroup]',
 *   template: '',
 *   hostDirectives: [
 *     {
 *       directive: ForRadioGroup,
 *       inputs: [...FOR_RADIO_GROUP_HOST_DIRECTIVE_INPUTS],
 *       outputs: [...FOR_RADIO_GROUP_HOST_DIRECTIVE_OUTPUTS],
 *     },
 *   ],
 * })
 * export class MyRadioGroup {}
 * ```
 */
export const FOR_RADIO_GROUP_HOST_DIRECTIVE_INPUTS = [
  'value',
  'ariaLabel',
  'dir',
  'dirty',
  'disabled',
  'errors',
  'invalid',
  'loop',
  'name',
  'orientation',
  'pending',
  'readonly',
  'required',
  'touched',
] as const;

/**
 * Exact public names of every `ForRadioGroup` output, the Signal Forms `touch` output
 * included. Spread it into the `outputs` array of the same `hostDirectives` entry as
 * {@link FOR_RADIO_GROUP_HOST_DIRECTIVE_INPUTS}.
 *
 * @experimental It can change in any version.
 */
export const FOR_RADIO_GROUP_HOST_DIRECTIVE_OUTPUTS = [
  'valueChange',
  'touchedChange',
  'touch',
] as const;
