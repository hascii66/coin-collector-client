import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { BottomSheet } from "./BottomSheet";
import { AppButton, AppChip } from "./common";
import type { CategoryDTO } from "../types/category";
import type { TripBudget, UpsertTripBudgetRequest } from "../types/trip";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

interface TripBudgetFormSheetProps {
  visible: boolean;
  editing: TripBudget | null;
  categories: CategoryDTO[];
  baseCurrency: string;
  saving: boolean;
  error: string | null;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
  onSubmit: (input: UpsertTripBudgetRequest) => Promise<boolean>;
  onDelete?: (budgetId: string) => Promise<boolean>;
}

export function TripBudgetFormSheet({
  visible,
  editing,
  categories,
  baseCurrency,
  saving,
  error,
  theme,
  t,
  onClose,
  onSubmit,
  onDelete,
}: TripBudgetFormSheetProps) {
  // Normalize owner's expense categories by lowercase name (v1 canonical category list).
  const canonicalCategories = React.useMemo(() => {
    const seen = new Set<string>();
    const out: CategoryDTO[] = [];
    for (const c of categories) {
      if (c.type !== "expense") continue;
      const key = c.name.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(c);
    }
    return out;
  }, [categories]);

  const [scope, setScope] = useState<"overall" | "category">("overall");
  const [categoryId, setCategoryId] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setLocalError(null);
    if (editing) {
      setScope(editing.category_id ? "category" : "overall");
      setCategoryId(editing.category_id ?? canonicalCategories[0]?.id ?? "");
      setAmount(String(editing.budget));
    } else {
      setScope("overall");
      setCategoryId(canonicalCategories[0]?.id ?? "");
      setAmount("");
    }
  }, [visible, editing, canonicalCategories]);

  const handleSave = async () => {
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setLocalError(t.errAmountPositive);
      return;
    }
    if (scope === "category" && !categoryId) {
      setLocalError(t.emptyCategoriesBody);
      return;
    }
    setLocalError(null);
    const ok = await onSubmit({
      category_id: scope === "overall" ? null : categoryId,
      amount: parsed,
    });
    if (ok) onClose();
  };

  const handleDelete = async () => {
    if (!editing || !onDelete) return;
    const ok = await onDelete(editing.id);
    if (ok) onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      title={editing ? t.editTripBudget : t.addTripBudget}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onClose}
      footer={
        <View style={styles.footerRow}>
          {editing && onDelete ? (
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
          <View style={styles.footerActions}>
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
              theme={theme}
              onPress={() => void handleSave()}
            />
          </View>
        </View>
      }
    >
      <View style={styles.body}>
        <View style={styles.chipRow}>
          <AppChip
            label={t.overallLabel}
            active={scope === "overall"}
            disabled={saving}
            theme={theme}
            onPress={() => setScope("overall")}
          />
          <AppChip
            label={t.perCategoryLabel}
            active={scope === "category"}
            disabled={saving}
            theme={theme}
            onPress={() => setScope("category")}
          />
        </View>

        {scope === "category" && (
          <View style={styles.group}>
            <Text style={[styles.hint, { color: theme.textMuted }]}>
              {t.tripCategoryTradeoffHint}
            </Text>
            {canonicalCategories.length === 0 ? (
              <Text style={[styles.hint, { color: theme.textMuted }]}>
                {t.emptyCategoriesBody}
              </Text>
            ) : (
              <View style={styles.chipRow}>
                {canonicalCategories.map((c) => (
                  <AppChip
                    key={c.id}
                    label={c.name}
                    active={categoryId === c.id}
                    disabled={saving}
                    theme={theme}
                    onPress={() => setCategoryId(c.id)}
                  />
                ))}
              </View>
            )}
          </View>
        )}

        <View style={styles.group}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t.budgetAmountLabel} ({baseCurrency})
          </Text>
          <TextInput
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={theme.textMuted}
            value={amount}
            onChangeText={setAmount}
            style={[
              styles.input,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
          />
        </View>

        {(localError || error) && (
          <Text style={[styles.errorText, { color: theme.expense }]}>
            {localError ?? error}
          </Text>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  group: { gap: 8 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  label: { fontSize: 13, fontWeight: "600" },
  hint: { fontSize: 12 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 16,
    fontWeight: "600",
  },
  errorText: { fontSize: 13, fontWeight: "600" },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  footerActions: { flexDirection: "row", gap: 8 },
});
