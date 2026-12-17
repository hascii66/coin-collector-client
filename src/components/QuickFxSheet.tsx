import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { QUICK_FX_AMOUNTS, type QuickFxViewModel } from "../hooks/useQuickFx";
import type { AppLanguage } from "../types/settings";
import { formatCurrency } from "../utils/format";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";
import { BottomSheet } from "./BottomSheet";
import { AppButton, AppCard, AppChip } from "./common";

interface QuickFxSheetProps {
  vm: QuickFxViewModel;
  baseCurrency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
}

type PickerTarget = "from" | "to" | null;

function formatRate(rate: number): string {
  if (!Number.isFinite(rate)) return "0";
  if (rate >= 100) return rate.toFixed(2);
  if (rate >= 1) return rate.toFixed(4);
  return rate.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
}

function formatChipNumber(amount: number, lang: AppLanguage): string {
  return new Intl.NumberFormat(lang === "th" ? "th-TH" : "en-US").format(
    amount,
  );
}

export function QuickFxSheet({
  vm,
  baseCurrency,
  lang,
  theme,
  t,
}: QuickFxSheetProps) {
  const [picking, setPicking] = useState<PickerTarget>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!vm.visible) {
      setPicking(null);
      setQuery("");
    }
  }, [vm.visible]);

  const filteredCurrencies = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return vm.currencies;
    return vm.currencies.filter(
      (c) =>
        c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q),
    );
  }, [query, vm.currencies]);

  const parsedAmount = Number(vm.amountText);
  const validAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;

  const formattedOriginal = validAmount
    ? formatCurrency(parsedAmount, vm.fromCurrency, lang)
    : "";
  const formattedConverted = vm.result
    ? formatCurrency(vm.result.converted, vm.toCurrency, lang)
    : "";
  const convertedLine = vm.result
    ? t.approxConvertedTemplate.replace("{converted}", formattedConverted)
    : "";

  const rateLine = useMemo(() => {
    if (!vm.result) return "";
    const parts = [
      t.rateEquationTemplate
        .replace("{from}", vm.fromCurrency)
        .replace("{rate}", formatRate(vm.result.rate))
        .replace("{to}", vm.toCurrency),
    ];
    if (vm.rateDate) {
      parts.push(t.rateDatedTemplate.replace("{date}", vm.rateDate));
    }
    if (vm.source) {
      parts.push(t.sourceTemplate.replace("{source}", vm.source));
    }
    return parts.join(" · ");
  }, [vm.fromCurrency, vm.rateDate, vm.result, vm.source, vm.toCurrency, t]);

  const handlePickCurrency = (code: string) => {
    if (picking === "from") {
      vm.setFromCurrency(code);
    } else if (picking === "to") {
      vm.setToCurrency(code);
    }
    setPicking(null);
    setQuery("");
  };

  const togglePicker = (target: "from" | "to") => {
    setPicking((prev) => (prev === target ? null : target));
    setQuery("");
  };

  const normalizedBase = (baseCurrency || "THB").trim().toUpperCase();

  return (
    <BottomSheet
      visible={vm.visible}
      title={t.quickFx}
      closeLabel={t.cancel}
      theme={theme}
      onClose={vm.close}
    >
      <Text style={[styles.subtitle, { color: theme.textMuted }]}>
        {t.convertCurrency}
      </Text>

      <View style={styles.pairRow}>
        <View style={styles.pairCol}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            {t.fxFrom}
          </Text>
          <AppButton
            label={vm.fromCurrency}
            variant={picking === "from" ? "soft" : "outline"}
            icon="chevron-down"
            theme={theme}
            fullWidth
            accessibilityLabel={`${t.fxFrom}: ${vm.fromCurrency}`}
            onPress={() => togglePicker("from")}
          />
        </View>

        <View style={styles.swapCol}>
          <AppButton
            label={t.fxSwap}
            variant="soft"
            size="sm"
            icon="repeat"
            theme={theme}
            accessibilityLabel={t.fxSwap}
            onPress={vm.swapCurrencies}
          />
        </View>

        <View style={styles.pairCol}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            {t.fxTo}
          </Text>
          <AppButton
            label={vm.toCurrency}
            variant={picking === "to" ? "soft" : "outline"}
            icon="chevron-down"
            theme={theme}
            fullWidth
            accessibilityLabel={`${t.fxTo}: ${vm.toCurrency}`}
            onPress={() => togglePicker("to")}
          />
        </View>
      </View>

      <View style={styles.shortcutRow}>
        <AppButton
          label={t.useMyBaseCurrency}
          variant="ghost"
          size="sm"
          theme={theme}
          disabled={vm.toCurrency === normalizedBase}
          onPress={vm.useBaseCurrency}
        />
        <AppButton
          label={t.fxReverse}
          variant="ghost"
          size="sm"
          icon="refresh-cw"
          theme={theme}
          onPress={vm.reverseCurrencies}
        />
      </View>

      {picking !== null && (
        <AppCard theme={theme} style={styles.pickerCard}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t.searchCurrenciesPlaceholder}
            placeholderTextColor={theme.textMuted}
            autoCapitalize="none"
            style={[
              styles.searchInput,
              {
                color: theme.text,
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          />
          <View style={styles.chipWrap}>
            {filteredCurrencies.map((c) => {
              const selectedCode =
                picking === "from" ? vm.fromCurrency : vm.toCurrency;
              return (
                <AppChip
                  key={c.code}
                  label={`${c.code} · ${c.name}`}
                  active={c.code === selectedCode}
                  theme={theme}
                  onPress={() => handlePickCurrency(c.code)}
                />
              );
            })}
          </View>
        </AppCard>
      )}

      <View style={styles.amountSection}>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
          {t.fxAmountLabel}
        </Text>
        <TextInput
          value={vm.amountText}
          onChangeText={vm.setAmountText}
          placeholder={t.enterAnAmount}
          placeholderTextColor={theme.textMuted}
          keyboardType="decimal-pad"
          style={[
            styles.amountInput,
            {
              color: theme.text,
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        />
        <View style={styles.chipWrap}>
          {QUICK_FX_AMOUNTS.map((amt) => (
            <AppChip
              key={amt}
              label={`${formatChipNumber(amt, lang)} ${vm.fromCurrency}`}
              active={parsedAmount === amt}
              theme={theme}
              onPress={() => vm.setQuickAmount(amt)}
            />
          ))}
        </View>
      </View>

      <AppCard theme={theme} style={styles.resultCard}>
        <View style={styles.resultHeader}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            {t.fxConverted}
          </Text>
          {vm.stale && vm.result ? (
            <View
              style={[
                styles.staleBadge,
                { backgroundColor: theme.surface, borderColor: theme.warning },
              ]}
            >
              <Text style={[styles.staleText, { color: theme.warning }]}>
                {t.cachedOutdatedLabel}
              </Text>
            </View>
          ) : null}
        </View>

        {vm.loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={theme.actionInk} />
          </View>
        ) : vm.error ? (
          <View style={styles.errorBox}>
            <Text style={[styles.errorText, { color: theme.expense }]}>
              {vm.error}
            </Text>
          </View>
        ) : vm.result && validAmount ? (
          <View style={styles.resultBody}>
            <Text
              style={[
                styles.originalLine,
                { color: theme.textSecondary, fontVariant: ["tabular-nums"] },
              ]}
            >
              {formattedOriginal}
            </Text>
            <Text
              style={[
                styles.convertedLine,
                { color: theme.text, fontVariant: ["tabular-nums"] },
              ]}
            >
              {convertedLine}
            </Text>
            <Text
              style={[
                styles.rateLine,
                { color: theme.textMuted, fontVariant: ["tabular-nums"] },
              ]}
            >
              {rateLine}
            </Text>
            <View style={styles.copyRow}>
              <AppButton
                label={vm.copied ? t.copiedLabel : t.copyResult}
                variant="ghost"
                size="sm"
                icon={vm.copied ? "check" : "copy"}
                theme={theme}
                onPress={() =>
                  void vm.copyResult(`${formattedOriginal} ${convertedLine}`)
                }
              />
            </View>
          </View>
        ) : (
          <Text style={[styles.emptyHint, { color: theme.textMuted }]}>
            {t.enterAnAmount}
          </Text>
        )}
      </AppCard>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    fontSize: 13,
    marginBottom: 14,
  },
  pairRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
  },
  pairCol: {
    flex: 1,
    gap: 6,
  },
  swapCol: {
    paddingBottom: 2,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  shortcutRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
    marginBottom: 12,
  },
  pickerCard: {
    marginBottom: 14,
    gap: 10,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  amountSection: {
    gap: 8,
    marginBottom: 14,
  },
  amountInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 22,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  resultCard: {
    gap: 8,
  },
  resultHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  staleBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  staleText: {
    fontSize: 11,
    fontWeight: "600",
  },
  loadingRow: {
    paddingVertical: 16,
    alignItems: "center",
  },
  errorBox: {
    paddingVertical: 8,
  },
  errorText: {
    fontSize: 13,
    fontWeight: "600",
  },
  resultBody: {
    gap: 4,
  },
  originalLine: {
    fontSize: 14,
    fontWeight: "500",
  },
  convertedLine: {
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  rateLine: {
    fontSize: 12,
    marginTop: 4,
  },
  copyRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 6,
  },
  emptyHint: {
    fontSize: 13,
    paddingVertical: 8,
  },
});
