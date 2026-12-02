import { useCallback, useState } from 'react';
import {
  getTodayISO,
  getYesterdayISO,
  isFutureISODate,
  isoToLocalDate,
  isValidISODate,
} from '../utils/dateRange';

export interface DatePickerViewModel {
  value: string;
  dateObject: Date;
  todayISO: string;
  yesterdayISO: string;
  open: boolean;
  openPicker: () => void;
  closePicker: () => void;
  setFromISO: (iso: string) => void;
  setFromDate: (d: Date) => void;
  selectToday: () => void;
  selectYesterday: () => void;
  validate: (allowFuture?: boolean) => 'ok' | 'invalid' | 'future';
}

export function useDatePicker(
  value: string,
  onChange: (nextISO: string) => void
): DatePickerViewModel {
  const [open, setOpen] = useState(false);
  const todayISO = getTodayISO();
  const yesterdayISO = getYesterdayISO();

  const openPicker = useCallback(() => setOpen(true), []);
  const closePicker = useCallback(() => setOpen(false), []);

  const setFromISO = useCallback(
    (iso: string) => {
      onChange(iso.trim());
    },
    [onChange]
  );

  const setFromDate = useCallback(
    (d: Date) => {
      onChange(getTodayISO(d));
    },
    [onChange]
  );

  const selectToday = useCallback(() => {
    onChange(getTodayISO());
    setOpen(false);
  }, [onChange]);

  const selectYesterday = useCallback(() => {
    onChange(getYesterdayISO());
    setOpen(false);
  }, [onChange]);

  const validate = useCallback(
    (allowFuture = false): 'ok' | 'invalid' | 'future' => {
      const trimmed = value.trim();
      if (!isValidISODate(trimmed)) return 'invalid';
      if (!allowFuture && isFutureISODate(trimmed, getTodayISO())) return 'future';
      return 'ok';
    },
    [value]
  );

  return {
    value,
    dateObject: isoToLocalDate(value),
    todayISO,
    yesterdayISO,
    open,
    openPicker,
    closePicker,
    setFromISO,
    setFromDate,
    selectToday,
    selectYesterday,
    validate,
  };
}
