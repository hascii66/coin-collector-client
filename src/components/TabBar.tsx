import React from "react";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { QuickFxIcon } from "./QuickFxIcon";
import { AppButton } from "./common";
import type { Translations } from "../utils/i18n";
import { pressFeedback, type ThemePalette } from "../utils/theme";

const APP_ICON = require("../../assets/icon.png");

export type AppTab =
  | "transactions"
  | "search"
  | "trips"
  | "accounts"
  | "budgets"
  | "categories"
  | "reports"
  | "settings";

/** Returns true when a mobile route is a pushed sub-page that should render full-screen without the root navbar/bottom tab bar. */
export function isMobileSubPageRoute(
  tab: AppTab,
  selectedTripId: string | null,
  showAccounts: boolean,
  showRecurring: boolean,
): boolean {
  return (
    (tab === "trips" && Boolean(selectedTripId)) ||
    (tab === "settings" && (showAccounts || showRecurring)) ||
    tab === "categories" ||
    tab === "budgets" ||
    tab === "accounts" ||
    tab === "search"
  );
}

interface NavigationShellProps {
  active: AppTab;
  onSelect: (tab: AppTab) => void;
  onQuickAdd: () => void;
  isDesktop: boolean;
  theme: ThemePalette;
  t: Translations;
  userEmail: string;
  currency: string;
  firstDayOfMonth: number;
  onOpenQuickFx?: () => void;
}

