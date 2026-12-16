import React from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import type { ThemePalette } from "../utils/theme";

interface BottomSheetProps {
  visible: boolean;
  title: string;
  closeLabel?: string;
  theme: ThemePalette;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function BottomSheet({
  visible,
  title,
  closeLabel,
  theme,
  onClose,
  footer,
  children,
}: BottomSheetProps) {
  const resolvedCloseLabel = closeLabel ?? title;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={[
          styles.wrapper,
          Platform.OS === "web" &&
            ({
              position: "fixed",
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              height: "100dvh",
            } as object),
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={resolvedCloseLabel}
          style={[styles.backdrop, { backgroundColor: theme.backdrop }]}
          onPress={onClose}
        />

        <View
          style={[
            styles.sheet,
            Platform.OS === "web" &&
              ({
                paddingBottom: "max(12px, env(safe-area-inset-bottom))",
              } as object),
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={styles.handleRow}>
            <View
              style={[styles.handle, { backgroundColor: theme.borderStrong }]}
            />
          </View>

          <View style={[styles.header, { borderColor: theme.border }]}>
            <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={resolvedCloseLabel}
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.surface }]}
            >
              <Feather name="x" size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.body}
          >
            {children}
          </ScrollView>

          {footer ? (
            <View style={[styles.footer, { borderColor: theme.border }]}>
              {footer}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    width: "100%",
    maxWidth: 560,
    maxHeight: "88%",
    alignSelf: "center",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingBottom: Platform.OS === "ios" ? 12 : 12,
  },
  handleRow: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 99,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 14,
  },
  footer: {
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
});
