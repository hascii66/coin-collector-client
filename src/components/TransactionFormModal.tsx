import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BottomSheet } from './BottomSheet';
import { CategoryIcon } from './CategoryIcon';
import { DatePickerField } from './DatePickerField';
import { useDatePicker } from '../hooks/useDatePicker';
import { getTodayISO, isValidISODate } from '../utils/dateRange';
import type { CategoryDTO } from '../types/category';
import type {
  TransactionDTO,
  TransactionType,
  UpsertTransactionRequestDTO,
} from '../types/transaction';
import type { Translations } from '../utils/i18n';
import type { ThemePalette } from '../utils/theme';

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface RecurringFormInitial {
  id?: string;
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
  submitError?: string | null;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
  onSubmit?: (input: UpsertTransactionRequestDTO) => Promise<boolean>;
  onDelete?: (id: string) => Promise<void>;
  recurringMode?: boolean;
  editingRecurring?: RecurringFormInitial | null;
  onSubmitRecurring?: (input: RecurringFormPayload) => Promise<boolean>;
}

export function TransactionFormModal({
  visible,
  editing,
  categories,
  submitError,
  theme,
  t,
  onClose,
  onSubmit,
  onDelete,
  recurringMode = false,
  editingRecurring = null,
  onSubmitRecurring,
}: TransactionFormModalProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [endDate, setEndDate] = useState('');
  const [note, setNote] = useState('');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [intervalCount, setIntervalCount] = useState('1');
  const [dayOfMonth, setDayOfMonth] = useState('1');
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const datePicker = useDatePicker(date, setDate);
  const endDatePicker = useDatePicker(endDate, setEndDate);

  useEffect(() => {
    if (!visible) return;
    setLocalError(null);
    setFocusedField(null);

    if (recurringMode) {
      if (editingRecurring) {
        setType(editingRecurring.type);
        setAmount(String(editingRecurring.amount));
        setSelectedCategoryId(editingRecurring.category_id);
        const match = categories.find((c) => c.id === editingRecurring.category_id);
        setCategory(match?.name ?? '');
        setDate(editingRecurring.start_date);
        setEndDate(editingRecurring.end_date ?? '');
        setNote(editingRecurring.note);
        setFrequency(editingRecurring.frequency);
        setIntervalCount(String(editingRecurring.interval_count || 1));
        setDayOfMonth(String(editingRecurring.day_of_month ?? 1));
      } else {
        setType('expense');
        setAmount('');
        setSelectedCategoryId('');
        setCategory('');
        setDate(getTodayISO());
        setEndDate('');
        setNote('');
        setFrequency('monthly');
        setIntervalCount('1');
        setDayOfMonth(String(new Date().getDate()));
      }
      return;
    }

    if (editing) {
      setType(editing.type);
      setAmount(String(editing.amount));
      setCategory(editing.category);
      setDate(editing.date);
      setNote(editing.note);
    } else {
      setType('expense');
      setAmount('');
      setCategory('');
      setDate(getTodayISO());
      setNote('');
    }
  }, [visible, editing, recurringMode, editingRecurring, categories]);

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
        filteredCategories.find((c) => c.name.toLowerCase() === category.trim().toLowerCase());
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
      const parsedInterval = Math.max(1, Math.trunc(Number(intervalCount) || 1));
      const parsedDom =
        frequency === 'monthly'
          ? Math.min(31, Math.max(1, Math.trunc(Number(dayOfMonth) || 1)))
          : null;

      setSaving(true);
      setLocalError(null);
      const ok = onSubmitRecurring
        ? await onSubmitRecurring({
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

    if (!category.trim()) {
      setLocalError(t.errCategoryRequired);
      return;
    }
    const dateStatus = datePicker.validate(false);
    if (dateStatus === 'invalid') {
      setLocalError(t.errInvalidDate);
      return;
    }
    if (dateStatus === 'future') {
      setLocalError(t.errFutureDate);
      return;
    }

    setSaving(true);
    setLocalError(null);
    const ok = onSubmit
      ? await onSubmit({
          type,
          amount: parsedAmount,
          category: category.trim(),
          date: date.trim(),
          note: note.trim(),
        })
      : false;
    setSaving(false);
    if (ok) onClose();
  };

  const handleDelete = async () => {
    const id = recurringMode ? editingRecurring?.id : editing?.id;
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
    : editing
    ? t.editTransaction
    : t.newTransaction;

  const canDelete = Boolean((recurringMode ? editingRecurring?.id : editing?.id) && onDelete);

  const footer = (
    <View style={styles.footerRow}>
      {canDelete ? (
        <Pressable
          style={[styles.deleteBtn, { backgroundColor: theme.expenseSoft }]}
          onPress={() => void handleDelete()}
          disabled={saving}
        >
          <Feather name="trash-2" size={16} color={theme.expense} />
          <Text style={[styles.deleteText, { color: theme.expense }]}>{t.delete}</Text>
        </Pressable>
      ) : (
        <View />
      )}

      <View style={styles.footerRight}>
        <Pressable style={styles.cancelBtn} onPress={onClose} disabled={saving}>
          <Text style={[styles.cancelText, { color: theme.textSecondary }]}>{t.cancel}</Text>
        </Pressable>
        <Pressable
          style={[
            styles.saveBtn,
            { backgroundColor: theme.action, opacity: saving ? 0.65 : 1 },
          ]}
          onPress={() => void handleSave()}
          disabled={saving}
        >
          <Text style={[styles.saveText, { color: theme.actionText }]}>
            {saving ? t.saving : t.save}
          </Text>
        </Pressable>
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
      <View style={[styles.segmented, { backgroundColor: theme.surface }]}>
        {(['expense', 'income'] as const).map((opt) => {
          const active = type === opt;
          return (
            <Pressable
              key={opt}
              onPress={() => {
                setType(opt);
                if (recurringMode) setSelectedCategoryId('');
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
                name={opt === 'expense' ? 'arrow-up-right' : 'arrow-down-left'}
                size={15}
                color={
                  active
                    ? opt === 'expense'
                      ? theme.expense
                      : theme.income
                    : theme.textMuted
                }
              />
              <Text style={[styles.segText, { color: active ? theme.text : theme.textMuted }]}>
                {opt === 'expense' ? t.expense : t.income}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>{t.amountLabel}</Text>
        <TextInput
          style={[
            ...inputStyle('amount'),
            styles.amountInput,
            { fontVariant: ['tabular-nums'] },
          ]}
          placeholder={t.amountPlaceholder}
          placeholderTextColor={theme.textMuted}
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={setAmount}
          onFocus={() => setFocusedField('amount')}
          onBlur={() => setFocusedField(null)}
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>{t.categoryLabel}</Text>
        {!recurringMode && (
          <TextInput
            style={inputStyle('category')}
            placeholder={t.categoryPlaceholder}
            placeholderTextColor={theme.textMuted}
            value={category}
            onChangeText={setCategory}
            onFocus={() => setFocusedField('category')}
            onBlur={() => setFocusedField(null)}
          />
        )}
        {filteredCategories.length > 0 ? (
          <View style={styles.chips}>
            {filteredCategories.map((c) => {
              const selected = recurringMode
                ? selectedCategoryId === c.id
                : category.trim().toLowerCase() === c.name.toLowerCase();
              return (
                <Pressable
                  key={c.id}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? theme.actionSoft : theme.surface,
                      borderColor: selected ? theme.actionInk : theme.border,
                    },
                  ]}
                  onPress={() => {
                    setCategory(c.name);
                    setSelectedCategoryId(c.id);
                  }}
                >
                  <CategoryIcon
                    icon={c.icon}
                    categoryName={c.name}
                    type={c.type}
                    size={13}
                    color={selected ? theme.actionInk : theme.textSecondary}
                  />
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? theme.actionInk : theme.text },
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

      {recurringMode && (
        <>
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              {t.frequencyLabel}
            </Text>
            <View style={styles.chips}>
              {(
                [
                  { key: 'daily', label: t.freqDaily },
                  { key: 'weekly', label: t.freqWeekly },
                  { key: 'monthly', label: t.freqMonthly },
                  { key: 'yearly', label: t.freqYearly },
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
                        backgroundColor: active ? theme.actionSoft : theme.surface,
                        borderColor: active ? theme.actionInk : theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? theme.actionInk : theme.text }]}>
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
                style={inputStyle('interval')}
                keyboardType="number-pad"
                value={intervalCount}
                onChangeText={setIntervalCount}
                onFocus={() => setFocusedField('interval')}
                onBlur={() => setFocusedField(null)}
              />
            </View>
            {frequency === 'monthly' && (
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  {t.dayOfMonthLabel}
                </Text>
                <TextInput
                  style={inputStyle('dom')}
                  keyboardType="number-pad"
                  value={dayOfMonth}
                  onChangeText={setDayOfMonth}
                  onFocus={() => setFocusedField('dom')}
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
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>{t.noteLabel}</Text>
        <TextInput
          style={inputStyle('note')}
          placeholder={t.notePlaceholder}
          placeholderTextColor={theme.textMuted}
          value={note}
          onChangeText={setNote}
          onFocus={() => setFocusedField('note')}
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
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
    minHeight: 42,
  },
  segText: { fontSize: 14, fontWeight: '700' },
  fieldGroup: { gap: 6 },
  inlineRow: { flexDirection: 'row', gap: 10 },
  fieldLabel: { fontSize: 13, fontWeight: '600' },
  helperText: { fontSize: 13 },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    minHeight: 46,
  },
  amountInput: { fontSize: 22, fontWeight: '800' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 11,
    paddingVertical: 6,
    minHeight: 34,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  errorText: { fontSize: 13, fontWeight: '600', flex: 1 },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    minHeight: 44,
  },
  deleteText: { fontSize: 13, fontWeight: '700' },
  cancelBtn: { paddingHorizontal: 14, paddingVertical: 10, minHeight: 44, justifyContent: 'center' },
  cancelText: { fontSize: 14, fontWeight: '600' },
  saveBtn: {
    borderRadius: 12,
    paddingHorizontal: 22,
    paddingVertical: 11,
    minHeight: 44,
    justifyContent: 'center',
  },
  saveText: { fontSize: 14, fontWeight: '700' },
});
