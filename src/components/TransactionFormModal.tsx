import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BottomSheet } from './BottomSheet';
import { CategoryIcon } from './CategoryIcon';
import { getTodayISO, getYesterdayISO, isValidISODate } from '../utils/dateRange';
import type { CategoryDTO } from '../types/category';
import type {
  TransactionDTO,
  TransactionType,
  UpsertTransactionRequestDTO,
} from '../types/transaction';
import type { Translations } from '../utils/i18n';
import type { ThemePalette } from '../utils/theme';

interface TransactionFormModalProps {
  visible: boolean;
  editing: TransactionDTO | null;
  categories: CategoryDTO[];
  submitError?: string | null;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
  onSubmit: (input: UpsertTransactionRequestDTO) => Promise<boolean>;
  onDelete?: (id: string) => Promise<void>;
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
}: TransactionFormModalProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const todayISO = getTodayISO();
  const yesterdayISO = getYesterdayISO();

  useEffect(() => {
    if (!visible) return;
    setLocalError(null);
    setFocusedField(null);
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
  }, [visible, editing]);

  const filteredCategories = categories.filter((c) => c.type === type);

  const handleSave = async () => {
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setLocalError(t.errAmountPositive);
      return;
    }
    if (!category.trim()) {
      setLocalError(t.errCategoryRequired);
      return;
    }
    if (!isValidISODate(date.trim())) {
      setLocalError(t.errInvalidDate);
      return;
    }
    setSaving(true);
    setLocalError(null);
    const ok = await onSubmit({
      type,
      amount: parsedAmount,
      category: category.trim(),
      date: date.trim(),
      note: note.trim(),
    });
    setSaving(false);
    if (ok) onClose();
  };

  const handleDelete = async () => {
    if (!editing || !onDelete) return;
    setSaving(true);
    await onDelete(editing.id);
    setSaving(false);
    onClose();
  };

  const inputStyle = (field: string) => [
    styles.input,
    {
      backgroundColor: theme.ground,
      borderColor: focusedField === field ? theme.action : theme.border,
      color: theme.text,
    },
  ];

  const footer = (
    <View style={styles.footerRow}>
      {editing && onDelete ? (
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
      title={editing ? t.editTransaction : t.newTransaction}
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
              onPress={() => setType(opt)}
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
        <TextInput
          style={inputStyle('category')}
          placeholder={t.categoryPlaceholder}
          placeholderTextColor={theme.textMuted}
          value={category}
          onChangeText={setCategory}
          onFocus={() => setFocusedField('category')}
          onBlur={() => setFocusedField(null)}
        />
        {filteredCategories.length > 0 && (
          <View style={styles.chips}>
            {filteredCategories.map((c) => {
              const selected = category.trim().toLowerCase() === c.name.toLowerCase();
              return (
                <Pressable
                  key={c.id}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? theme.actionSoft : theme.surface,
                      borderColor: selected ? theme.action : theme.border,
                    },
                  ]}
                  onPress={() => setCategory(c.name)}
                >
                  <CategoryIcon
                    icon={c.icon}
                    categoryName={c.name}
                    type={c.type}
                    size={13}
                    color={selected ? theme.action : theme.textSecondary}
                  />
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? theme.action : theme.text },
                    ]}
                  >
                    {c.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.fieldGroup}>
        <View style={styles.dateHeader}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>{t.dateLabel}</Text>
          <View style={styles.dateQuickRow}>
            {[
              { label: t.today, value: todayISO },
              { label: t.yesterday, value: yesterdayISO },
            ].map((preset) => {
              const active = date === preset.value;
              return (
                <Pressable
                  key={preset.label}
                  onPress={() => setDate(preset.value)}
                  style={[
                    styles.quickDateChip,
                    {
                      backgroundColor: active ? theme.actionSoft : theme.surface,
                      borderColor: active ? theme.action : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.quickDateText,
                      { color: active ? theme.action : theme.textSecondary },
                    ]}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <TextInput
          style={inputStyle('date')}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={theme.textMuted}
          value={date}
          onChangeText={setDate}
          onFocus={() => setFocusedField('date')}
          onBlur={() => setFocusedField(null)}
        />
      </View>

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
  fieldLabel: { fontSize: 13, fontWeight: '600' },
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
  dateHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateQuickRow: { flexDirection: 'row', gap: 6 },
  quickDateChip: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  quickDateText: { fontSize: 12, fontWeight: '600' },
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
