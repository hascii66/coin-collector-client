import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { AppButton, AppChip } from "./common";
import { BottomSheet } from "./BottomSheet";
import { CategoryIcon } from "./CategoryIcon";
import { DatePickerField } from "./DatePickerField";
import { useDatePicker } from "../hooks/useDatePicker";
import { useFxRate } from "../hooks/useFxRate";
import { useTransactionForm } from "../hooks/useTransactionForm";
import {
  categoryTintPair,
  resolveCategoryColor,
} from "../utils/categoryColors";
import { getTodayISO, isValidISODate } from "../utils/dateRange";
import { formatCurrency } from "../utils/format";
import { SUPPORTED_CURRENCIES } from "../types/settings";
import type { AccountDTO } from "../types/account";
import type { CategoryDTO } from "../types/category";
import type { SlipTransactionDraft } from "../types/slip";
import type {
  TransactionDTO,
  TransactionType,
  UpsertTransactionRequestDTO,
} from "../types/transaction";
import { isTripEnded } from "../hooks/useTripDetail";
import type {
  TripMember,
  TripSummary,
  TripTransaction,
  UpsertTripTransactionRequest,
} from "../types/trip";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

export type RecurringFrequency = "daily" | "weekly" | "monthly" | "yearly";

export interface RecurringFormInitial {
  id?: string;
  account_id?: string | null;
  type: TransactionType;
  amount: number;
  category_id: string;
  note: string;
  frequency: RecurringFrequency;
  interval_count: number;
  day_of_month?: number | null;
  start_date: string;
  end_date?: string | null;
}

export interface RecurringFormPayload {
  account_id?: string | null;
  type: TransactionType;
  amount: number;
  category_id: string;
  note: string;
  frequency: RecurringFrequency;
  interval_count: number;
  day_of_month?: number | null;
  start_date: string;
  end_date?: string | null;
}

interface TransactionFormModalProps {
  visible: boolean;
  editing: TransactionDTO | null;
  categories: CategoryDTO[];
  accounts?: AccountDTO[];
  defaultAccountId?: string | null;
  baseCurrency?: string;
  submitError?: string | null;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
  onSubmit?: (input: UpsertTransactionRequestDTO) => Promise<boolean>;
  onDelete?: (id: string) => Promise<void>;
  recurringMode?: boolean;
  editingRecurring?: RecurringFormInitial | null;
  onSubmitRecurring?: (input: RecurringFormPayload) => Promise<boolean>;
  tripMode?: boolean;
  tripEnded?: boolean;
  endedTrips?: TripSummary[];
  tripName?: string;
  tripBaseCurrency?: string;
  tripMembers?: TripMember[];
  recorderUserId?: string;
  editingTripTxn?: TripTransaction | null;
  onSubmitTrip?: (input: UpsertTripTransactionRequest) => Promise<boolean>;
  onLookupTripRate?: (from: string, to: string) => Promise<number | null>;
  onOpenQuickFx?: (from: string, to: string, amount?: number) => void;
  slipDraft?: SlipTransactionDraft | null;
  slipDeclinedNotice?: boolean;
  onScanSlip?: () => void;
  onEnableSlipAi?: () => void;
}

