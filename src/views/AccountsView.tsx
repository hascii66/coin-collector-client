import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { AccountDetailView } from "./AccountDetailView";
import { AccountFormSheet, kindLabel } from "../components/AccountFormSheet";
import { AppButton, AppCard } from "../components/common";
import { SkeletonRows } from "../components/SkeletonRows";
import {
  sortAccountsDefaultFirst,
  type AccountsViewModel,
} from "../hooks/useAccounts";
import type { AccountDTO, AccountKind } from "../types/account";
import type { CategoryDTO } from "../types/category";
import type { AppLanguage } from "../types/settings";
import { categoryTintPair } from "../utils/categoryColors";
import { formatCurrency } from "../utils/format";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

interface AccountsViewProps {
  vm: AccountsViewModel;
  categories?: CategoryDTO[];
  currency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  isDesktop: boolean;
  onBack?: () => void;
}

function accountKindIcon(
  kind: AccountKind,
): React.ComponentProps<typeof Feather>["name"] {
  switch (kind) {
    case "cash":
      return "dollar-sign";
    case "bank":
      return "briefcase";
    case "credit_card":
      return "credit-card";
    case "ewallet":
      return "smartphone";
    default:
      return "layers";
  }
}

export function AccountsView({
  vm,
  categories = [],
  currency,
  lang,
  theme,
  t,
  isDesktop,
  onBack,
}: AccountsViewProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<AccountDTO | null>(null);
  const [detailAccountId, setDetailAccountId] = useState<string | null>(null);
  const [archivedExpanded, setArchivedExpanded] = useState(false);
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);

  if (detailAccountId) {
    return (
      <AccountDetailView
        accountId={detailAccountId}
        baseCurrency={currency}
        categories={categories}
        lang={lang}
        theme={theme}
        t={t}
        isDesktop={isDesktop}
        onBack={() => {
          setDetailAccountId(null);
          void vm.refresh();
        }}
      />
    );
  }

  const activeAccounts = sortAccountsDefaultFirst(vm.accounts);
  const archivedAccounts = vm.archivedAccounts;

  const openCreate = () => {
    vm.clearError();
    setEditing(null);
    setSheetOpen(true);
  };

  const openEdit = (acc: AccountDTO) => {
    vm.clearError();
    setEditing(acc);
    setSheetOpen(true);
  };

  const renderAccountCard = (acc: AccountDTO) => {
    const hex = acc.color || "#1B7A82";
    const tint = categoryTintPair(hex, theme.mode);
    const archivable = vm.canArchive(acc);
    const isConfirming = confirmArchiveId === acc.id;
    const accCur = acc.currency || currency;
    const nativeBal = acc.balance_native ?? acc.balance;
    const baseBal = acc.balance_base ?? acc.balance;
    const isForeign = accCur !== currency;

    return (
      <AppCard key={acc.id} padded theme={theme} style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.leftInfo}>
            <View style={[styles.iconWell, { backgroundColor: tint.bg }]}>
              <Feather
                name={accountKindIcon(acc.kind)}
                size={18}
                color={tint.fg}
              />
            </View>
            <View style={styles.nameBlock}>
              <View style={styles.badgeRow}>
                <Text
                  style={[styles.accName, { color: theme.text }]}
                  numberOfLines={1}
                >
                  {acc.name}
                </Text>
                {acc.is_default && !acc.is_archived && (
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: theme.actionSoft },
                    ]}
                  >
                    <Text
                      style={[styles.badgeText, { color: theme.actionInk }]}
                    >
                      {t.defaultBadge}
                    </Text>
                  </View>
                )}
                {acc.is_archived && (
                  <View
                    style={[styles.badge, { backgroundColor: theme.surface }]}
                  >
                    <Text
                      style={[styles.badgeText, { color: theme.textMuted }]}
                    >
                      {t.archivedBadge}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                {kindLabel(acc.kind, t)} · {acc.currency || currency}
              </Text>
            </View>
          </View>

          <View style={styles.balanceBlock}>
            <Text
              style={[
                styles.balanceVal,
                {
                  color: nativeBal < 0 ? theme.expense : theme.text,
                  fontVariant: ["tabular-nums"],
                },
              ]}
            >
              {formatCurrency(nativeBal, accCur, lang)}
            </Text>
            {isForeign && (
              <Text
                style={[
                  styles.openingSub,
                  {
                    color: theme.textSecondary,
                    fontVariant: ["tabular-nums"],
                  },
                ]}
              >
                ≈ {formatCurrency(baseBal, currency, lang)}
              </Text>
            )}
            <Text
              style={[
                styles.openingSub,
                {
                  color: theme.textMuted,
                  fontVariant: ["tabular-nums"],
                },
              ]}
            >
              {t.openingBalance}:{" "}
              {formatCurrency(acc.opening_balance, accCur, lang)}
            </Text>
          </View>
          <AppButton
            label=""
            icon="chevron-right"
            variant="ghost"
            size="sm"
            accessibilityLabel={acc.name}
            theme={theme}
            onPress={() => setDetailAccountId(acc.id)}
          />
        </View>

        {!acc.is_archived && (
          <View style={styles.actionsWrap}>
            <AppButton
              label={t.edit}
              icon="edit-2"
              variant="soft"
              size="sm"
              theme={theme}
              onPress={() => openEdit(acc)}
            />
            {!acc.is_default && (
              <AppButton
                label={t.setAsDefault}
                icon="check-circle"
                variant="soft"
                size="sm"
                theme={theme}
                onPress={() => void vm.setDefaultAccount(acc.id)}
              />
            )}
            {isConfirming ? (
              <View style={styles.confirmRow}>
                <Text style={[styles.confirmText, { color: theme.expense }]}>
                  {t.confirmArchiveAccount}
                </Text>
                <AppButton
                  label={t.cancel}
                  variant="outline"
                  size="sm"
                  theme={theme}
                  onPress={() => setConfirmArchiveId(null)}
                />
                <AppButton
                  label={t.archiveAction}
                  variant="danger"
                  size="sm"
                  theme={theme}
                  onPress={async () => {
                    await vm.archiveAccount(acc.id);
                    setConfirmArchiveId(null);
                  }}
                />
              </View>
            ) : (
              <AppButton
                label={t.archiveAction}
                icon="archive"
                variant="dangerSoft"
                size="sm"
                disabled={!archivable}
                theme={theme}
                onPress={() => setConfirmArchiveId(acc.id)}
              />
            )}
          </View>
        )}

        {!acc.is_archived && !archivable && (
          <Text style={[styles.hintText, { color: theme.textMuted }]}>
            {t.requiresAnotherDefaultAccount}
          </Text>
        )}
      </AppCard>
    );
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        isDesktop && styles.contentDesktop,
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          {!isDesktop && onBack && (
            <AppButton
              label=""
              icon="arrow-left"
              variant="outline"
              size="sm"
              theme={theme}
              onPress={onBack}
            />
          )}
          <Text style={[styles.title, { color: theme.text }]}>
            {t.accounts}
          </Text>
        </View>
        <AppButton
          label={t.addAccount}
          icon="plus"
          variant="primary"
          size="md"
          theme={theme}
          onPress={openCreate}
        />
      </View>

      {vm.showDefaultAccountToast && (
        <View
          style={[styles.infoBanner, { backgroundColor: theme.actionSoft }]}
        >
          <Feather name="info" size={16} color={theme.actionInk} />
          <Text style={[styles.errorText, { color: theme.actionInk }]}>
            {t.backfilledDefaultAccountToast}
          </Text>
          <AppButton
            label=""
            icon="x"
            variant="ghost"
            size="sm"
            theme={theme}
            onPress={vm.dismissDefaultAccountToast}
          />
        </View>
      )}

      {vm.error && (
        <View
          style={[styles.errorBanner, { backgroundColor: theme.expenseSoft }]}
        >
          <Feather name="alert-circle" size={16} color={theme.expense} />
          <Text style={[styles.errorText, { color: theme.expense }]}>
            {vm.error}
          </Text>
        </View>
      )}

      {vm.loading && activeAccounts.length === 0 && archivedAccounts.length === 0 ? (
        <SkeletonRows count={3} theme={theme} />
      ) : activeAccounts.length === 0 && archivedAccounts.length === 0 ? (
        <AppCard padded theme={theme} style={styles.emptyCard}>
          <View
            style={[styles.emptyIcon, { backgroundColor: theme.actionSoft }]}
          >
            <Feather name="credit-card" size={24} color={theme.actionInk} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            {t.emptyAccountsTitle}
          </Text>
          <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
            {t.emptyAccountsBody}
          </Text>
          <AppButton
            label={t.addAccount}
            icon="plus"
            variant="primary"
            theme={theme}
            onPress={openCreate}
          />
        </AppCard>
      ) : (
        <View style={styles.list}>
          {activeAccounts.map(renderAccountCard)}

          {archivedAccounts.length > 0 && (
            <View style={styles.archivedSection}>
              <AppButton
                label={`${t.archivedSection} (${archivedAccounts.length})`}
                icon={archivedExpanded ? "chevron-down" : "chevron-right"}
                variant="ghost"
                size="sm"
                theme={theme}
                onPress={() => setArchivedExpanded((v) => !v)}
              />
              {archivedExpanded && (
                <View style={styles.list}>
                  {archivedAccounts.map(renderAccountCard)}
                </View>
              )}
            </View>
          )}
        </View>
      )}

      <AccountFormSheet
        visible={sheetOpen}
        editing={editing}
        baseCurrency={vm.defaultAccount?.currency || currency}
        submitError={vm.error}
        theme={theme}
        t={t}
        onClose={() => setSheetOpen(false)}
        onSubmit={(input) =>
          editing ? vm.editAccount(editing.id, input) : vm.addAccount(input)
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, gap: 14 },
  contentDesktop: {
    maxWidth: 860,
    width: "100%",
    alignSelf: "center",
    padding: 24,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  archivedSection: { marginTop: 8, gap: 10, width: "100%" },
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  errorText: { fontSize: 13, fontWeight: "600", flex: 1 },
  emptyCard: { alignItems: "center", gap: 10, paddingVertical: 28 },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 17, fontWeight: "700" },
  emptyBody: { fontSize: 13, textAlign: "center", maxWidth: 280 },
  list: { gap: 12 },
  card: { gap: 10 },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  leftInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  iconWell: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  nameBlock: { flex: 1, minWidth: 0, gap: 2 },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  accName: { fontSize: 16, fontWeight: "700" },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: "700" },
  metaText: { fontSize: 12, fontWeight: "500" },
  balanceBlock: { alignItems: "flex-end", gap: 2 },
  balanceVal: { fontSize: 16, fontWeight: "800" },
  openingSub: { fontSize: 11 },
  actionsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  confirmRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  confirmText: { fontSize: 12, fontWeight: "700" },
  hintText: { fontSize: 12, fontStyle: "italic" },
});
