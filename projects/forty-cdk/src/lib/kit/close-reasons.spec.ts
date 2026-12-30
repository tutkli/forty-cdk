import type { Popup, PopupReason } from 'forty-cdk/kit';
import type { ForCombobox, ForComboboxCloseReason } from 'forty-cdk/kit-combobox';
import type { ForHoverCard, ForHoverCardCloseReason } from 'forty-cdk/kit-hover-card';
import type { ForMenu, ForMenuCloseReason, MenuRoot } from 'forty-cdk/kit-menu';
import type { ForMenubarTrigger } from 'forty-cdk/kit-menubar';
import type { ForPopover, ForPopoverCloseReason } from 'forty-cdk/kit-popover';
import type { ForSelect, ForSelectCloseReason } from 'forty-cdk/kit-select';
import type { ForTimePicker, ForTimePickerCloseReason } from 'forty-cdk/kit-time-picker';
import type { ForTooltip, ForTooltipCloseReason } from 'forty-cdk/kit-tooltip';

type ReasonOf<T extends { readonly popup: { closedBy(): unknown } }> = Exclude<
  ReturnType<T['popup']['closedBy']>,
  null
>;

describe('the reasons a popup of the kit closes for', () => {
  it('are a closed list in every family', () => {
    expectTypeOf<ReasonOf<ForMenu>>().toEqualTypeOf<ForMenuCloseReason>();
    expectTypeOf<ReasonOf<MenuRoot>>().toEqualTypeOf<ForMenuCloseReason>();
    expectTypeOf<ReasonOf<ForMenubarTrigger>>().toEqualTypeOf<ForMenuCloseReason>();
    expectTypeOf<ReasonOf<ForPopover>>().toEqualTypeOf<ForPopoverCloseReason>();
    expectTypeOf<ReasonOf<ForHoverCard>>().toEqualTypeOf<ForHoverCardCloseReason>();
    expectTypeOf<ReasonOf<ForTooltip>>().toEqualTypeOf<ForTooltipCloseReason>();
    expectTypeOf<ReasonOf<ForSelect<string>>>().toEqualTypeOf<ForSelectCloseReason>();
    expectTypeOf<ReasonOf<ForTimePicker<Date>>>().toEqualTypeOf<ForTimePickerCloseReason>();
    expectTypeOf<ReasonOf<ForCombobox<string>>>().toEqualTypeOf<ForComboboxCloseReason>();
    expectTypeOf<string>().not.toExtend<ForMenuCloseReason>();
    expectTypeOf<'back'>().not.toExtend<ForSelectCloseReason>();
    expectTypeOf<PopupReason>().toExtend<ForMenuCloseReason>();
  });

  it('are any string in a popup that does not name them', () => {
    expectTypeOf<Parameters<Popup['hide']>[0]>().toExtend<string>();
    expectTypeOf<'mine'>().toExtend<Parameters<Popup['hide']>[0]>();
    expectTypeOf<Popup<ForMenuCloseReason>>().toExtend<Popup>();
  });
});