export function TransactionFormModal({
  visible,
  editing,
  categories,
  accounts = [],
  defaultAccountId = null,
  baseCurrency = "USD",
  submitError,
  theme,
  t,
  onClose,
  onSubmit,
  onDelete,
  recurringMode = false,
  editingRecurring = null,
  onSubmitRecurring,
  tripMode = false,
  tripEnded = false,
  endedTrips = [],
  tripName,
  tripBaseCurrency,
  tripMembers = [],
  recorderUserId,
  editingTripTxn = null,
  onSubmitTrip,
  onLookupTripRate,
  onOpenQuickFx,
  slipDraft = null,
  slipDeclinedNotice = false,
  onScanSlip,
  onEnableSlipAi,
}: TransactionFormModalProps) {
  const txBase = tripMode ? tripBaseCurrency || baseCurrency : baseCurrency;
  const acceptedMembers = tripMembers.filter(
    (m): m is TripMember & { user_id: string } =>
      m.status === "accepted" && Boolean(m.user_id),
  );
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [txCurrency, setTxCurrency] = useState(txBase);
  const [exchangeRate, setExchangeRate] = useState("1");
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
  const [showCustomCategory, setShowCustomCategory] = useState(false);
  const [category, setCategory] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [paidByUserId, setPaidByUserId] = useState(recorderUserId || "");
  const [date, setDate] = useState(getTodayISO());
  const [endDate, setEndDate] = useState("");
  const [note, setNote] = useState("");
  const [frequency, setFrequency] = useState<RecurringFrequency>("monthly");
  const [intervalCount, setIntervalCount] = useState("1");
  const [dayOfMonth, setDayOfMonth] = useState("1");
  const [recurringAccountId, setRecurringAccountId] = useState<string | null>(
    null,
  );
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const txAccountForm = useTransactionForm(
    accounts,
    defaultAccountId,
    editing,
    txBase,
    slipDraft,
    categories,
  );
  const datePicker = useDatePicker(date, setDate);
  const endDatePicker = useDatePicker(endDate, setEndDate);
  const fx = useFxRate();

  useEffect(() => {
    if (!visible) return;
    setLocalError(null);
    setFocusedField(null);

    if (recurringMode) {
      if (editingRecurring) {
        setType(editingRecurring.type);
        setAmount(String(editingRecurring.amount));
        setSelectedCategoryId(editingRecurring.category_id);
        const match = categories.find(
          (c) => c.id === editingRecurring.category_id,
        );
        setCategory(match?.name ?? "");
        setDate(editingRecurring.start_date);
        setEndDate(editingRecurring.end_date ?? "");
        setNote(editingRecurring.note);
        setFrequency(editingRecurring.frequency);
        setIntervalCount(String(editingRecurring.interval_count || 1));
        setDayOfMonth(String(editingRecurring.day_of_month ?? 1));
        setRecurringAccountId(editingRecurring.account_id ?? null);
      } else {
        setType("expense");
        setAmount("");
        setSelectedCategoryId("");
        setCategory("");
        setDate(getTodayISO());
        setEndDate("");
        setNote("");
        setFrequency("monthly");
        setIntervalCount("1");
        setDayOfMonth(String(new Date().getDate()));
        setRecurringAccountId(null);
      }
      return;
    }

    if (tripMode) {
      if (tripEnded && !editingTripTxn) {
        setLocalError(t.tripEndedNoNewTxn);
        return;
      }
      if (editingTripTxn) {
        setType(editingTripTxn.type);
        const orig =
          editingTripTxn.original_amount > 0
            ? editingTripTxn.original_amount
            : editingTripTxn.amount;
        setAmount(String(orig));
        const editCurr =
          (editingTripTxn.currency && editingTripTxn.currency.trim()) || txBase;
        setTxCurrency(editCurr);
        setShowCurrencyPicker(editCurr !== txBase);
        setExchangeRate(
          String(
            editingTripTxn.exchange_rate > 0 ? editingTripTxn.exchange_rate : 1,
          ),
        );
        setSelectedCategoryId(editingTripTxn.category_id ?? "");
        const match = categories.find(
          (c) => c.id === editingTripTxn.category_id,
        );
        setCategory(match?.name ?? "");
        setPaidByUserId(editingTripTxn.paid_by_user_id || recorderUserId || "");
        setDate(editingTripTxn.date);
        setNote(editingTripTxn.note);
        fx.clearError();
      } else {
        const draft = txAccountForm.resolvedSlip;
        const initCurr = draft?.currency || txBase;
        setType(draft?.type ?? "expense");
        setAmount(draft?.amount ?? "");
        setTxCurrency(initCurr);
        setShowCurrencyPicker(initCurr !== txBase);
        setShowCustomCategory(false);
        setExchangeRate("1");
        setSelectedCategoryId(draft?.matchedCategory?.id ?? "");
        setCategory(draft?.matchedCategory?.name ?? "");
        setPaidByUserId(
          slipDraft?.paidByUserId ||
            recorderUserId ||
            acceptedMembers[0]?.user_id ||
            "",
        );
        setDate(draft?.date || getTodayISO());
        setNote(draft?.note ?? "");
        fx.clearError();
        if (initCurr !== txBase) {
          const lookupFn = onLookupTripRate
            ? onLookupTripRate(initCurr, txBase)
            : fx.lookup(initCurr, txBase);
          void lookupFn.then((r) => {
            if (r !== null) setExchangeRate(String(Number(r.toFixed(6))));
          });
        }
      }
      return;
    }

    if (editing) {
      setType(editing.type);
      const orig =
        editing.original_amount && editing.original_amount > 0
          ? editing.original_amount
          : editing.amount;
      setAmount(String(orig));
      const matchedAcc = editing.account_id
        ? accounts.find((a) => a.id === editing.account_id)
        : undefined;
      const editCurr =
        matchedAcc?.currency ||
        (editing.currency && editing.currency.trim()) ||
        txBase;
      setTxCurrency(editCurr);
      setShowCurrencyPicker(false);
      setExchangeRate(
        String(
          editing.exchange_rate && editing.exchange_rate > 0
            ? editing.exchange_rate
            : 1,
        ),
      );
      setCategory(editing.category);
      setShowCustomCategory(false);
      setDate(editing.date);
      setNote(editing.note);
      if (editing.account_id) {
        txAccountForm.setAccountId(editing.account_id);
      }
      fx.clearError();
    } else {
      const initId =
        defaultAccountId ?? txAccountForm.activeAccounts[0]?.id ?? null;
      const initAcc = accounts.find((a) => a.id === initId);
      const draft = txAccountForm.resolvedSlip;
      const initCurr = draft?.currency || initAcc?.currency || txBase;
      setType(draft?.type ?? "expense");
      setAmount(draft?.amount ?? "");
      setTxCurrency(initCurr);
      setShowCurrencyPicker(false);
      setShowCustomCategory(false);
      setExchangeRate("1");
      setCategory(draft?.matchedCategory?.name ?? "");
      setSelectedCategoryId(draft?.matchedCategory?.id ?? "");
      setDate(draft?.date || getTodayISO());
      setNote(draft?.note ?? "");
      txAccountForm.setAccountId(initId);
      fx.clearError();
      if (initCurr !== txBase) {
        void fx.lookup(initCurr, txBase).then((r) => {
          if (r !== null) setExchangeRate(String(Number(r.toFixed(6))));
        });
      }
    }
  }, [
    visible,
    editing,
    recurringMode,
    editingRecurring,
    tripMode,
    editingTripTxn,
    txBase,
    recorderUserId,
    slipDraft,
  ]);

  const handleSelectCurrency = async (code: string) => {
    setTxCurrency(code);
    if (code === txBase) {
      setExchangeRate("1");
      fx.clearError();
      return;
    }
    const rate =
      tripMode && onLookupTripRate
        ? await onLookupTripRate(code, txBase)
        : await fx.lookup(code, txBase);
    if (rate !== null) {
      setExchangeRate(String(Number(rate.toFixed(6))));
    }
  };

  const handleSelectAccount = async (acc: AccountDTO) => {
    txAccountForm.setAccountId(acc.id);
    if (!tripMode && !recurringMode) {
      await handleSelectCurrency(acc.currency || txBase);
    }
  };

  const filteredCategories = categories.filter((c) => c.type === type);

  const handleSave = async () => {
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setLocalError(t.errAmountPositive);
      return;
    }

    if (recurringMode) {
      const chosenCat =
        filteredCategories.find((c) => c.id === selectedCategoryId) ??
        filteredCategories.find(
          (c) => c.name.toLowerCase() === category.trim().toLowerCase(),
        );
      if (!chosenCat) {
        setLocalError(t.errCategoryRequired);
        return;
      }
      if (!isValidISODate(date.trim())) {
        setLocalError(t.errInvalidDate);
        return;
      }
      if (endDate.trim() && !isValidISODate(endDate.trim())) {
        setLocalError(t.errInvalidDate);
        return;
      }
      const parsedInterval = Math.max(
        1,
        Math.trunc(Number(intervalCount) || 1),
      );
      const parsedDom =
        frequency === "monthly"
          ? Math.min(31, Math.max(1, Math.trunc(Number(dayOfMonth) || 1)))
          : null;

      setSaving(true);
      setLocalError(null);
      const ok = onSubmitRecurring
        ? await onSubmitRecurring({
            account_id: recurringAccountId,
            type,
            amount: parsedAmount,
            category_id: chosenCat.id,
            note: note.trim(),
            frequency,
            interval_count: parsedInterval,
            day_of_month: parsedDom,
            start_date: date.trim(),
            end_date: endDate.trim() || null,
          })
        : false;
      setSaving(false);
      if (ok) onClose();
      return;
    }

    if (tripMode) {
      if (tripEnded && !editingTripTxn) {
        setLocalError(t.tripEndedNoNewTxn);
        return;
      }
      const dateStatus = datePicker.validate(false);
      if (dateStatus === "invalid") {
        setLocalError(t.errInvalidDate);
        return;
      }
      if (dateStatus === "future") {
        setLocalError(t.errFutureDate);
        return;
      }
      const parsedRate = txCurrency === txBase ? 1 : Number(exchangeRate);
      if (!Number.isFinite(parsedRate) || parsedRate <= 0) {
        setLocalError(t.rateFetchFailed);
        return;
      }
      const chosenCat =
        filteredCategories.find((c) => c.id === selectedCategoryId) ??
        filteredCategories.find(
          (c) => c.name.toLowerCase() === category.trim().toLowerCase(),
        );
      const computedBase = Math.round(parsedAmount * parsedRate * 100) / 100;

      setSaving(true);
      setLocalError(null);
      const ok = onSubmitTrip
        ? await onSubmitTrip({
            paid_by_user_id: paidByUserId || recorderUserId,
            type,
            currency: txCurrency,
            original_amount: parsedAmount,
            exchange_rate: parsedRate,
            base_amount: computedBase,
            category_id: chosenCat?.id ?? null,
            note: note.trim(),
            date: date.trim(),
          })
        : false;
      setSaving(false);
      if (ok) onClose();
      return;
    }

    if (!category.trim()) {
      setLocalError(t.errCategoryRequired);
      return;
    }
    const dateStatus = datePicker.validate(false);
    if (dateStatus === "invalid") {
      setLocalError(t.errInvalidDate);
      return;
    }
    if (dateStatus === "future") {
      setLocalError(t.errFutureDate);
      return;
    }

    const parsedRate = txCurrency === txBase ? 1 : Number(exchangeRate);
    if (!Number.isFinite(parsedRate) || parsedRate <= 0) {
      setLocalError(t.rateFetchFailed);
      return;
    }
    const computedBase = Math.round(parsedAmount * parsedRate * 100) / 100;

    if (txAccountForm.hasCurrencyMismatch(txAccountForm.accountId)) {
      setLocalError(t.changeAccountNewTxHint);
      return;
    }

    setSaving(true);
    setLocalError(null);
    const ok = onSubmit
      ? await onSubmit({
          ...(txAccountForm.accountId
            ? { account_id: txAccountForm.accountId }
            : {}),
          type,
          amount: computedBase,
          currency: txCurrency,
          original_amount: parsedAmount,
          exchange_rate: parsedRate,
          base_amount: computedBase,
          category: category.trim(),
          date: date.trim(),
          note: note.trim(),
        })
      : false;
    setSaving(false);
    if (ok) onClose();
  };

  const handleDelete = async () => {
    const id = recurringMode
      ? editingRecurring?.id
      : tripMode
        ? editingTripTxn?.id
        : editing?.id;
    if (!id || !onDelete) return;
    setSaving(true);
    await onDelete(id);
    setSaving(false);
    onClose();
  };

  const inputStyle = (field: string) => [
    styles.input,
    {
      backgroundColor: theme.ground,
      borderColor: focusedField === field ? theme.actionInk : theme.border,
      color: theme.text,
    },
  ];

  const sheetTitle = recurringMode
    ? editingRecurring
      ? t.editRecurring
      : t.addRecurring
    : tripMode
      ? editingTripTxn
        ? t.editTripTransaction
        : t.newTripTransaction
      : editing
        ? t.editTransaction
        : t.newTransaction;

  const canDelete = Boolean(
    (recurringMode
      ? editingRecurring?.id
      : tripMode
        ? editingTripTxn?.id
        : editing?.id) && onDelete,
  );

  const footer = (
    <View style={styles.footerRow}>
      {canDelete ? (
        <AppButton
          label={t.delete}
          icon="trash-2"
          variant="dangerSoft"
          disabled={saving}
          theme={theme}
          onPress={() => void handleDelete()}
        />
      ) : (
        <View />
      )}

      <View style={styles.footerRight}>
        <AppButton
          label={t.cancel}
          variant="ghost"
          disabled={saving}
          theme={theme}
          onPress={onClose}
        />
        <AppButton
          label={saving ? t.saving : t.save}
          loading={saving}
          disabled={tripMode && tripEnded && !editingTripTxn}
          theme={theme}
          onPress={() => void handleSave()}
        />
      </View>
    </View>
  );

  return (
    <BottomSheet
      visible={visible}
      title={sheetTitle}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onClose}
      footer={footer}
    >
      {tripMode && (
        <View
          style={[
            styles.tripBanner,
            { backgroundColor: theme.actionSoft, borderColor: theme.border },
          ]}
        >
          <View style={styles.tripBannerTop}>
            <View style={styles.tripBannerTitleRow}>
              <Feather name="map" size={15} color={theme.actionInk} />
              <Text
                numberOfLines={1}
                style={[styles.tripBannerTitle, { color: theme.actionInk }]}
              >
                {tripName ? `${t.navTrips}: ${tripName}` : t.navTrips}
              </Text>
            </View>
            <View
              style={[
                styles.tripBasePill,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.tripBaseText, { color: theme.actionInk }]}>
                {txBase}
              </Text>
            </View>
          </View>
          <Text style={[styles.tripBannerSub, { color: theme.textSecondary }]}>
            {t.tripFormContextNote}
          </Text>
        </View>
      )}

      {!recurringMode &&
        ((!tripMode && !editing) ||
          (tripMode && !tripEnded && !editingTripTxn)) &&
        onScanSlip && (
          <View style={styles.slipEntryRow}>
            <AppButton
              label={t.scanSlipReceiptOrScreenshot}
              icon="camera"
              variant="soft"
              size="md"
              fullWidth
              theme={theme}
              onPress={onScanSlip}
            />
          </View>
        )}

      {!recurringMode && (!tripMode || !tripEnded) && slipDeclinedNotice && (
        <View
          style={[
            styles.infoNoteBox,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              marginBottom: 12,
            },
          ]}
        >
          <Feather name="info" size={14} color={theme.textMuted} />
          <Text style={[styles.infoNoteText, { color: theme.textSecondary }]}>
            {t.slipOffManualNote}
          </Text>
          {onEnableSlipAi ? (
            <AppButton
              label={t.enableSlipAi}
              variant="ghost"
              size="sm"
              theme={theme}
              onPress={onEnableSlipAi}
            />
          ) : null}
        </View>
      )}

      <View style={[styles.segmented, { backgroundColor: theme.surface }]}>
        {(["expense", "income"] as const).map((opt) => {
          const active = type === opt;
          return (
            <Pressable
              key={opt}
              onPress={() => {
                setType(opt);
                if (recurringMode || tripMode) setSelectedCategoryId("");
              }}
              style={[
                styles.segBtn,
                active && {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                  borderWidth: 1,
                },
              ]}
            >
              <Feather
                name={opt === "expense" ? "arrow-up-right" : "arrow-down-left"}
                size={15}
                color={
                  active
                    ? opt === "expense"
                      ? theme.expense
                      : theme.income
                    : theme.textMuted
                }
              />
              <Text
                style={[
                  styles.segText,
                  { color: active ? theme.text : theme.textMuted },
                ]}
              >
                {opt === "expense" ? t.expense : t.income}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.fieldGroup}>
        <View style={styles.amountHeaderRow}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            {t.amountLabel}
          </Text>
          {!recurringMode && tripMode && (
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowCurrencyPicker((v) => !v)}
              style={[
                styles.currencyTogglePill,
                {
                  backgroundColor:
                    txCurrency !== txBase || showCurrencyPicker
                      ? theme.actionSoft
                      : theme.surface,
                  borderColor:
                    txCurrency !== txBase || showCurrencyPicker
                      ? theme.actionInk
                      : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.currencyToggleText,
                  {
                    color:
                      txCurrency !== txBase || showCurrencyPicker
                        ? theme.actionInk
                        : theme.textSecondary,
                  },
                ]}
              >
                {txCurrency}
              </Text>
              <Feather
                name={showCurrencyPicker ? "chevron-up" : "chevron-down"}
                size={13}
                color={
                  txCurrency !== txBase || showCurrencyPicker
                    ? theme.actionInk
                    : theme.textMuted
                }
              />
            </Pressable>
          )}
          {!recurringMode && !tripMode && (
            <View
              style={[
                styles.currencyTogglePill,
                {
                  backgroundColor:
                    txCurrency !== txBase ? theme.actionSoft : theme.surface,
                  borderColor:
                    txCurrency !== txBase ? theme.actionInk : theme.border,
                },
              ]}
            >
              <Feather
                name="lock"
                size={11}
                color={
                  txCurrency !== txBase ? theme.actionInk : theme.textMuted
                }
              />
              <Text
                style={[
                  styles.currencyToggleText,
                  {
                    color:
                      txCurrency !== txBase
                        ? theme.actionInk
                        : theme.textSecondary,
                  },
                ]}
              >
                {accounts.length > 0
                  ? `${txCurrency} · ${t.currencyLockedToAccount}`
                  : txCurrency}
              </Text>
            </View>
          )}
        </View>
        <View
          style={[
            styles.heroAmountBox,
            {
              backgroundColor: theme.ground,
              borderColor:
                focusedField === "amount" ? theme.actionInk : theme.border,
            },
          ]}
        >
          <Text style={[styles.heroCurrencyPrefix, { color: theme.textMuted }]}>
            {recurringMode ? txBase : txCurrency}
          </Text>
          <TextInput
            style={[
              styles.heroAmountInput,
              {
                color: type === "income" ? theme.income : theme.text,
                fontVariant: ["tabular-nums"],
              },
            ]}
            placeholder={t.amountPlaceholder}
            placeholderTextColor={theme.textMuted}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
            onFocus={() => setFocusedField("amount")}
            onBlur={() => setFocusedField(null)}
          />
        </View>
      </View>

      {!recurringMode &&
        ((tripMode && (showCurrencyPicker || txCurrency !== txBase)) ||
          txCurrency !== txBase) && (
          <View style={styles.fieldGroup}>
            {tripMode && (
              <View style={styles.chips}>
                {SUPPORTED_CURRENCIES.map((code) => (
                  <AppChip
                    key={code}
                    label={code}
                    active={txCurrency === code}
                    theme={theme}
                    onPress={() => void handleSelectCurrency(code)}
                  />
                ))}
              </View>
            )}

            {txCurrency !== txBase && (
              <View style={styles.fxBlock}>
                <View style={styles.fxHeader}>
                  <Text
                    style={[styles.fieldLabel, { color: theme.textSecondary }]}
                  >
                    {t.exchangeRateLabel} (1 {txCurrency} → {txBase})
                  </Text>
                  {fx.loading ? (
                    <Text
                      style={[styles.helperText, { color: theme.actionInk }]}
                    >
                      {t.fetchingRate}
                    </Text>
                  ) : null}
                </View>
                <TextInput
                  style={[
                    ...inputStyle("rate"),
                    { fontVariant: ["tabular-nums"] },
                  ]}
                  keyboardType="decimal-pad"
                  value={exchangeRate}
                  onChangeText={setExchangeRate}
                  onFocus={() => setFocusedField("rate")}
                  onBlur={() => setFocusedField(null)}
                />
                {fx.error ? (
                  <Text style={[styles.helperText, { color: theme.expense }]}>
                    {t.rateFetchFailed}
                  </Text>
                ) : null}
                {Number(amount) > 0 && Number(exchangeRate) > 0 && (
                  <View style={styles.fxPreviewRow}>
                    <Text
                      style={[
                        styles.helperText,
                        {
                          color: theme.textSecondary,
                          fontVariant: ["tabular-nums"],
                        },
                      ]}
                    >
                      {t.convertedPreviewLabel}:
                    </Text>
                    {onOpenQuickFx ? (
                      <AppButton
                        label={t.approxConvertedTemplate.replace(
                          "{converted}",
                          formatCurrency(
                            Math.round(
                              Number(amount) * Number(exchangeRate) * 100,
                            ) / 100,
                            txBase,
                          ),
                        )}
                        variant="ghost"
                        size="sm"
                        theme={theme}
                        labelStyle={{
                          color: theme.actionInk,
                          fontVariant: ["tabular-nums"],
                        }}
                        onPress={() =>
                          onOpenQuickFx(txCurrency, txBase, Number(amount))
                        }
                      />
                    ) : (
                      <Text
                        style={[
                          styles.helperText,
                          {
                            color: theme.textSecondary,
                            fontVariant: ["tabular-nums"],
                          },
                        ]}
                      >
                        {t.approxConvertedTemplate.replace(
                          "{converted}",
                          formatCurrency(
                            Math.round(
                              Number(amount) * Number(exchangeRate) * 100,
                            ) / 100,
                            txBase,
                          ),
                        )}
                      </Text>
                    )}
                  </View>
                )}
              </View>
            )}
          </View>
        )}

      {tripMode && acceptedMembers.length > 0 && (
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            {t.paidByLabel}
          </Text>
          <View style={styles.chips}>
            {acceptedMembers.map((m) => {
              const active = paidByUserId === m.user_id;
              const label =
                m.display_name ||
                m.invited_email ||
                (m.user_id === recorderUserId
                  ? t.recordedByLabel
                  : m.user_id.slice(0, 6));
              return (
                <AppChip
                  key={m.id}
                  label={label}
                  active={active}
                  theme={theme}
                  onPress={() => setPaidByUserId(m.user_id)}
                />
              );
            })}
          </View>
        </View>
      )}

      <View style={styles.fieldGroup}>
        <View style={styles.amountHeaderRow}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            {t.categoryLabel}
          </Text>
          {!recurringMode && !tripMode && filteredCategories.length > 0 && (
            <Pressable onPress={() => setShowCustomCategory((v) => !v)}>
              <Text style={[styles.customCatLink, { color: theme.actionInk }]}>
                {t.customCategoryToggle}
              </Text>
            </Pressable>
          )}
        </View>
        {!recurringMode &&
          !tripMode &&
          (showCustomCategory || filteredCategories.length === 0) && (
            <TextInput
              style={inputStyle("category")}
              placeholder={t.categoryPlaceholder}
              placeholderTextColor={theme.textMuted}
              value={category}
              onChangeText={setCategory}
              onFocus={() => setFocusedField("category")}
              onBlur={() => setFocusedField(null)}
            />
          )}
        {!recurringMode &&
        !tripMode &&
        txAccountForm.resolvedSlip?.unmatchedSuggestion ? (
          <View style={styles.chips}>
            <AppChip
              label={txAccountForm.resolvedSlip.unmatchedSuggestion}
              active={
                category.trim().toLowerCase() ===
                txAccountForm.resolvedSlip.unmatchedSuggestion.toLowerCase()
              }
              theme={theme}
              onPress={() => {
                setCategory(
                  txAccountForm.resolvedSlip?.unmatchedSuggestion ?? "",
                );
                setShowCustomCategory(true);
              }}
            />
          </View>
        ) : null}
        {filteredCategories.length > 0 ? (
          <View style={styles.catGrid}>
            {filteredCategories.map((c) => {
              const selected =
                recurringMode || tripMode
                  ? selectedCategoryId === c.id
                  : category.trim().toLowerCase() === c.name.toLowerCase();
              const catHex = resolveCategoryColor(
                c.color,
                c.icon,
                c.name,
                c.type,
              );
              const tint = categoryTintPair(catHex, theme.mode);
              return (
                <Pressable
                  key={c.id}
                  style={[
                    styles.catTile,
                    {
                      backgroundColor: selected ? tint.bg : theme.surface,
                      borderColor: selected ? catHex : theme.border,
                    },
                  ]}
                  onPress={() => {
                    setCategory(c.name);
                    setSelectedCategoryId(c.id);
                    setShowCustomCategory(false);
                  }}
                >
                  <View
                    style={[styles.catTileIcon, { backgroundColor: tint.bg }]}
                  >
                    <CategoryIcon
                      icon={c.icon}
                      categoryName={c.name}
                      type={c.type}
                      size={15}
                      color={tint.fg}
                    />
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.catTileText,
                      { color: selected ? theme.text : theme.textSecondary },
                    ]}
                  >
                    {c.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : recurringMode ? (
          <Text style={[styles.helperText, { color: theme.textMuted }]}>
            {t.emptyCategoriesBody}
          </Text>
        ) : null}
      </View>

      {!tripMode &&
        !recurringMode &&
        txAccountForm.activeAccounts.length > 0 && (
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              {t.accountLabel}
            </Text>
            <View style={styles.chips}>
              {txAccountForm.activeAccounts.map((acc) => {
                const disallowed = !txAccountForm.isAccountAllowed(acc);
                return (
                  <AppChip
                    key={acc.id}
                    label={`${acc.name} (${acc.currency})`}
                    active={txAccountForm.accountId === acc.id}
                    disabled={txAccountForm.isSingleAccount || disallowed}
                    theme={theme}
                    onPress={() => void handleSelectAccount(acc)}
                  />
                );
              })}
            </View>
            {editing &&
              txAccountForm.activeAccounts.some(
                (acc) => !txAccountForm.isAccountAllowed(acc),
              ) && (
                <Text style={[styles.helperText, { color: theme.textMuted }]}>
                  {t.changeAccountNewTxHint}
                </Text>
              )}
          </View>
        )}

      {recurringMode && (
        <>
          {txAccountForm.activeAccounts.length > 0 && (
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                {t.accountLabel}
              </Text>
              <View style={styles.chips}>
                <AppChip
                  label={t.allAccounts}
                  active={recurringAccountId === null}
                  theme={theme}
                  onPress={() => setRecurringAccountId(null)}
                />
                {txAccountForm.activeAccounts.map((acc) => (
                  <AppChip
                    key={acc.id}
                    label={acc.name}
                    active={recurringAccountId === acc.id}
                    theme={theme}
                    onPress={() => setRecurringAccountId(acc.id)}
                  />
                ))}
              </View>
            </View>
          )}
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              {t.frequencyLabel}
            </Text>
            <View style={styles.chips}>
              {(
                [
                  { key: "daily", label: t.freqDaily },
                  { key: "weekly", label: t.freqWeekly },
                  { key: "monthly", label: t.freqMonthly },
                  { key: "yearly", label: t.freqYearly },
                ] as const
              ).map((f) => {
                const active = frequency === f.key;
                return (
                  <Pressable
                    key={f.key}
                    onPress={() => setFrequency(f.key)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? theme.actionSoft
                          : theme.surface,
                        borderColor: active ? theme.actionInk : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? theme.actionInk : theme.text },
                      ]}
                    >
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.inlineRow}>
            <View style={[styles.fieldGroup, { flex: 1 }]}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                {t.intervalLabel}
              </Text>
              <TextInput
                style={inputStyle("interval")}
                keyboardType="number-pad"
                value={intervalCount}
                onChangeText={setIntervalCount}
                onFocus={() => setFocusedField("interval")}
                onBlur={() => setFocusedField(null)}
              />
            </View>
            {frequency === "monthly" && (
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text
                  style={[styles.fieldLabel, { color: theme.textSecondary }]}
                >
                  {t.dayOfMonthLabel}
                </Text>
                <TextInput
                  style={inputStyle("dom")}
                  keyboardType="number-pad"
                  value={dayOfMonth}
                  onChangeText={setDayOfMonth}
                  onFocus={() => setFocusedField("dom")}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
            )}
          </View>
        </>
      )}

      <DatePickerField
        label={recurringMode ? t.startDateLabel : t.dateLabel}
        todayLabel={t.today}
        yesterdayLabel={t.yesterday}
        doneLabel={t.done}
        picker={datePicker}
        theme={theme}
        allowFuture={recurringMode}
        showQuickChips={!recurringMode}
      />

      {!tripMode &&
        !recurringMode &&
        endedTrips.some((tr) => {
          if (!isTripEnded(tr)) return false;
          const start = tr.start_date.slice(0, 10);
          const end = tr.end_date ? tr.end_date.slice(0, 10) : null;
          return date >= start && (!end || date <= end);
        }) && (
          <View
            style={[
              styles.infoNoteBox,
              {
                backgroundColor: theme.warningBg,
                borderColor: theme.border,
              },
            ]}
          >
            <Feather name="info" size={14} color={theme.warningText} />
            <Text style={[styles.infoNoteText, { color: theme.warningText }]}>
              {t.personalDateInEndedTripNote}
            </Text>
          </View>
        )}

      {tripMode && tripEnded && !editingTripTxn && (
        <View
          style={[
            styles.infoNoteBox,
            {
              backgroundColor: theme.warningBg,
              borderColor: theme.border,
            },
          ]}
        >
          <Feather name="info" size={14} color={theme.warningText} />
          <Text style={[styles.infoNoteText, { color: theme.warningText }]}>
            {t.tripEndedNoNewTxn}
          </Text>
        </View>
      )}

      {recurringMode && (
        <DatePickerField
          label={t.endDateLabel}
          todayLabel={t.today}
          yesterdayLabel={t.yesterday}
          doneLabel={t.done}
          picker={endDatePicker}
          theme={theme}
          allowFuture
          showQuickChips={false}
        />
      )}

      <View style={styles.fieldGroup}>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
          {t.noteLabel}
        </Text>
        <TextInput
          style={inputStyle("note")}
          placeholder={t.notePlaceholder}
          placeholderTextColor={theme.textMuted}
          value={note}
          onChangeText={setNote}
          onFocus={() => setFocusedField("note")}
          onBlur={() => setFocusedField(null)}
        />
      </View>

      {(localError || submitError) && (
        <View style={[styles.errorBox, { backgroundColor: theme.expenseSoft }]}>
          <Feather name="alert-circle" size={15} color={theme.expense} />
          <Text style={[styles.errorText, { color: theme.expense }]}>
            {localError ?? submitError}
          </Text>
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  segmented: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
    minHeight: 42,
  },
  segText: { fontSize: 14, fontWeight: "700" },
  tripBanner: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  tripBannerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  tripBannerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  tripBannerTitle: { fontSize: 13, fontWeight: "800", flexShrink: 1 },
  tripBasePill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  tripBaseText: { fontSize: 11, fontWeight: "800" },
  tripBannerSub: { fontSize: 12, fontWeight: "500" },
  fieldGroup: { gap: 6 },
  fxBlock: { gap: 6, marginTop: 6 },
  fxHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  inlineRow: { flexDirection: "row", gap: 10 },
  fieldLabel: { fontSize: 13, fontWeight: "600" },
  helperText: { fontSize: 13 },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    minHeight: 46,
  },
  amountInput: { fontSize: 22, fontWeight: "800" },
  amountHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  currencyTogglePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  currencyToggleText: { fontSize: 12, fontWeight: "800" },
  heroAmountBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 62,
  },
  heroCurrencyPrefix: { fontSize: 18, fontWeight: "800" },
  heroAmountInput: {
    flex: 1,
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: -0.6,
    paddingVertical: 2,
  },
  customCatLink: { fontSize: 12, fontWeight: "700" },
  catGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
  catTile: {
    width: "48.5%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
    minHeight: 46,
  },
  catTileIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  catTileText: { fontSize: 13, fontWeight: "700", flex: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 11,
    paddingVertical: 6,
    minHeight: 34,
  },
  chipText: { fontSize: 13, fontWeight: "600" },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  errorText: { fontSize: 13, fontWeight: "600", flex: 1 },
  fxPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexWrap: "wrap",
  },
  slipEntryRow: {
    marginBottom: 12,
  },
  infoNoteBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  infoNoteText: { fontSize: 12, fontWeight: "600", flex: 1 },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    minHeight: 44,
  },
  deleteText: { fontSize: 13, fontWeight: "700" },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: "center",
  },
  cancelText: { fontSize: 14, fontWeight: "600" },
  saveBtn: {
    borderRadius: 12,
    paddingHorizontal: 22,
    paddingVertical: 11,
    minHeight: 44,
    justifyContent: "center",
  },
  saveText: { fontSize: 14, fontWeight: "700" },
});
