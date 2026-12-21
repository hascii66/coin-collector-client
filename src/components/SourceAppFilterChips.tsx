import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import type { SourceAppFilterValue } from "../hooks/useSourceAppFilter";
import { formatSourceAppLabel, type SourceApp } from "../types/slip";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";
import { AppChip } from "./common";

const SOURCE_APP_OPTIONS: SourceApp[] = [
  "grab",
  "lineman",
  "foodpanda",
  "shopee",
  "lazada",
  "other",
];

interface SourceAppFilterChipsProps {
  selectedApp: SourceAppFilterValue;
  onSelect: (app: SourceAppFilterValue) => void;
  theme: ThemePalette;
  t: Translations;
}

export function SourceAppFilterChips({
  selectedApp,
  onSelect,
  theme,
  t,
}: SourceAppFilterChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.strip}
      contentContainerStyle={styles.row}
    >
      <AppChip
        label={t.all}
        active={selectedApp === "all"}
        theme={theme}
        onPress={() => onSelect("all")}
      />
      {SOURCE_APP_OPTIONS.map((app) => (
        <AppChip
          key={app}
          label={formatSourceAppLabel(app)}
          active={selectedApp === app}
          theme={theme}
          onPress={() => onSelect(app)}
        />
      ))}
      {selectedApp !== "all" && (
        <AppChip
          label={t.totalsInAppTemplate.replace(
            "{app}",
            formatSourceAppLabel(selectedApp),
          )}
          active={false}
          disabled
          theme={theme}
          onPress={() => {}}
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
