import { useCallback, useState } from "react";
import { ApiHttpError } from "../services/apiClient";
import { tripService } from "../services/tripService";
import type { TripExportFormat } from "../types/trip";
import { getTodayISO, isValidISODate } from "../utils/dateRange";
import type { Translations } from "../utils/i18n";

function mapExportError(err: unknown, t: Translations): string {
  if (err instanceof ApiHttpError) {
    if (err.status === 403) return t.notTripMember;
    if (err.status === 404) return t.tripNotFound;
  }
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (msg.includes("403") || msg.includes("forbidden"))
      return t.notTripMember;
    if (msg.includes("404") || msg.includes("not found")) return t.tripNotFound;
  }
  return t.exportFailed;
}

export interface TripExportViewModel {
  format: TripExportFormat;
  setFormat: (format: TripExportFormat) => void;
  useDateRange: boolean;
  setUseDateRange: (enabled: boolean) => void;
  fromDate: string;
  setFromDate: (iso: string) => void;
  toDate: string;
  setToDate: (iso: string) => void;
  busy: boolean;
  error: string | null;
  successMessage: string | null;
  lastFilename: string | null;
  clearFeedback: () => void;
  runExport: () => Promise<boolean>;
}

export function useTripExport(
  tripId: string,
  t: Translations,
  defaultStartDate = "",
): TripExportViewModel {
  const today = getTodayISO();
  const [format, setFormat] = useState<TripExportFormat>("csv");
  const [useDateRange, setUseDateRange] = useState(false);
  const [fromDate, setFromDate] = useState(defaultStartDate || today);
  const [toDate, setToDate] = useState(today);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [lastFilename, setLastFilename] = useState<string | null>(null);

  const clearFeedback = useCallback(() => {
    setError(null);
    setSuccessMessage(null);
  }, []);

  const runExport = useCallback(async (): Promise<boolean> => {
    setError(null);
    setSuccessMessage(null);

    let from: string | undefined;
    let to: string | undefined;
    if (useDateRange) {
      const f = fromDate.trim();
      const toTrimmed = toDate.trim();
      if (
        (f && !isValidISODate(f)) ||
        (toTrimmed && !isValidISODate(toTrimmed))
      ) {
        setError(t.errInvalidDate);
        return false;
      }
      if (f && toTrimmed && f > toTrimmed) {
        setError(t.errInvalidDate);
        return false;
      }
      if (f) from = f;
      if (toTrimmed) to = toTrimmed;
    }

    setBusy(true);
    try {
      const filename = await tripService.exportTrip(tripId, {
        format,
        from,
        to,
      });
      setLastFilename(filename);
      setSuccessMessage(t.exportReady);
      return true;
    } catch (e) {
      setError(mapExportError(e, t));
      return false;
    } finally {
      setBusy(false);
    }
  }, [format, fromDate, t, toDate, tripId, useDateRange]);

  return {
    format,
    setFormat,
    useDateRange,
    setUseDateRange,
    fromDate,
    setFromDate,
    toDate,
    setToDate,
    busy,
    error,
    successMessage,
    lastFilename,
    clearFeedback,
    runExport,
  };
}
