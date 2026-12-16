import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import {
  ACCOUNT_KINDS,
  type AccountDTO,
  type AccountKind,
  type UpsertAccountRequestDTO,
} from "../types/account";
import { SUPPORTED_CURRENCIES } from "../types/settings";
import { CATEGORY_COLOR_PRESETS } from "../utils/categoryColors";
import type { Translations } from "../utils/i18n";
import { pressFeedback, type ThemePalette } from "../utils/theme";
import { BottomSheet } from "./BottomSheet";
import { AppButton, AppChip } from "./common";

interface AccountFormSheetProps {
  visible: boolean;
  editing: AccountDTO | null;
  baseCurrency: string;
  submitError?: string | null;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
  onSubmit: (input: UpsertAccountRequestDTO) => Promise<boolean>;
}

export function kindLabel(kind: AccountKind, t: Translations): string {
  switch (kind) {
    case "cash":
      return t.accountKindCash;
    case "bank":
      return t.accountKindBank;
    case "credit_card":
      return t.accountKindCreditCard;
    case "ewallet":
      return t.accountKindEwallet;
    default:
      return t.accountKindOther;
  }
}

export function AccountFormSheet({
  visible,
  editing,
  baseCurrency,
  submitError,
  theme,
  t,
  onClose,
  onSubmit,
}: AccountFormSheetProps) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<AccountKind>("cash");
  const [accCurrency, setAccCurrency] = useState(baseCurrency);
  const [color, setColor] = useState(CATEGORY_COLOR_PRESETS[0]);
  const [openingBalance, setOpeningBalance] = useState("0");
  const [isDefault, setIsDefault] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setLocalError(null);
    if (editing) {
      setName(editing.name);
      setKind(editing.kind);
      setAccCurrency(editing.currency || baseCurrency);
      setColor(editing.color || CATEGORY_COLOR_PRESETS[0]);
      setOpeningBalance(String(editing.opening_balance ?? 0));
      setIsDefault(editing.is_default);
    } else {
      setName("");
      setKind("cash");
      setAccCurrency(baseCurrency);
      setColor(CATEGORY_COLOR_PRESETS[0]);
      setOpeningBalance("0");
      setIsDefault(false);
    }
  }, [visible, editing, baseCurrency]);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setLocalError(t.accountNameRequiredErr);
      return;
    }
    const parsedBal = openingBalance.trim() === "" ? 0 : Number(openingBalance);
    if (!Number.isFinite(parsedBal)) {
      setLocalError(t.errAmountPositive);
      return;
    }
    setSaving(true);
    setLocalError(null);
    const ok = await onSubmit({
      name: trimmed,
      kind,
      currency: accCurrency,
      opening_balance: Math.round(parsedBal * 100) / 100,
      is_default: isDefault,
      color,
    });
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      title={editing ? t.editAccount : t.addAccount}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onClose}
      footer={
        <View style={styles.footerRow}>
          <AppButton
            label={t.cancel}
            variant="outline"
            theme={theme}
            disabled={saving}
            onPress={onClose}
            style={styles.footerBtn}
          />
          <AppButton
            label={saving ? t.saving : t.save}
            variant="primary"
            loading={saving}
            disabled={saving}
            theme={theme}
            onPress={() => void handleSave()}
            style={styles.footerBtn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t.accountName}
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
            placeholder={t.accountName}
            placeholderTextColor={theme.textMuted}
            value={name}
            onChangeText={setName}
          />
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t.accountKind}
          </Text>
          <View style={styles.chips}>
            {ACCOUNT_KINDS.map((k) => (
              <AppChip
                key={k}
                label={kindLabel(k, t)}
                active={kind === k}
                theme={theme}
                onPress={() => setKind(k)}
              />
            ))}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t.accountCurrencyLabel}
          </Text>
          <View style={styles.chips}>
            {SUPPORTED_CURRENCIES.map((code) => (
              <AppChip
                key={code}
                label={code}
                active={accCurrency === code}
                theme={theme}
                onPress={() => setAccCurrency(code)}
              />
            ))}
          </View>
          <View
            style={[styles.noticeBox, { backgroundColor: theme.actionSoft }]}
          >
            <Feather name="info" size={14} color={theme.actionInk} />
            <Text style={[styles.noticeText, { color: theme.actionInk }]}>
              {t.accountCurrencyNoticeTemplate
                .replace("{currency}", accCurrency)
                .replace("{base}", baseCurrency)}
            </Text>
          </View>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t.openingBalance} ({accCurrency})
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
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={theme.textMuted}
            value={openingBalance}
            onChangeText={setOpeningBalance}
          />
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t.colorLabel}
          </Text>
          <View style={styles.colorRow}>
            {CATEGORY_COLOR_PRESETS.map((hex) => {
              const active = color.toUpperCase() === hex.toUpperCase();
              return (
                <Pressable
                  key={hex}
                  accessibilityRole="button"
                  accessibilityLabel={hex}
                  onPress={() => setColor(hex)}
                  style={({ pressed }) => [
                    styles.swatch,
                    {
                      backgroundColor: hex,
                      borderColor: active ? theme.text : "transparent",
                    },
                    pressFeedback(pressed),
                  ]}
                >
                  {active && <Feather name="check" size={14} color="#FFFFFF" />}
                </Pressable>
              );
            })}
          </View>
        </View>

        {(!editing || !editing.is_default) && (
          <View style={styles.chips}>
            <AppChip
              label={t.setAsDefault}
              active={isDefault}
              theme={theme}
              onPress={() => setIsDefault((v) => !v)}
            />
          </View>
        )}

        {(localError || submitError) && (
          <View
            style={[styles.errorBox, { backgroundColor: theme.expenseSoft }]}
          >
            <Feather name="alert-circle" size={15} color={theme.expense} />
            <Text style={[styles.errorText, { color: theme.expense }]}>
              {localError ?? submitError}
            </Text>
          </View>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  field: { gap: 6 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    fontWeight: "600",
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  colorRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  swatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  footerRow: { flexDirection: "row", gap: 10 },
  footerBtn: { flex: 1 },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
  },
  errorText: { fontSize: 13, fontWeight: "600", flex: 1 },
  noticeBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    marginTop: 4,
  },
  noticeText: { fontSize: 12, fontWeight: "600", flex: 1 },
});
