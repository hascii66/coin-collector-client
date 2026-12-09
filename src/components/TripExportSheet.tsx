import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { useDatePicker } from "../hooks/useDatePicker";
import type { TripExportViewModel } from "../hooks/useTripExport";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";
import { BottomSheet } from "./BottomSheet";
import { AppButton, AppChip } from "./common";
import { DatePickerField } from "./DatePickerField";

interface TripExportSheetProps {
  visible: boolean;
  tripName: string;
  vm: TripExportViewModel;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
}

export function TripExportSheet({
  visible,
  tripName,
  vm,
  theme,
  t,
  onClose,
}: TripExportSheetProps) {
  const fromPicker = useDatePicker(vm.fromDate, vm.setFromDate);
  const toPicker = useDatePicker(vm.toDate, vm.setToDate);

  return (
    <BottomSheet
      visible={visible}
      title={t.exportTrip}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onClose}
      footer={
        <AppButton
          label={vm.busy ? t.exporting : t.exportTrip}
          icon="download"
          variant="primary"
          loading={vm.busy}
          disabled={vm.busy}
          fullWidth
          theme={theme}
          onPress={() => void vm.runExport()}
        />
      }
    >
      <View style={styles.body}>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {tripName}
        </Text>

        <View style={styles.chipRow}>
          <AppChip
            label={t.exportAsCsv}
            active={vm.format === "csv"}
            disabled={vm.busy}
            theme={theme}
            onPress={() => {
              vm.clearFeedback();
              vm.setFormat("csv");
            }}
          />
          <AppChip
            label={t.exportAsJson}
            active={vm.format === "json"}
            disabled={vm.busy}
            theme={theme}
            onPress={() => {
              vm.clearFeedback();
              vm.setFormat("json");
            }}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t.dateRange}
          </Text>
          <View style={styles.chipRow}>
            <AppChip
              label={t.allDates}
              active={!vm.useDateRange}
              disabled={vm.busy}
              theme={theme}
              onPress={() => {
                vm.clearFeedback();
                vm.setUseDateRange(false);
              }}
            />
            <AppChip
              label={t.dateRange}
              active={vm.useDateRange}
              disabled={vm.busy}
              theme={theme}
              onPress={() => {
                vm.clearFeedback();
                vm.setUseDateRange(true);
              }}
            />
          </View>
        </View>

        {vm.useDateRange && (
          <View style={styles.dateFields}>
            <DatePickerField
              label={t.searchFromLabel}
              todayLabel={t.today}
              yesterdayLabel={t.yesterday}
              picker={fromPicker}
              theme={theme}
              allowFuture
              showQuickChips={false}
            />
            <DatePickerField
              label={t.searchToLabel}
              todayLabel={t.today}
              yesterdayLabel={t.yesterday}
              picker={toPicker}
              theme={theme}
              allowFuture
              showQuickChips={false}
            />
          </View>
        )}

        {vm.error && (
          <View
            style={[
              styles.toast,
              {
                backgroundColor: theme.expenseSoft,
                borderColor: theme.expense,
              },
            ]}
          >
            <Feather name="alert-circle" size={16} color={theme.expense} />
            <Text style={[styles.toastText, { color: theme.expense }]}>
              {vm.error}
            </Text>
          </View>
        )}

        {vm.successMessage && (
          <View
            style={[
              styles.toast,
              {
                backgroundColor: theme.incomeSoft,
                borderColor: theme.income,
              },
            ]}
          >
            <Feather name="check-circle" size={16} color={theme.income} />
            <Text style={[styles.toastText, { color: theme.income }]}>
              {vm.successMessage}
            </Text>
          </View>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  subtitle: { fontSize: 13, fontWeight: "600" },
  section: { gap: 8 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  dateFields: { gap: 12 },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  toastText: { fontSize: 13, fontWeight: "600", flex: 1 },
});
