import React, { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import type { ImportViewModel } from "../hooks/useImport";
import type { AccountDTO } from "../types/account";
import type { AppLanguage } from "../types/settings";
import { formatCurrency } from "../utils/format";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";
import { BottomSheet } from "./BottomSheet";
import { AppButton, AppCard, AppChip } from "./common";

interface ImportSheetProps {
  visible: boolean;
  mode: "personal" | "trip";
  tripName?: string;
  vm: ImportViewModel;
  accounts?: AccountDTO[];
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
}

export function ImportSheet({
  visible,
  mode,
  tripName,
  vm,
  accounts = [],
  lang,
  theme,
  t,
  onClose,
}: ImportSheetProps) {
  const [failedExpanded, setFailedExpanded] = useState(false);

  const activeAccounts = useMemo(
    () => accounts.filter((a) => !a.is_archived),
    [accounts],
  );
  const singleAccount = activeAccounts.length <= 1;

  const title =
    mode === "trip"
      ? tripName
        ? `${t.importTripTransactions} · ${tripName}`
        : t.importTripTransactions
      : t.importTransactions;

  const canPreview = Boolean(vm.file && vm.online && !vm.loading);
  const canCommit = Boolean(
    vm.file &&
      vm.preview &&
      vm.preview.valid_rows > 0 &&
      vm.online &&
      !vm.loading,
  );

  const invalidRows = vm.preview?.invalid_rows ?? [];
  const sampleRows = vm.preview?.sample ?? [];
  const failedRows = vm.result?.failed ?? [];

  return (
    <BottomSheet
      visible={visible}
      title={title}
      closeLabel={t.close}
      theme={theme}
      onClose={onClose}
      footer={
        <View style={styles.footerRow}>
          <AppButton
            label={t.cancel}
            variant="outline"
            disabled={vm.loading}
            theme={theme}
            onPress={onClose}
            style={styles.footerBtn}
          />
          <AppButton
            label={t.previewLabel}
            icon="eye"
            variant="soft"
            disabled={!canPreview}
            loading={vm.loading && !vm.preview}
            theme={theme}
            onPress={() => void vm.runPreview()}
            style={styles.footerBtn}
          />
          <AppButton
            label={vm.loading && vm.preview ? t.importingLabel : t.importAction}
            icon="upload"
            variant="primary"
            disabled={!canCommit}
            loading={vm.loading && Boolean(vm.preview)}
            theme={theme}
            onPress={() => void vm.runCommit()}
            style={styles.footerBtn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        {!vm.online && (
          <View
            style={[styles.banner, { backgroundColor: theme.expenseSoft }]}
          >
            <Feather name="wifi-off" size={15} color={theme.expense} />
            <Text style={[styles.bannerText, { color: theme.expense }]}>
              {t.importRequiresConnection}
            </Text>
          </View>
        )}

        <View style={styles.fieldGroup}>
          <AppButton
            label={vm.file ? vm.file.name : t.chooseFile}
            icon="file"
            variant="outline"
            fullWidth
            disabled={vm.loading}
            theme={theme}
            onPress={() => void vm.pickFile()}
          />
          <View style={styles.templateRow}>
            <AppButton
              label={t.downloadCSVTemplate}
              icon="download"
              variant="ghost"
              size="sm"
              disabled={!vm.online || vm.loading}
              theme={theme}
              onPress={() => void vm.downloadTemplate("csv")}
            />
            <AppButton
              label={t.downloadJSONTemplate}
              icon="download"
              variant="ghost"
              size="sm"
              disabled={!vm.online || vm.loading}
              theme={theme}
              onPress={() => void vm.downloadTemplate("json")}
            />
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t.importFormatLabel}
          </Text>
          <View style={styles.chips}>
            <AppChip
              label={t.formatCsv}
              active={vm.format === "csv"}
              theme={theme}
              onPress={() => vm.setFormat("csv")}
            />
            <AppChip
              label={t.formatJson}
              active={vm.format === "json"}
              theme={theme}
              onPress={() => vm.setFormat("json")}
            />
          </View>
        </View>

        {mode === "personal" && activeAccounts.length > 0 && (
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              {t.importTargetAccount}
            </Text>
            <View style={styles.chips}>
              {activeAccounts.map((acc) => (
                <AppChip
                  key={acc.id}
                  label={`${acc.name} (${acc.currency})`}
                  active={vm.targetAccountId === acc.id}
                  disabled={singleAccount}
                  theme={theme}
                  onPress={() => vm.setTargetAccountId(acc.id)}
                />
              ))}
            </View>
          </View>
        )}

        <View style={styles.chips}>
          <AppChip
            label={t.autoCreateMissingCategories}
            active={vm.autoCreateCategories}
            theme={theme}
            onPress={() =>
              vm.setAutoCreateCategories(!vm.autoCreateCategories)
            }
          />
        </View>

        {vm.error && (
          <View
            style={[styles.banner, { backgroundColor: theme.expenseSoft }]}
          >
            <Feather name="alert-circle" size={15} color={theme.expense} />
            <Text style={[styles.bannerText, { color: theme.expense }]}>
              {vm.error}
            </Text>
          </View>
        )}

        {vm.preview && !vm.result && (
          <AppCard padded theme={theme} style={styles.summaryCard}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              {t.dryRunLabel}
            </Text>
            <View style={styles.statsGrid}>
              <Text style={[styles.statItem, { color: theme.textSecondary }]}>
                {t.totalRowsLabel}: {vm.preview.total_rows}
              </Text>
              <Text style={[styles.statItem, { color: theme.income }]}>
                {t.validRowsLabel}: {vm.preview.valid_rows}
              </Text>
              <Text style={[styles.statItem, { color: theme.textMuted }]}>
                {t.duplicatesLabel}: {vm.preview.duplicate_rows}
              </Text>
              <Text
                style={[
                  styles.statItem,
                  {
                    color:
                      invalidRows.length > 0 ? theme.expense : theme.textMuted,
                  },
                ]}
              >
                {t.invalidRowsLabel}: {invalidRows.length}
              </Text>
            </View>

            {vm.preview.valid_rows === 0 && (
              <Text style={[styles.hintText, { color: theme.textMuted }]}>
                {t.nothingToImport}
              </Text>
            )}

            {sampleRows.length > 0 && (
              <View style={styles.listSection}>
                {sampleRows.slice(0, 5).map((s) => (
                  <View
                    key={`${s.row}-${s.date}-${s.base_amount}`}
                    style={[
                      styles.sampleRow,
                      { borderColor: theme.border },
                    ]}
                  >
                    <View style={styles.sampleLeft}>
                      <Text
                        numberOfLines={1}
                        style={[styles.sampleCat, { color: theme.text }]}
                      >
                        {s.category_name} · {s.date}
                      </Text>
                      {s.note ? (
                        <Text
                          numberOfLines={1}
                          style={[styles.sampleNote, { color: theme.textMuted }]}
                        >
                          {s.note}
                        </Text>
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.sampleAmt,
                        {
                          color:
                            s.type === "income" ? theme.income : theme.expense,
                          fontVariant: ["tabular-nums"],
                        },
                      ]}
                    >
                      {s.type === "income" ? "+" : "-"}
                      {formatCurrency(s.original_amount, s.currency, lang)}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {invalidRows.length > 0 && (
              <View style={styles.listSection}>
                {invalidRows.map((inv) => (
                  <Text
                    key={`${inv.row}-${inv.reason}`}
                    style={[styles.errRowText, { color: theme.expense }]}
                  >
                    {t.rowTemplate.replace("{n}", String(inv.row))}:{" "}
                    {inv.reason}
                  </Text>
                ))}
              </View>
            )}
          </AppCard>
        )}

        {vm.result && (
          <AppCard padded theme={theme} style={styles.summaryCard}>
            <Text style={[styles.cardTitle, { color: theme.income }]}>
              {t.importComplete}
            </Text>
            <View style={styles.statsGrid}>
              <Text style={[styles.statItem, { color: theme.income }]}>
                {t.createdLabel}: {vm.result.created}
              </Text>
              <Text style={[styles.statItem, { color: theme.textSecondary }]}>
                {t.skippedDuplicatesLabel}: {vm.result.skipped_duplicates}
              </Text>
              <Text
                style={[
                  styles.statItem,
                  {
                    color:
                      failedRows.length > 0 ? theme.expense : theme.textMuted,
                  },
                ]}
              >
                {t.failedLabel}: {failedRows.length}
              </Text>
            </View>

            {failedRows.length > 0 && (
              <View style={styles.listSection}>
                <AppButton
                  label={
                    failedExpanded
                      ? t.hideDetails
                      : t.someRowsFailedExpand
                  }
                  icon={failedExpanded ? "chevron-up" : "chevron-down"}
                  variant="dangerSoft"
                  size="sm"
                  theme={theme}
                  onPress={() => setFailedExpanded((v) => !v)}
                />
                {failedExpanded &&
                  failedRows.map((f) => (
                    <Text
                      key={`${f.row}-${f.reason}`}
                      style={[styles.errRowText, { color: theme.expense }]}
                    >
                      {t.rowTemplate.replace("{n}", String(f.row))}: {f.reason}
                    </Text>
                  ))}
              </View>
            )}
          </AppCard>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  fieldGroup: { gap: 8 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  templateRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  footerRow: { flexDirection: "row", gap: 8 },
  footerBtn: { flex: 1 },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
  },
  bannerText: { fontSize: 13, fontWeight: "600", flex: 1 },
  summaryCard: { gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: "800" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  statItem: { fontSize: 13, fontWeight: "700" },
  hintText: { fontSize: 13, fontWeight: "600" },
  listSection: { gap: 6 },
  sampleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    paddingTop: 6,
    gap: 8,
  },
  sampleLeft: { flex: 1, gap: 2 },
  sampleCat: { fontSize: 13, fontWeight: "700" },
  sampleNote: { fontSize: 11, fontWeight: "500" },
  sampleAmt: { fontSize: 13, fontWeight: "700" },
  errRowText: { fontSize: 12, fontWeight: "600" },
});
