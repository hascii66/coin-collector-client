import React, { useEffect, useRef } from "react";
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
  const sheetRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Move focus into the sheet on Web open only (never on parent re-renders) and trap Tab inside it.
  useEffect(() => {
    if (!visible || Platform.OS !== "web" || typeof document === "undefined") {
      return;
    }
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const node = sheetRef.current as unknown as HTMLElement | null;
    if (
      node &&
      typeof node.focus === "function" &&
      (!document.activeElement || !node.contains(document.activeElement))
    ) {
      node.focus({ preventScroll: true });
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (
        e.key !== "Tab" ||
        !node ||
        typeof node.querySelectorAll !== "function"
      ) {
        return;
      }
      const focusable = Array.from(
        node.querySelectorAll<HTMLElement>(
          'button:not([disabled]),[role="button"]:not([aria-disabled="true"]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (
        previouslyFocused &&
        previouslyFocused !== document.body &&
        typeof previouslyFocused.focus === "function"
      ) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [visible]);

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
          ref={sheetRef}
          accessibilityViewIsModal
          {...(Platform.OS === "web" ? ({ tabIndex: -1 } as object) : null)}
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
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: theme.text }]}
            >
              {title}
            </Text>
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
