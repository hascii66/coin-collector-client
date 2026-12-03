import { act } from 'react';
import { useDatePicker } from '../useDatePicker';
import { getTodayISO, shiftDateISO } from '../../utils/dateRange';
import { renderHook } from '../../test/renderHook';

describe('useDatePicker', () => {
  it('rejects impossible calendar dates and future dates unless allowFuture=true', () => {
    const onChange = jest.fn();
    const today = getTodayISO();
    const tomorrow = shiftDateISO(today, 1);

    const { result, rerender, unmount } = renderHook(
      ({ val }: { val: string }) => useDatePicker(val, onChange),
      { val: '2026-02-30' }
    );

    expect(result.current.validate(false)).toBe('invalid');
    expect(result.current.validate(true)).toBe('invalid');

    rerender({ val: 'not-a-date' });
    expect(result.current.validate()).toBe('invalid');

    rerender({ val: tomorrow });
    expect(result.current.validate(false)).toBe('future');
    expect(result.current.validate(true)).toBe('ok');

    rerender({ val: today });
    expect(result.current.validate(false)).toBe('ok');

    act(() => {
      result.current.openPicker();
    });
    expect(result.current.open).toBe(true);

    act(() => {
      result.current.selectYesterday();
    });
    expect(result.current.open).toBe(false);
    expect(onChange).toHaveBeenCalledWith(result.current.yesterdayISO);

    act(() => {
      result.current.selectToday();
    });
    expect(onChange).toHaveBeenCalledWith(today);

    act(() => {
      result.current.setFromISO(' 2026-05-01 ');
    });
    expect(onChange).toHaveBeenCalledWith('2026-05-01');

    unmount();
  });
});