export function NavigationShell({
  active,
  onSelect,
  onQuickAdd,
  isDesktop,
  theme,
  t,
  userEmail,
  currency,
  firstDayOfMonth,
  onOpenQuickFx,
}: NavigationShellProps) {
  const navItems: {
    key: AppTab;
    label: string;
    icon: React.ComponentProps<typeof Feather>["name"];
  }[] = [
    { key: "transactions", label: t.navLedger, icon: "list" },
    { key: "search", label: t.navSearch, icon: "search" },
    { key: "trips", label: t.navTrips, icon: "map" },
    { key: "accounts", label: t.accounts, icon: "credit-card" },
    { key: "budgets", label: t.navBudgets, icon: "pie-chart" },
    { key: "reports", label: t.navReports, icon: "bar-chart-2" },
    { key: "categories", label: t.navCategories, icon: "tag" },
    { key: "settings", label: t.navSettings, icon: "sliders" },
  ];

  if (isDesktop) {
    return (
      <View
        style={[
          styles.sidebar,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View>
          <View style={styles.brandBlock}>
            <Image source={APP_ICON} style={styles.brandIcon} />
            <View style={styles.brandTextWrap}>
              <Text style={[styles.brandTitle, { color: theme.text }]}>
                {t.appName}
              </Text>
              <Text style={[styles.brandSub, { color: theme.textMuted }]}>
                {t.tagline}
              </Text>
            </View>
            {onOpenQuickFx ? (
              <AppButton
                label=""
                iconNode={<QuickFxIcon size={16} color={theme.text} />}
                variant="outline"
                size="sm"
                theme={theme}
                accessibilityLabel={t.quickFx}
                onPress={onOpenQuickFx}
                style={styles.quickFxBtn}
              />
            ) : null}
          </View>

          <AppButton
            label={t.addTransaction}
            icon="plus"
            variant="lucky"
            size="lg"
            fullWidth
            theme={theme}
            onPress={onQuickAdd}
            style={styles.desktopAddBtn}
          />

          <View style={styles.navList}>
            {navItems.map((item) => {
              const isActive = active === item.key;
              return (
                <Pressable
                  key={item.key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                  onPress={() => onSelect(item.key)}
                  style={({ pressed }) => [
                    styles.desktopNavItem,
                    isActive && { backgroundColor: theme.actionSoft },
                    pressed && !isActive && { backgroundColor: theme.surface },
                    pressFeedback(pressed),
                  ]}
                >
                  <Feather
                    name={item.icon}
                    size={18}
                    color={isActive ? theme.actionInk : theme.textSecondary}
                  />
                  <Text
                    style={[
                      styles.desktopNavText,
                      {
                        color: isActive ? theme.actionInk : theme.textSecondary,
                      },
                      isActive && styles.desktopNavTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.sidebarFooter, { borderColor: theme.border }]}>
          <Text style={[styles.footerMeta, { color: theme.textMuted }]}>
            {currency} · {t.dayPrefix} {firstDayOfMonth}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.footerEmail, { color: theme.textSecondary }]}
          >
            {userEmail}
          </Text>
        </View>
      </View>
    );
  }

  // Mobile bottom bar keeps 4 destinations flanking center + FAB (Search is in top bar; Accounts, Budgets & Categories under Settings).
  const byKey = (k: AppTab) => navItems.find((item) => item.key === k)!;
  const leftTabs = [byKey("transactions"), byKey("trips")];
  const rightTabs = [byKey("reports"), byKey("settings")];

  return (
    <View
      style={[
        styles.bottomBar,
        Platform.OS === "web" &&
          ({
            paddingBottom: "max(10px, env(safe-area-inset-bottom))",
          } as object),
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      {leftTabs.map((item) => {
        const isActive = active === item.key;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => onSelect(item.key)}
            style={({ pressed }) => [styles.mobileTab, pressFeedback(pressed)]}
          >
            <Feather
              name={item.icon}
              size={20}
              color={isActive ? theme.actionInk : theme.textMuted}
            />
            <Text
              numberOfLines={1}
              style={[
                styles.mobileTabText,
                { color: isActive ? theme.actionInk : theme.textMuted },
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}

      <View style={styles.fabSlot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.addTransaction}
          onPress={onQuickAdd}
          style={({ pressed }) => [
            styles.fab,
            {
              backgroundColor: theme.lucky,
              shadowColor: "#000000",
            },
            pressFeedback(pressed),
          ]}
        >
          <Feather name="plus" size={24} color={theme.luckyText} />
        </Pressable>
      </View>

      {rightTabs.map((item) => {
        const isActive = active === item.key;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => onSelect(item.key)}
            style={({ pressed }) => [styles.mobileTab, pressFeedback(pressed)]}
          >
            <Feather
              name={item.icon}
              size={20}
              color={isActive ? theme.actionInk : theme.textMuted}
            />
            <Text
              numberOfLines={1}
              style={[
                styles.mobileTabText,
                { color: isActive ? theme.actionInk : theme.textMuted },
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 248,
    borderRightWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 22,
    justifyContent: "space-between",
  },
  brandBlock: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 6,
    marginBottom: 20,
  },
  brandIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  brandTextWrap: { flex: 1, minWidth: 0 },
  quickFxBtn: { paddingHorizontal: 8, paddingVertical: 8 },
  brandTitle: { fontSize: 18, fontWeight: "800", letterSpacing: -0.3 },
  brandSub: { fontSize: 11, marginTop: 1 },
  desktopAddBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    marginBottom: 18,
  },
  desktopAddText: { fontSize: 14, fontWeight: "700" },
  navList: { gap: 4 },
  desktopNavItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    minHeight: 46,
  },
  desktopNavText: { fontSize: 14, fontWeight: "600" },
  desktopNavTextActive: { fontWeight: "700" },
  sidebarFooter: {
    borderTopWidth: 1,
    paddingTop: 14,
    paddingHorizontal: 6,
    gap: 3,
  },
  footerMeta: { fontSize: 12, fontWeight: "600" },
  footerEmail: { fontSize: 12 },

  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 10,
    minHeight: 68,
    flexShrink: 0,
  },
  mobileTab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    gap: 3,
  },
  mobileTabText: { fontSize: 11, fontWeight: "600" },
  fabSlot: {
    width: 66,
    alignItems: "center",
    justifyContent: "center",
  },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -22,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 6,
  },
});
