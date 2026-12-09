import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import type { DatePickerViewModel } from "../hooks/useDatePicker";
import type { ThemePalette } from "../utils/theme";

interface DatePickerFieldProps {
  label: string;
  todayLabel: string;
  yesterdayLabel: string;
  doneLabel?: string;
  picker: DatePickerViewModel;
  theme: ThemePalette;
  allowFuture?: boolean;
  showQuickChips?: boolean;
  placeholder?: string;
}

export function DatePickerField({
  label,
  todayLabel,
  yesterdayLabel,
  doneLabel = "Done",
  picker,
  theme,
  allowFuture = false,
  showQuickChips = true,
  placeholder,
}: DatePickerFieldProps) {
  const maxDate = allowFuture ? undefined : picker.todayISO;

  // Lazy-require native module only on iOS/Android so Expo Web never bundles native picker code.
  const NativePicker =
    Platform.OS !== "web"
      ? (require("@react-native-community/datetimepicker")
          .default as React.ComponentType<{
          value: Date;
          mode: "date";
          display?: "default" | "spinner" | "inline" | "calendar";
          maximumDate?: Date;
          onChange: (event: { type: string }, selected?: Date) => void;
          themeVariant?: "light" | "dark";
        }>)
      : null;

  return (
    <View style={styles.group}>
      <View style={styles.header}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          {label}
        </Text>
        {showQuickChips && (
          <View style={styles.quickRow}>
            {[
              {
                text: todayLabel,
                iso: picker.todayISO,
                onPress: picker.selectToday,
              },
              {
                text: yesterdayLabel,
                iso: picker.yesterdayISO,
                onPress: picker.selectYesterday,
              },
            ].map((chip) => {
              const active = picker.value === chip.iso;
              return (
                <Pressable
                  key={chip.text}
                  onPress={chip.onPress}
                  style={[
                    styles.quickChip,
                    {
                      backgroundColor: active
                        ? theme.actionSoft
                        : theme.surface,
                      borderColor: active ? theme.actionInk : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.quickText,
                      { color: active ? theme.actionInk : theme.textSecondary },
                    ]}
                  >
                    {chip.text}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      {Platform.OS === "web" ? (
        <View
          style={[
            styles.webWrap,
            { backgroundColor: theme.ground, borderColor: theme.border },
          ]}
        >
          {React.createElement("input", {
            type: "date",
            value: picker.value,
            max: maxDate,
            onChange: (e: { target: { value: string } }) =>
              picker.setFromISO(e.target.value),
            style: {
              flex: 1,
              border: "none",
              outline: "none",
              backgroundColor: "transparent",
              color: theme.text,
              fontSize: 15,
              fontFamily: "inherit",
              colorScheme: theme.mode,
              padding: "10px 4px",
              width: "100%",
            },
          })}
        </View>
      ) : (
        <>
          <Pressable
            accessibilityRole="button"
            onPress={picker.openPicker}
            style={[
              styles.nativeTrigger,
              { backgroundColor: theme.ground, borderColor: theme.border },
            ]}
          >
            <View style={styles.nativeLeft}>
              <Feather name="calendar" size={16} color={theme.actionInk} />
              <Text
                style={[
                  styles.nativeValue,
                  {
                    color: picker.value ? theme.text : theme.textMuted,
                    fontVariant: ["tabular-nums"],
                  },
                ]}
              >
                {picker.value || placeholder || "YYYY-MM-DD"}
              </Text>
            </View>
            <Feather name="chevron-down" size={16} color={theme.textMuted} />
          </Pressable>

          {picker.open && NativePicker && (
            <View
              style={[
                styles.nativePickerBox,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <NativePicker
                value={picker.dateObject}
                mode="date"
                display={Platform.OS === "ios" ? "inline" : "default"}
                maximumDate={allowFuture ? undefined : new Date()}
                themeVariant={theme.mode}
                onChange={(event, selected) => {
                  if (Platform.OS === "android") picker.closePicker();
                  if (event.type !== "dismissed" && selected) {
                    picker.setFromDate(selected);
                  }
                }}
              />
              {Platform.OS === "ios" && (
                <Pressable style={styles.doneBtn} onPress={picker.closePicker}>
                  <Text style={[styles.doneText, { color: theme.actionInk }]}>
                    {doneLabel}
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: { fontSize: 13, fontWeight: "600" },
  quickRow: { flexDirection: "row", gap: 6 },
  quickChip: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  quickText: { fontSize: 12, fontWeight: "600" },
  webWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  nativeTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 46,
  },
  nativeLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  nativeValue: { fontSize: 15, fontWeight: "600" },
  nativePickerBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 8,
    marginTop: 4,
  },
  doneBtn: { alignSelf: "flex-end", paddingHorizontal: 12, paddingVertical: 6 },
  doneText: { fontSize: 14, fontWeight: "700" },
});
