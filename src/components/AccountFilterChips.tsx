import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useDisplayCurrencyForAccount } from "../hooks/useDisplayCurrencyForAccount";
import type { AccountDisplayMode, AccountDTO } from "../types/account";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";
import { AppChip } from "./common";

interface AccountFilterChipsProps {
  accounts: AccountDTO[];
  selectedId: string;
  onSelect: (accountId: string | "all") => void;
  baseCurrency?: string;
  displayMode?: AccountDisplayMode;
  onChangeDisplayMode?: (mode: AccountDisplayMode) => void;
  theme: ThemePalette;
  t: Translations;
}

export function AccountFilterChips({
  accounts,
  selectedId,
  onSelect,
  baseCurrency,
  displayMode: controlledDisplayMode,
  onChangeDisplayMode,
  theme,
  t,
}: AccountFilterChipsProps) {
  const { displayMode: storedDisplayMode, toggleDisplayMode } =
    useDisplayCurrencyForAccount(selectedId);
  const active = accounts.filter((a) => !a.is_archived);
  if (active.length === 0) return null;

  const selectedAcc =
    selectedId !== "all" ? active.find((a) => a.id === selectedId) : undefined;
  const resolvedBase =
    baseCurrency ||
    accounts.find((a) => a.is_default)?.currency ||
    selectedAcc?.currency;
  const effectiveDisplay = controlledDisplayMode ?? storedDisplayMode;
  const isForeignSelected = Boolean(
    selectedAcc && resolvedBase && selectedAcc.currency !== resolvedBase,
  );
  const effectiveCurrency =
    selectedAcc &&
    (effectiveDisplay === "base" && isForeignSelected
      ? resolvedBase!
      : selectedAcc.currency);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.strip}
      contentContainerStyle={styles.row}
    >
      <AppChip
        label={t.allAccounts}
        active={selectedId === "all"}
        theme={theme}
        onPress={() => onSelect("all")}
      />
      {active.map((acc) => (
        <AppChip
          key={acc.id}
          label={acc.name}
          active={selectedId === acc.id}
          theme={theme}
          onPress={() => onSelect(acc.id)}
        />
      ))}
      {selectedAcc && effectiveCurrency && (
        <AppChip
          label={t.totalsInTemplate.replace("{currency}", effectiveCurrency)}
          active={false}
          disabled
          theme={theme}
          onPress={() => {}}
        />
      )}
      {isForeignSelected && resolvedBase && (
        <AppChip
          label={t.showInBaseTemplate.replace("{base}", resolvedBase)}
          active={effectiveDisplay === "base"}
          theme={theme}
          onPress={() => {
            if (onChangeDisplayMode) {
              onChangeDisplayMode(
                effectiveDisplay === "base" ? "native" : "base",
              );
            } else {
              void toggleDisplayMode();
            }
          }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexGrow: 0,
    marginBottom: 14,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 2,
  },
});
