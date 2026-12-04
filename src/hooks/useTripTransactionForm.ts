import { useCallback, useEffect, useMemo, useState } from "react";
import { getTodayISO, isValidISODate } from "../utils/dateRange";
import type { CategoryDTO } from "../types/category";
import type { TransactionType } from "../types/transaction";
import type {
  TripMember,
  TripTransaction,
  UpsertTripTransactionRequest,
} from "../types/trip";

export interface TripTransactionFormViewModel {
  type: TransactionType;
  setType: (t: TransactionType) => void;
  originalAmount: string;
  setOriginalAmount: (v: string) => void;
  currency: string;
  setCurrency: (c: string) => void;
  exchangeRate: string;
  setExchangeRate: (r: string) => void;
  paidByUserId: string;
  setPaidByUserId: (id: string) => void;
  categoryId: string | null;
  setCategoryId: (id: string | null) => void;
  note: string;
  setNote: (n: string) => void;
  date: string;
  setDate: (d: string) => void;
  basePreview: number | null;
  acceptedMembers: TripMember[];
  filteredCategories: CategoryDTO[];
  error: string | null;
  validateAndBuild: () => UpsertTripTransactionRequest | null;
}

export function useTripTransactionForm(
  tripBaseCurrency: string,
  recorderUserId: string,
  members: TripMember[],
  categories: CategoryDTO[],
  editing: TripTransaction | null = null,
): TripTransactionFormViewModel {
  const [type, setType] = useState<TransactionType>(editing?.type ?? "expense");
  const [originalAmount, setOriginalAmount] = useState(
    editing ? String(editing.original_amount) : "",
  );
  const [currency, setCurrency] = useState(
    editing?.currency ?? tripBaseCurrency,
  );
  const [exchangeRate, setExchangeRate] = useState(
    editing ? String(editing.exchange_rate) : "1",
  );
  const [paidByUserId, setPaidByUserId] = useState(
    editing?.paid_by_user_id || recorderUserId,
  );
  const [categoryId, setCategoryId] = useState<string | null>(
    editing?.category_id ?? null,
  );
  const [note, setNote] = useState(editing?.note ?? "");
  const [date, setDate] = useState(editing?.date ?? getTodayISO());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setType(editing?.type ?? "expense");
    setOriginalAmount(editing ? String(editing.original_amount) : "");
    setCurrency(editing?.currency ?? tripBaseCurrency);
    setExchangeRate(editing ? String(editing.exchange_rate) : "1");
    setPaidByUserId(editing?.paid_by_user_id || recorderUserId);
    setCategoryId(editing?.category_id ?? null);
    setNote(editing?.note ?? "");
    setDate(editing?.date ?? getTodayISO());
    setError(null);
  }, [editing, tripBaseCurrency, recorderUserId]);

  const acceptedMembers = useMemo(
    () => members.filter((m) => m.status === "accepted" && Boolean(m.user_id)),
    [members],
  );

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  );

  const basePreview = useMemo(() => {
    const amt = Number(originalAmount);
    const rate = Number(exchangeRate || "1");
    if (
      !Number.isFinite(amt) ||
      amt <= 0 ||
      !Number.isFinite(rate) ||
      rate <= 0
    ) {
      return null;
    }
    return Math.round(amt * rate * 100) / 100;
  }, [originalAmount, exchangeRate]);

  const validateAndBuild =
    useCallback((): UpsertTripTransactionRequest | null => {
      const amt = Number(originalAmount);
      if (!Number.isFinite(amt) || amt <= 0) {
        setError("Amount must be greater than 0");
        return null;
      }
      const rate =
        currency.toUpperCase() === tripBaseCurrency.toUpperCase()
          ? 1
          : Number(exchangeRate);
      if (!Number.isFinite(rate) || rate <= 0) {
        setError("Exchange rate must be greater than 0");
        return null;
      }
      if (!isValidISODate(date.trim())) {
        setError("Date must be YYYY-MM-DD");
        return null;
      }
      const payer = paidByUserId || recorderUserId;
      if (!payer) {
        setError("Payer is required");
        return null;
      }
      setError(null);
      return {
        paid_by_user_id: payer,
        type,
        currency: (currency || tripBaseCurrency).trim().toUpperCase(),
        original_amount: Math.round(amt * 100) / 100,
        exchange_rate: rate,
        base_amount: Math.round(amt * rate * 100) / 100,
        category_id: categoryId,
        note: note.trim(),
        date: date.trim(),
      };
    }, [
      originalAmount,
      currency,
      tripBaseCurrency,
      exchangeRate,
      date,
      paidByUserId,
      recorderUserId,
      type,
      categoryId,
      note,
    ]);

  return {
    type,
    setType,
    originalAmount,
    setOriginalAmount,
    currency,
    setCurrency,
    exchangeRate,
    setExchangeRate,
    paidByUserId,
    setPaidByUserId,
    categoryId,
    setCategoryId,
    note,
    setNote,
    date,
    setDate,
    basePreview,
    acceptedMembers,
    filteredCategories,
    error,
    validateAndBuild,
  };
}
