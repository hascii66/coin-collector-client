import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { BottomSheet } from "./BottomSheet";
import { DatePickerField } from "./DatePickerField";
import { useDatePicker } from "../hooks/useDatePicker";
import { SUPPORTED_CURRENCIES } from "../types/settings";
import { getTodayISO, isValidISODate } from "../utils/dateRange";
import type { Trip, UpsertTripRequest } from "../types/trip";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

interface CreateTripSheetProps {
  visible: boolean;
  editing?: Trip | null;
  defaultBaseCurrency: string;
  submitError?: string | null;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
  onSubmit: (input: UpsertTripRequest) => Promise<boolean>;
}

export function CreateTripSheet({
  visible,
  editing = null,
  defaultBaseCurrency,
  submitError,
  theme,
  t,
  onClose,
  onSubmit,
}: CreateTripSheetProps) {
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState(getTodayISO());
  const [endDate, setEndDate] = useState("");
  const [baseCurrency, setBaseCurrency] = useState(
    defaultBaseCurrency || "THB",
  );
  const [budget, setBudget] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const startPicker = useDatePicker(startDate, setStartDate);
  const endPicker = useDatePicker(endDate, setEndDate);

  useEffect(() => {
    if (!visible) return;
    setLocalError(null);
    if (editing) {
      setName(editing.name);
      setStartDate(editing.start_date);
      setEndDate(editing.end_date ?? "");
      setBaseCurrency(editing.base_currency);
      setBudget(
        editing.budget_amount != null ? String(editing.budget_amount) : "",
      );
    } else {
      setName("");
      setStartDate(getTodayISO());
      setEndDate("");
      setBaseCurrency(defaultBaseCurrency || "THB");
      setBudget("");
    }
  }, [visible, editing, defaultBaseCurrency]);

  const handleSave = async () => {
    if (!name.trim()) {
      setLocalError(t.tripNameLabel);
      return;
    }
    if (!isValidISODate(startDate.trim())) {
      setLocalError(t.errInvalidDate);
      return;
    }
    const cleanEnd = endDate.trim();
    if (
      cleanEnd &&
      (!isValidISODate(cleanEnd) || cleanEnd < startDate.trim())
    ) {
      setLocalError(t.errInvalidDate);
      return;
    }
    let parsedBudget: number | null = null;
    if (budget.trim() !== "") {
      const b = Number(budget);
      if (!Number.isFinite(b) || b < 0) {
        setLocalError(t.errAmountPositive);
        return;
      }
      parsedBudget = Math.round(b * 100) / 100;
    }
    setLocalError(null);
    setSaving(true);
    const ok = await onSubmit({
      name: name.trim(),
      start_date: startDate.trim(),
      end_date: cleanEnd || null,
      base_currency: baseCurrency,
      budget_amount: parsedBudget,
    });
    setSaving(false);
    if (ok) onClose();
  };

  const errText = localError ?? submitError;

  return (
    <BottomSheet
      visible={visible}
      title={editing ? t.editTrip : t.createTrip}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onClose}
    >
      <View style={styles.form}>
        {errText ? (
          <View style={[styles.errBox, { backgroundColor: theme.expenseSoft }]}>
            <Text style={[styles.errText, { color: theme.expense }]}>
              {errText}
            </Text>
          </View>
        ) : null}

        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t.tripNameLabel}
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.ground,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
            placeholder={t.tripNamePlaceholder}
            placeholderTextColor={theme.textMuted}
            value={name}
            onChangeText={setName}
          />
        </View>

        <DatePickerField
          label={t.startDateLabel}
          todayLabel={t.today}
          yesterdayLabel={t.yesterday}
          doneLabel={t.done}
          picker={startPicker}
          theme={theme}
          allowFuture
        />

        <DatePickerField
          label={t.endDateLabel}
          todayLabel={t.today}
          yesterdayLabel={t.yesterday}
          doneLabel={t.done}
          picker={endPicker}
          theme={theme}
          allowFuture
        />

        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t.tripBaseCurrency}
          </Text>
          <View style={styles.chips}>
            {SUPPORTED_CURRENCIES.map((code) => {
              const active = baseCurrency === code;
              return (
                <Pressable
                  key={code}
                  accessibilityRole="button"
                  onPress={() => setBaseCurrency(code)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.actionSoft : theme.ground,
                      borderColor: active ? theme.actionInk : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? theme.actionInk : theme.textSecondary },
                    ]}
                  >
                    {code}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t.tripBudget} ({baseCurrency})
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.ground,
                borderColor: theme.border,
                color: theme.text,
                fontVariant: ["tabular-nums"],
              },
            ]}
            placeholder={t.amountPlaceholder}
            placeholderTextColor={theme.textMuted}
            keyboardType="decimal-pad"
            value={budget}
            onChangeText={setBudget}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={() => void handleSave()}
          style={[
            styles.saveBtn,
            { backgroundColor: theme.action, opacity: saving ? 0.65 : 1 },
          ]}
        >
          <Text style={[styles.saveText, { color: theme.actionText }]}>
            {saving ? t.saving : t.save}
          </Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  errBox: { borderRadius: 10, padding: 10 },
  errText: { fontSize: 13, fontWeight: "600" },
  field: { gap: 6 },
  label: { fontSize: 12, fontWeight: "700" },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    minHeight: 46,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: { fontSize: 12, fontWeight: "700" },
  saveBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  saveText: { fontSize: 15, fontWeight: "800" },
});
