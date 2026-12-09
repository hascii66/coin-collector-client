import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import type { AccountDTO } from "../types/account";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";
import { AppChip } from "./common";

interface AccountFilterChipsProps {
  accounts: AccountDTO[];
  selectedId: string;
  onSelect: (accountId: string | "all") => void;
  theme: ThemePalette;
  t: Translations;
}

export function AccountFilterChips({
  accounts,
  selectedId,
  onSelect,
  theme,
  t,
}: AccountFilterChipsProps) {
  const active = accounts.filter((a) => !a.is_archived);
  if (active.length === 0) return null;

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
