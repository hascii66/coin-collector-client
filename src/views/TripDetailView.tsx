import React, { useCallback, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { BarChart } from "../components/BarChart";
import { AppButton, AppCard, AppChip } from "../components/common";
import { CreateTripSheet } from "../components/CreateTripSheet";
import { DatePickerField } from "../components/DatePickerField";
import { ImportSheet } from "../components/ImportSheet";
import { InviteMemberSheet } from "../components/InviteMemberSheet";
import { ScreenshotPreviewSheet } from "../components/ScreenshotPreviewSheet";
import { SkeletonRows } from "../components/SkeletonRows";
import { SlipCaptureSheet } from "../components/SlipCaptureSheet";
import { SlipConsentSheet } from "../components/SlipConsentSheet";
import { SlipPreviewSheet } from "../components/SlipPreviewSheet";
import { SlipPrivacyNoticeSheet } from "../components/SlipPrivacyNoticeSheet";
import { TransactionFormModal } from "../components/TransactionFormModal";
import { TransferOwnershipSheet } from "../components/TransferOwnershipSheet";
import { TripBudgetFormSheet } from "../components/TripBudgetFormSheet";
import { TripExportSheet } from "../components/TripExportSheet";
import { TripTransactionDetailSheet } from "../components/TripTransactionDetailSheet";
import { TripTransactionRow } from "../components/TripTransactionRow";
import { useDisplayCurrency } from "../hooks/useDisplayCurrency";
import { useSettleUp } from "../hooks/useSettleUp";
import { useTripBudgets } from "../hooks/useTripBudgets";
import { useDatePicker } from "../hooks/useDatePicker";
import { useTripDetail } from "../hooks/useTripDetail";
import { useImport } from "../hooks/useImport";
import { useSlipCapture } from "../hooks/useSlipCapture";
import { useTripExport } from "../hooks/useTripExport";
import { useTripMembers } from "../hooks/useTripMembers";
import { useTripOwnership } from "../hooks/useTripOwnership";
import { useTripTransactions } from "../hooks/useTripTransactions";
import { SUPPORTED_CURRENCIES, type AppLanguage } from "../types/settings";
import type { CategoryDTO, UpsertCategoryRequestDTO } from "../types/category";
import type { SlipTransactionDraft, SlipTripContext } from "../types/slip";
import type {
  TripBudget,
  TripTransaction,
  UpsertTripRequest,
  UpsertTripTransactionRequest,
} from "../types/trip";
import { formatCurrency } from "../utils/format";
import type { Translations } from "../utils/i18n";
import { pressFeedback, type ThemePalette } from "../utils/theme";

type TripTab =
  | "transactions"
  | "budgets"
  | "settle_up"
  | "members"
  | "settings";

interface TripDetailViewProps {
  tripId: string;
  currentUserId: string;
  categories: CategoryDTO[];
  defaultDisplayCurrency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  isDesktop: boolean;
  onBack: () => void;
  onTripChanged: () => void;
  onOpenQuickFx?: (from: string, to: string, amount?: number) => void;
  onCreateCategory?: (input: UpsertCategoryRequestDTO) => Promise<boolean>;
}

export function TripDetailView({
  tripId,
  currentUserId,
  categories,
  defaultDisplayCurrency,
  lang,
  theme,
  t,
  isDesktop,
  onBack,
  onTripChanged,
  onOpenQuickFx,
  onCreateCategory,
}: TripDetailViewProps) {
  const [activeTab, setActiveTab] = useState<TripTab>("transactions");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editTripOpen, setEditTripOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [budgetSheetOpen, setBudgetSheetOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<TripBudget | null>(null);
  const [confirmDeleteTrip, setConfirmDeleteTrip] = useState(false);
  const [txnModalOpen, setTxnModalOpen] = useState(false);
  const [editingTxn, setEditingTxn] = useState<TripTransaction | null>(null);
  const [slipDraft, setSlipDraft] = useState<SlipTransactionDraft | null>(null);
  const [selectedTxn, setSelectedTxn] = useState<TripTransaction | null>(null);
  const [showCurrencyMenu, setShowCurrencyMenu] = useState(false);

  const detailVm = useTripDetail(tripId, true);
  const budgetsRefreshRef = useRef<() => Promise<void>>(async () => {});
  const settleRefreshRef = useRef<() => Promise<void>>(async () => {});

  const handleMutated = useCallback(() => {
    void detailVm.refresh();
    void budgetsRefreshRef.current();
    void settleRefreshRef.current();
    onTripChanged();
  }, [detailVm.refresh, onTripChanged]);

  const txnsVm = useTripTransactions(tripId, true, handleMutated);
  const filterFromPicker = useDatePicker(txnsVm.from, txnsVm.setFrom);
  const filterToPicker = useDatePicker(txnsVm.to, txnsVm.setTo);
  const membersVm = useTripMembers(tripId, handleMutated);
  const ownershipVm = useTripOwnership(tripId, handleMutated);

  const trip = detailVm.detail;
  const isOwner = Boolean(trip && trip.owner_user_id === currentUserId);
  const slipTripContext: SlipTripContext | null = React.useMemo(() => {
    if (!trip) return null;
    const catNames: string[] = [];
    const seenCat = new Set<string>();
    for (const c of categories) {
      const name = c.name.trim();
      const key = name.toLowerCase();
      if (name && !seenCat.has(key)) {
        seenCat.add(key);
        catNames.push(name);
      }
    }
    const acceptedEmails = (trip.members || [])
      .filter((m) => m.status === "accepted" && !m.left_at && m.invited_email)
      .map((m) => String(m.invited_email).trim());
    return {
      tripId: trip.id,
      tripBaseCurrency: trip.base_currency,
      tripCategoryNames: catNames,
      acceptedMemberEmails: acceptedEmails,
    };
  }, [categories, trip]);
  const slipVm = useSlipCapture(t, {
    userId: currentUserId,
    tripContext: slipTripContext,
    categories,
    baseCurrency: trip?.base_currency,
    onImported: handleMutated,
    onFallbackToManual: () => {
      setEditingTxn(null);
      setSlipDraft(null);
      setTxnModalOpen(true);
    },
  });
  const exportVm = useTripExport(tripId, t, trip?.start_date);
  const importVm = useImport({ tripId }, t, {
    onSuccess: handleMutated,
  });
  const budgetsVm = useTripBudgets(
    tripId,
    isOwner,
    detailVm.isEnded,
    true,
    handleMutated,
  );
  const settleVm = useSettleUp(tripId, true);
  budgetsRefreshRef.current = budgetsVm.invalidateAndRefresh;
  settleRefreshRef.current = settleVm.invalidateAndRefresh;
  const displayVm = useDisplayCurrency(
    tripId,
    trip?.base_currency || "THB",
    defaultDisplayCurrency || trip?.base_currency || "THB",
  );

  const handleSaveTrip = async (input: UpsertTripRequest): Promise<boolean> => {
    const ok = await detailVm.updateTrip(input);
    if (ok) onTripChanged();
    return ok;
  };

  const handleDeleteTrip = async () => {
    const ok = await detailVm.deleteTrip();
    if (ok) {
      onTripChanged();
      onBack();
    }
  };

  const handleSubmitTxn = async (
    input: UpsertTripTransactionRequest,
  ): Promise<boolean> => {
    if (editingTxn) {
      return txnsVm.updateTransaction(editingTxn.id, input);
    }
    return txnsVm.createTransaction(input);
  };

  const handleDeleteTxn = async (txnId: string): Promise<boolean> => {
    return txnsVm.deleteTransaction(txnId);
  };

  const handleConfirmLeave = async () => {
    const ok = await ownershipVm.leaveTrip();
    if (ok) {
      onTripChanged();
      onBack();
    }
  };

  if (detailVm.loading && !trip) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: theme.ground, padding: 16 },
        ]}
      >
        <SkeletonRows count={4} theme={theme} />
      </View>
    );
  }

  if (!trip) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: theme.ground, padding: 20 },
        ]}
      >
        <View style={{ alignSelf: "flex-start" }}>
          <AppButton
            label={t.navTrips}
            icon="arrow-left"
            variant="outline"
            size="md"
            theme={theme}
            onPress={onBack}
            style={styles.backBtn}
          />
        </View>
        <Text style={[styles.errorText, { color: theme.expense }]}>
          {detailVm.error || t.emptyTransactionsTitle}
        </Text>
      </View>
    );
  }

  const members = trip.members || [];
  const activeMembers = members.filter((m) => !m.left_at);
  const leftMembers = members.filter((m) => Boolean(m.left_at));
  const acceptedMembers = activeMembers.filter((m) => m.status === "accepted");
  const otherAcceptedMembers = acceptedMembers.filter(
    (m) => m.user_id !== trip.owner_user_id,
  );
  const spentDisplay = displayVm.convertBase(trip.totals.spent_base);
  const hasBudget =
    typeof trip.budget_amount === "number" && trip.budget_amount > 0;
  const budgetPct = hasBudget
    ? Math.min(
        100,
        Math.round(
          (trip.totals.spent_base / (trip.budget_amount as number)) * 100,
        ),
      )
    : 0;
  const overBudget =
    hasBudget && trip.totals.spent_base > (trip.budget_amount as number);

  const visibleTabs: { key: TripTab; label: string }[] = [
    { key: "transactions", label: t.navLedger },
    { key: "budgets", label: t.navBudgets },
    { key: "settle_up", label: t.settleUpTab },
    { key: "members", label: t.membersTab },
    { key: "settings", label: t.settingsTab },
  ];

  const resolveMemberName = (uid: string) => {
    const found = members.find((m) => m.user_id === uid);
    if (found?.display_name || found?.invited_email) {
      return found.display_name || found.invited_email || uid;
    }
    const bal = settleVm.data?.balances.find((b) => b.user_id === uid);
    return bal?.display_name || uid;
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.ground }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop && styles.scrollContentDesktop,
        ]}
      >
        <View style={styles.topBar}>
          <View style={styles.topLeft}>
            <AppButton
              label={t.navTrips}
              icon="arrow-left"
              variant="outline"
              size="md"
              theme={theme}
              onPress={onBack}
              style={styles.backBtn}
            />
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor:
                    detailVm.realtimeStatus === "live" ||
                    detailVm.realtimeStatus === "live_other_tab"
                      ? theme.incomeSoft
                      : detailVm.realtimeStatus === "offline"
                        ? theme.warningBg
                        : theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      detailVm.realtimeStatus === "live" ||
                      detailVm.realtimeStatus === "live_other_tab"
                        ? theme.income
                        : detailVm.realtimeStatus === "offline"
                          ? theme.warningText
                          : theme.actionInk,
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  {
                    color:
                      detailVm.realtimeStatus === "live" ||
                      detailVm.realtimeStatus === "live_other_tab"
                        ? theme.income
                        : detailVm.realtimeStatus === "offline"
                          ? theme.warningText
                          : theme.textSecondary,
                  },
                ]}
              >
                {detailVm.realtimeStatus === "live"
                  ? t.realtimeLive
                  : detailVm.realtimeStatus === "live_other_tab"
                    ? t.realtimeLiveOtherTab
                    : detailVm.realtimeStatus === "offline"
                      ? t.realtimeOffline
                      : t.realtimePolling}
              </Text>
            </View>
            <View
              style={[
                styles.endedPill,
                {
                  backgroundColor:
                    trip.is_active === false
                      ? theme.surface
                      : detailVm.isEnded
                        ? theme.expenseSoft
                        : theme.actionSoft,
                  borderColor:
                    trip.is_active === false
                      ? theme.borderStrong
                      : detailVm.isEnded
                        ? theme.expense
                        : theme.action,
                },
              ]}
            >
              <Text
                style={[
                  styles.endedPillText,
                  {
                    color:
                      trip.is_active === false
                        ? theme.textMuted
                        : detailVm.isEnded
                          ? theme.expense
                          : theme.actionInk,
                  },
                ]}
              >
                {trip.is_active === false
                  ? t.deletedBadge
                  : detailVm.isEnded
                    ? t.tripEndedBadge
                    : t.tripActiveBadge}
              </Text>
            </View>
          </View>

          <View style={styles.topActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowCurrencyMenu((v) => !v)}
              style={({ pressed }) => [
                styles.currencyPillBtn,
                { backgroundColor: theme.card, borderColor: theme.border },
                pressFeedback(pressed),
              ]}
            >
              <Feather name="globe" size={14} color={theme.textSecondary} />
              <Text
                style={[
                  styles.currencyPillLabel,
                  { color: theme.textSecondary },
                ]}
              >
                {t.displayCurrencyLabel}:
              </Text>
              <Text
                style={[styles.currencyPillCode, { color: theme.actionInk }]}
              >
                {displayVm.displayCurrency}
              </Text>
              <Feather
                name={showCurrencyMenu ? "chevron-up" : "chevron-down"}
                size={14}
                color={theme.actionInk}
              />
            </Pressable>

            {isOwner && !detailVm.isEnded && trip.is_active !== false && (
              <AppButton
                label={t.inviteMember}
                icon="user-plus"
                variant="soft"
                size="md"
                theme={theme}
                onPress={() => setInviteOpen(true)}
                style={styles.inviteBtn}
              />
            )}
          </View>
        </View>

        {showCurrencyMenu && (
          <View
            style={[
              styles.currencyDrawer,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            {SUPPORTED_CURRENCIES.map((code) => (
              <AppChip
                key={code}
                label={code}
                active={displayVm.displayCurrency === code}
                theme={theme}
                onPress={() => {
                  displayVm.setDisplayCurrency(code);
                  setShowCurrencyMenu(false);
                }}
              />
            ))}
          </View>
        )}

        <AppCard theme={theme} style={styles.heroCard}>
          <View style={styles.heroHead}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.tripTitle, { color: theme.text }]}>
                {trip.name}
              </Text>
              <Text style={[styles.tripDates, { color: theme.textSecondary }]}>
                {trip.start_date}
                {trip.end_date ? ` → ${trip.end_date}` : ""} ·{" "}
                {trip.base_currency}
              </Text>
            </View>
            <View style={styles.avatarsRow}>
              {acceptedMembers.slice(0, 4).map((m) => (
                <View
                  key={m.id}
                  style={[
                    styles.avatarCircle,
                    {
                      backgroundColor: theme.actionSoft,
                      borderColor: theme.card,
                    },
                  ]}
                >
                  <Text
                    style={[styles.avatarInitials, { color: theme.actionInk }]}
                  >
                    {(m.display_name || m.invited_email || "?")
                      .slice(0, 2)
                      .toUpperCase()}
                  </Text>
                </View>
              ))}
              {acceptedMembers.length > 4 && (
                <Text
                  style={[styles.moreMembers, { color: theme.textSecondary }]}
                >
                  +{acceptedMembers.length - 4}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.totalsRow}>
            <View>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                {t.spentLabel}
              </Text>
              <Text
                style={[
                  styles.statValue,
                  { color: theme.text, fontVariant: ["tabular-nums"] },
                ]}
              >
                {formatCurrency(spentDisplay, displayVm.displayCurrency)}
              </Text>
              {displayVm.displayCurrency !== trip.base_currency && (
                <Text
                  style={[
                    styles.statSub,
                    { color: theme.textMuted, fontVariant: ["tabular-nums"] },
                  ]}
                >
                  {formatCurrency(trip.totals.spent_base, trip.base_currency)}
                </Text>
              )}
            </View>

            {hasBudget ? (
              <View style={{ alignItems: "flex-end" }}>
                <Text
                  style={[styles.statLabel, { color: theme.textSecondary }]}
                >
                  {t.remainingLabel}
                </Text>
                <Text
                  style={[
                    styles.statValue,
                    {
                      color: overBudget ? theme.expense : theme.income,
                      fontVariant: ["tabular-nums"],
                    },
                  ]}
                >
                  {formatCurrency(
                    displayVm.convertBase(
                      (trip.budget_amount as number) - trip.totals.spent_base,
                    ),
                    displayVm.displayCurrency,
                  )}
                </Text>
              </View>
            ) : null}
          </View>

          {hasBudget ? (
            <View style={{ gap: 4 }}>
              <View
                style={[
                  styles.progressTrack,
                  { backgroundColor: theme.surface },
                ]}
              >
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${budgetPct}%`,
                      backgroundColor: overBudget
                        ? theme.expense
                        : theme.action,
                    },
                  ]}
                />
              </View>
              <Text
                style={[
                  styles.budgetCaption,
                  { color: theme.textMuted, fontVariant: ["tabular-nums"] },
                ]}
              >
                {formatCurrency(trip.totals.spent_base, trip.base_currency)} /{" "}
                {formatCurrency(
                  trip.budget_amount as number,
                  trip.base_currency,
                )}{" "}
                ({budgetPct}%)
              </Text>
            </View>
          ) : null}
        </AppCard>

        <View style={[styles.segmented, { backgroundColor: theme.surface }]}>
          {visibleTabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                accessibilityRole="button"
                onPress={() => setActiveTab(tab.key)}
                style={({ pressed }) => [
                  styles.segBtn,
                  active && {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                    borderWidth: 1,
                  },
                  pressFeedback(pressed),
                ]}
              >
                <Text
                  style={[
                    styles.segText,
                    { color: active ? theme.text : theme.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {activeTab === "transactions" && (
          <View style={{ gap: 12 }}>
            {!detailVm.canAddTransactions && (
              <View
                style={[
                  styles.endedBanner,
                  {
                    backgroundColor: theme.warningBg,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Feather name="info" size={14} color={theme.warningText} />
                <Text
                  style={[styles.endedBannerText, { color: theme.warningText }]}
                >
                  {t.tripEndedNoNewTxn}
                </Text>
              </View>
            )}
            <View style={styles.filterBar}>
              <View style={styles.filterPickerCol}>
                <DatePickerField
                  label={t.searchFromLabel}
                  todayLabel={t.today}
                  yesterdayLabel={t.yesterday}
                  doneLabel={t.done}
                  placeholder={t.allDates}
                  picker={filterFromPicker}
                  theme={theme}
                  allowFuture
                  showQuickChips={false}
                />
              </View>
              <View style={styles.filterPickerCol}>
                <DatePickerField
                  label={t.searchToLabel}
                  todayLabel={t.today}
                  yesterdayLabel={t.yesterday}
                  doneLabel={t.done}
                  placeholder={t.allDates}
                  picker={filterToPicker}
                  theme={theme}
                  allowFuture
                  showQuickChips={false}
                />
              </View>
              {Boolean(txnsVm.from || txnsVm.to) && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.cancel}
                  onPress={txnsVm.clearFilters}
                  style={({ pressed }) => [
                    styles.clearFilterBtn,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                    },
                    pressFeedback(pressed),
                  ]}
                >
                  <Feather name="x" size={16} color={theme.textSecondary} />
                </Pressable>
              )}
              {detailVm.canAddTransactions && (
                <View style={styles.tripTxnHeaderActions}>
                  <AppButton
                    label={t.scanSlipTrip}
                    icon="camera"
                    variant="soft"
                    size="sm"
                    theme={theme}
                    onPress={() => void slipVm.openCapture()}
                  />
                  {isDesktop && (
                    <AppButton
                      label={t.newTransaction}
                      icon="plus"
                      size="sm"
                      theme={theme}
                      onPress={() => {
                        setEditingTxn(null);
                        setSlipDraft(null);
                        setTxnModalOpen(true);
                      }}
                    />
                  )}
                </View>
              )}
            </View>

            {txnsVm.loading && txnsVm.items.length === 0 ? (
              <SkeletonRows count={3} theme={theme} />
            ) : txnsVm.items.length === 0 ? (
              <View
                style={[
                  styles.emptyBox,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.emptyTitle, { color: theme.text }]}>
                  {t.emptyTransactionsTitle}
                </Text>
                {detailVm.canAddTransactions && (
                  <AppButton
                    label={t.newTransaction}
                    theme={theme}
                    onPress={() => {
                      setEditingTxn(null);
                      setTxnModalOpen(true);
                    }}
                  />
                )}
              </View>
            ) : (
              <View
                style={[
                  styles.listCard,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                {txnsVm.items.map((item, idx) => (
                  <TripTransactionRow
                    key={item.id}
                    item={item}
                    tripBaseCurrency={trip.base_currency}
                    displayCurrency={displayVm.displayCurrency}
                    displayAmount={displayVm.convertBase(item.base_amount)}
                    members={members}
                    lang={lang}
                    theme={theme}
                    t={t}
                    showDivider={idx < txnsVm.items.length - 1}
                    onPress={setSelectedTxn}
                  />
                ))}
              </View>
            )}
          </View>
        )}

        {activeTab === "budgets" && (
          <View style={{ gap: 12 }}>
            <View
              style={[
                styles.budgetHeroCard,
                {
                  backgroundColor:
                    theme.mode === "dark" ? "#122427" : "#13373B",
                  borderColor: theme.mode === "dark" ? "#214046" : "#1E4C52",
                },
              ]}
            >
              <View style={styles.budgetHeroTop}>
                <Text style={styles.budgetHeroLabel}>
                  {t.spentOfTotalBudgeted}
                </Text>
                {isOwner && !detailVm.isEnded && (
                  <AppButton
                    label={t.addTripBudget}
                    icon="plus"
                    size="sm"
                    theme={theme}
                    onPress={() => {
                      budgetsVm.clearError();
                      setEditingBudget(null);
                      setBudgetSheetOpen(true);
                    }}
                  />
                )}
              </View>
              <Text
                style={[
                  styles.budgetHeroValue,
                  { fontVariant: ["tabular-nums"] },
                ]}
              >
                {formatCurrency(
                  displayVm.convertBase(budgetsVm.totalSpent),
                  displayVm.displayCurrency,
                  lang,
                )}{" "}
                /{" "}
                {formatCurrency(
                  displayVm.convertBase(budgetsVm.totalBudgeted),
                  displayVm.displayCurrency,
                  lang,
                )}
              </Text>
              {displayVm.displayCurrency !== trip.base_currency && (
                <Text
                  style={[
                    styles.budgetHeroSub,
                    { fontVariant: ["tabular-nums"] },
                  ]}
                >
                  {formatCurrency(
                    budgetsVm.totalSpent,
                    trip.base_currency,
                    lang,
                  )}{" "}
                  /{" "}
                  {formatCurrency(
                    budgetsVm.totalBudgeted,
                    trip.base_currency,
                    lang,
                  )}
                </Text>
              )}
            </View>

            {budgetsVm.error && (
              <Text style={[styles.errorText, { color: theme.expense }]}>
                {budgetsVm.error}
              </Text>
            )}

            {budgetsVm.items.length === 0 ? (
              <AppCard padded theme={theme}>
                <Text style={[styles.emptyTitle, { color: theme.text }]}>
                  {t.emptyBudgetsTitle}
                </Text>
                <Text style={[styles.hintText, { color: theme.textMuted }]}>
                  {t.emptyBudgetsBody}
                </Text>
              </AppCard>
            ) : (
              <>
                {budgetsVm.categoryBudgets.length > 0 && (
                  <AppCard padded theme={theme}>
                    <Text
                      style={[
                        styles.sectionSubTitle,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {t.perCategoryLabel}
                    </Text>
                    <BarChart
                      items={budgetsVm.categoryBudgets.map((b) => ({
                        label: b.name || t.perCategoryLabel,
                        value: displayVm.convertBase(b.spent_base),
                        sharePct: Math.round(b.percentage),
                        color: b.color || theme.action,
                      }))}
                      currency={displayVm.displayCurrency}
                      lang={lang}
                      theme={theme}
                      emptyText={t.emptyBudgetsBody}
                    />
                  </AppCard>
                )}

                <AppCard padded theme={theme} style={{ gap: 12 }}>
                  {budgetsVm.items.map((b) => {
                    const pct = b.percentage;
                    const isOver = b.remaining < 0 || pct > 100;
                    const isNear = !isOver && pct >= 70;
                    const barColor =
                      isOver || pct > 90
                        ? theme.expense
                        : isNear
                          ? theme.warning
                          : theme.income;
                    const pillBg =
                      isOver || pct > 90
                        ? theme.expenseSoft
                        : isNear
                          ? theme.warningBg
                          : theme.incomeSoft;
                    const pillFg = barColor;
                    const statusLabel = isOver
                      ? t.statusOverBudget
                      : isNear
                        ? t.statusNearLimit
                        : t.statusOnTrack;
                    const clampedW = Math.min(100, Math.max(0, pct));
                    const rowTitle = b.category_id
                      ? b.name || t.perCategoryLabel
                      : t.overallLabel;
                    const rowInner = (
                      <View style={styles.budgetItem}>
                        <View style={styles.budgetItemHeader}>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.budgetItemTitle,
                              { color: theme.text },
                            ]}
                          >
                            {rowTitle}
                          </Text>
                          <View style={styles.budgetRightCluster}>
                            <View
                              style={[
                                styles.budgetStatusPill,
                                { backgroundColor: pillBg },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.budgetStatusText,
                                  { color: pillFg },
                                ]}
                              >
                                {statusLabel}
                              </Text>
                            </View>
                            <Text
                              style={[
                                styles.budgetPctText,
                                {
                                  color: barColor,
                                  fontVariant: ["tabular-nums"],
                                },
                              ]}
                            >
                              {Math.round(pct)}%
                            </Text>
                          </View>
                        </View>
                        <View
                          style={[
                            styles.progressTrack,
                            { backgroundColor: theme.surface },
                          ]}
                        >
                          <View
                            style={[
                              styles.progressFill,
                              {
                                width: `${clampedW}%`,
                                backgroundColor: barColor,
                              },
                            ]}
                          />
                        </View>
                        <View style={styles.budgetItemFooter}>
                          <Text
                            style={[
                              styles.memberMeta,
                              {
                                color: theme.textSecondary,
                                fontVariant: ["tabular-nums"],
                              },
                            ]}
                          >
                            {t.budgetSpent}:{" "}
                            {formatCurrency(
                              displayVm.convertBase(b.spent_base),
                              displayVm.displayCurrency,
                              lang,
                            )}{" "}
                            /{" "}
                            {formatCurrency(
                              displayVm.convertBase(b.budget),
                              displayVm.displayCurrency,
                              lang,
                            )}
                          </Text>
                          <Text
                            style={[
                              styles.memberMeta,
                              {
                                color: isOver ? theme.expense : theme.textMuted,
                                fontVariant: ["tabular-nums"],
                              },
                            ]}
                          >
                            {isOver
                              ? `${t.budgetOver}: ${formatCurrency(
                                  displayVm.convertBase(Math.abs(b.remaining)),
                                  displayVm.displayCurrency,
                                  lang,
                                )}`
                              : `${t.budgetRemaining}: ${formatCurrency(
                                  displayVm.convertBase(b.remaining),
                                  displayVm.displayCurrency,
                                  lang,
                                )}`}
                          </Text>
                        </View>
                      </View>
                    );
                    if (isOwner && !detailVm.isEnded) {
                      return (
                        <Pressable
                          key={b.id}
                          accessibilityRole="button"
                          onPress={() => {
                            budgetsVm.clearError();
                            setEditingBudget(b);
                            setBudgetSheetOpen(true);
                          }}
                          style={({ pressed }) => [pressFeedback(pressed)]}
                        >
                          {rowInner}
                        </Pressable>
                      );
                    }
                    return <View key={b.id}>{rowInner}</View>;
                  })}
                </AppCard>
              </>
            )}
          </View>
        )}

        {activeTab === "settle_up" && (
          <View style={{ gap: 12 }}>
            {settleVm.error && (
              <Text style={[styles.errorText, { color: theme.expense }]}>
                {settleVm.error}
              </Text>
            )}

            <AppCard padded theme={theme} style={{ gap: 10 }}>
              <Text
                style={[styles.sectionSubTitle, { color: theme.textSecondary }]}
              >
                {t.balanceLabel}
              </Text>
              {(settleVm.data?.balances ?? []).map((bal) => {
                const isCreditor = bal.balance > 0;
                const isDebtor = bal.balance < 0;
                const balColor = isCreditor
                  ? theme.income
                  : isDebtor
                    ? theme.expense
                    : theme.textMuted;
                const balTag = isCreditor
                  ? t.owedToYou
                  : isDebtor
                    ? t.youOwe
                    : t.balanceLabel;
                return (
                  <View key={bal.user_id} style={styles.settleRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.memberName, { color: theme.text }]}>
                        {resolveMemberName(bal.user_id)}
                        {bal.has_left ? ` (${t.leftSectionLabel})` : ""}
                      </Text>
                      <Text
                        style={[
                          styles.memberMeta,
                          {
                            color: theme.textSecondary,
                            fontVariant: ["tabular-nums"],
                          },
                        ]}
                      >
                        {t.paidLabel}:{" "}
                        {formatCurrency(
                          bal.paid_by_total,
                          trip.base_currency,
                          lang,
                        )}{" "}
                        · {t.shareLabel}:{" "}
                        {formatCurrency(bal.share, trip.base_currency, lang)}
                      </Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text
                        style={[
                          styles.settleAmt,
                          { color: balColor, fontVariant: ["tabular-nums"] },
                        ]}
                      >
                        {balTag}:{" "}
                        {formatCurrency(
                          Math.abs(bal.balance),
                          trip.base_currency,
                          lang,
                        )}
                      </Text>
                      {displayVm.displayCurrency !== trip.base_currency && (
                        <Text
                          style={[
                            styles.memberMeta,
                            {
                              color: theme.textMuted,
                              fontVariant: ["tabular-nums"],
                            },
                          ]}
                        >
                          ≈{" "}
                          {formatCurrency(
                            displayVm.convertBase(Math.abs(bal.balance)),
                            displayVm.displayCurrency,
                            lang,
                          )}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </AppCard>

            <AppCard padded theme={theme} style={{ gap: 10 }}>
              <Text
                style={[styles.sectionSubTitle, { color: theme.textSecondary }]}
              >
                {t.transferLabel}
              </Text>
              {!settleVm.data || settleVm.data.transfers.length === 0 ? (
                <Text style={[styles.hintText, { color: theme.textMuted }]}>
                  {t.nothingToSettle}
                </Text>
              ) : (
                settleVm.data.transfers.map((tr, idx) => (
                  <View
                    key={`${tr.from_user_id}-${tr.to_user_id}-${idx}`}
                    style={styles.settleRow}
                  >
                    <Text
                      style={[
                        styles.memberName,
                        { color: theme.text, flex: 1 },
                      ]}
                    >
                      {resolveMemberName(tr.from_user_id)} →{" "}
                      {resolveMemberName(tr.to_user_id)}
                    </Text>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text
                        style={[
                          styles.settleAmt,
                          {
                            color: theme.text,
                            fontVariant: ["tabular-nums"],
                          },
                        ]}
                      >
                        {formatCurrency(
                          tr.amount_base,
                          trip.base_currency,
                          lang,
                        )}
                      </Text>
                      {displayVm.displayCurrency !== trip.base_currency && (
                        <Text
                          style={[
                            styles.memberMeta,
                            {
                              color: theme.textMuted,
                              fontVariant: ["tabular-nums"],
                            },
                          ]}
                        >
                          ≈{" "}
                          {formatCurrency(
                            displayVm.convertBase(tr.amount_base),
                            displayVm.displayCurrency,
                            lang,
                          )}
                        </Text>
                      )}
                    </View>
                  </View>
                ))
              )}
            </AppCard>
          </View>
        )}

        {activeTab === "members" && (
          <View
            style={[
              styles.listCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                padding: 14,
                gap: 10,
              },
            ]}
          >
            {activeMembers.map((m) => {
              const label =
                m.display_name || m.invited_email || m.user_id || m.id;
              return (
                <View key={m.id} style={styles.memberItemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.memberName, { color: theme.text }]}>
                      {label}
                    </Text>
                    <Text
                      style={[
                        styles.memberMeta,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {m.role === "owner" ? t.ownerBadge : m.status}
                    </Text>
                  </View>
                  {isOwner && m.user_id !== trip.owner_user_id && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => void membersVm.remove(m.id)}
                      style={({ pressed }) => [
                        styles.smallDangerBtn,
                        { backgroundColor: theme.expenseSoft },
                        pressFeedback(pressed),
                      ]}
                    >
                      <Text
                        style={[
                          styles.smallDangerText,
                          { color: theme.expense },
                        ]}
                      >
                        {t.removeMember}
                      </Text>
                    </Pressable>
                  )}
                </View>
              );
            })}

            {isOwner && leftMembers.length > 0 && (
              <View style={[styles.leftSection, { borderColor: theme.border }]}>
                <Text
                  style={[styles.leftSectionTitle, { color: theme.textMuted }]}
                >
                  {t.leftSectionLabel} ({leftMembers.length})
                </Text>
                {leftMembers.map((m) => {
                  const label =
                    m.display_name || m.invited_email || m.user_id || m.id;
                  return (
                    <View key={m.id} style={styles.memberItemRow}>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.memberName,
                            { color: theme.textMuted },
                          ]}
                        >
                          {label}
                        </Text>
                      </View>
                      <Text
                        style={[styles.memberMeta, { color: theme.textMuted }]}
                      >
                        {t.leftSectionLabel}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}

            {isOwner && otherAcceptedMembers.length > 0 ? (
              <View style={{ gap: 6 }}>
                <AppButton
                  label={t.leaveTrip}
                  variant="dangerSoft"
                  fullWidth
                  disabled
                  theme={theme}
                  onPress={() => {}}
                />
                <Text style={[styles.hintText, { color: theme.textMuted }]}>
                  {t.transferOwnershipFirst}
                </Text>
              </View>
            ) : ownershipVm.confirming?.type === "leave" ? (
              <View style={styles.confirmRow}>
                <Text style={[styles.confirmText, { color: theme.expense }]}>
                  {t.confirmLeave}
                </Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <AppButton
                    label={t.cancel}
                    variant="outline"
                    size="sm"
                    disabled={ownershipVm.busy}
                    theme={theme}
                    onPress={() => ownershipVm.setConfirming(null)}
                  />
                  <AppButton
                    label={t.leaveTrip}
                    variant="danger"
                    size="sm"
                    loading={ownershipVm.busy}
                    theme={theme}
                    onPress={() => void handleConfirmLeave()}
                  />
                </View>
              </View>
            ) : (
              <AppButton
                label={t.leaveTrip}
                variant="dangerSoft"
                fullWidth
                loading={ownershipVm.busy}
                theme={theme}
                onPress={() => ownershipVm.setConfirming({ type: "leave" })}
              />
            )}

            {ownershipVm.error && (
              <Text style={[styles.errorText, { color: theme.expense }]}>
                {ownershipVm.error}
              </Text>
            )}
          </View>
        )}

        {activeTab === "settings" && (
          <View
            style={[
              styles.listCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                padding: 16,
                gap: 12,
              },
            ]}
          >
            <AppButton
              label={t.exportTrip}
              icon="download"
              variant="soft"
              fullWidth
              theme={theme}
              onPress={() => {
                exportVm.clearFeedback();
                setExportOpen(true);
              }}
            />

            {!detailVm.isEnded && (
              <AppButton
                label={t.importTripTransactions}
                icon="upload"
                variant="soft"
                fullWidth
                theme={theme}
                onPress={() => {
                  importVm.reset();
                  setImportOpen(true);
                }}
              />
            )}

            {isOwner && (
              <>
                <AppButton
                  label={t.editTrip}
                  icon="edit-2"
                  variant="soft"
                  fullWidth
                  theme={theme}
                  onPress={() => setEditTripOpen(true)}
                />

                <AppButton
                  label={t.transferOwnership}
                  icon="repeat"
                  variant="soft"
                  fullWidth
                  disabled={
                    otherAcceptedMembers.length === 0 || ownershipVm.busy
                  }
                  theme={theme}
                  onPress={() => {
                    ownershipVm.clearError();
                    setTransferOpen(true);
                  }}
                />

                {ownershipVm.confirming?.type === "end" ? (
                  <View style={styles.confirmRow}>
                    <Text
                      style={[styles.confirmText, { color: theme.expense }]}
                    >
                      {t.confirmEndTrip}
                    </Text>
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <AppButton
                        label={t.cancel}
                        variant="outline"
                        size="sm"
                        disabled={ownershipVm.busy}
                        theme={theme}
                        onPress={() => ownershipVm.setConfirming(null)}
                      />
                      <AppButton
                        label={t.endTrip}
                        variant="danger"
                        size="sm"
                        loading={ownershipVm.busy}
                        theme={theme}
                        onPress={() => void ownershipVm.endTrip()}
                      />
                    </View>
                  </View>
                ) : (
                  <AppButton
                    label={detailVm.isEnded ? t.tripEndedBadge : t.endTrip}
                    icon="flag"
                    variant="dangerSoft"
                    fullWidth
                    disabled={detailVm.isEnded || ownershipVm.busy}
                    theme={theme}
                    onPress={() => ownershipVm.setConfirming({ type: "end" })}
                  />
                )}

                {ownershipVm.error && (
                  <Text style={[styles.errorText, { color: theme.expense }]}>
                    {ownershipVm.error}
                  </Text>
                )}

                {!confirmDeleteTrip ? (
                  <AppButton
                    label={t.deleteTrip}
                    icon="trash-2"
                    variant="dangerSoft"
                    fullWidth
                    theme={theme}
                    onPress={() => setConfirmDeleteTrip(true)}
                  />
                ) : (
                  <View style={styles.confirmRow}>
                    <Text
                      style={[styles.confirmText, { color: theme.expense }]}
                    >
                      {t.confirmDelete}
                    </Text>
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <AppButton
                        label={t.cancel}
                        variant="outline"
                        size="sm"
                        theme={theme}
                        onPress={() => setConfirmDeleteTrip(false)}
                      />
                      <AppButton
                        label={t.delete}
                        variant="danger"
                        size="sm"
                        theme={theme}
                        onPress={() => void handleDeleteTrip()}
                      />
                    </View>
                  </View>
                )}
              </>
            )}
          </View>
        )}

        {activeTab === "budgets" && (
          <View style={{ gap: 12 }}>
            <View
              style={[
                styles.budgetHeroCard,
                {
                  backgroundColor:
                    theme.mode === "dark" ? "#122427" : "#13373B",
                  borderColor: theme.mode === "dark" ? "#214046" : "#1E4C52",
                },
              ]}
            >
              <View style={styles.budgetHeroTop}>
                <Text style={styles.budgetHeroLabel}>
                  {t.spentOfTotalBudgeted}
                </Text>
                {isOwner && !detailVm.isEnded && (
                  <AppButton
                    label={t.addTripBudget}
                    icon="plus"
                    size="sm"
                    theme={theme}
                    onPress={() => {
                      budgetsVm.clearError();
                      setEditingBudget(null);
                      setBudgetSheetOpen(true);
                    }}
                  />
                )}
              </View>
              <Text
                style={[
                  styles.budgetHeroValue,
                  { fontVariant: ["tabular-nums"] },
                ]}
              >
                {formatCurrency(
                  displayVm.convertBase(budgetsVm.totalSpent),
                  displayVm.displayCurrency,
                  lang,
                )}{" "}
                /{" "}
                {formatCurrency(
                  displayVm.convertBase(budgetsVm.totalBudgeted),
                  displayVm.displayCurrency,
                  lang,
                )}
              </Text>
              {displayVm.displayCurrency !== trip.base_currency && (
                <Text
                  style={[
                    styles.budgetHeroSub,
                    { fontVariant: ["tabular-nums"] },
                  ]}
                >
                  {formatCurrency(
                    budgetsVm.totalSpent,
                    trip.base_currency,
                    lang,
                  )}{" "}
                  /{" "}
                  {formatCurrency(
                    budgetsVm.totalBudgeted,
                    trip.base_currency,
                    lang,
                  )}
                </Text>
              )}
            </View>

            {budgetsVm.error && (
              <Text style={[styles.errorText, { color: theme.expense }]}>
                {budgetsVm.error}
              </Text>
            )}

            {budgetsVm.items.length === 0 ? (
              <AppCard padded theme={theme}>
                <Text style={[styles.emptyTitle, { color: theme.text }]}>
                  {t.emptyBudgetsTitle}
                </Text>
                <Text style={[styles.hintText, { color: theme.textMuted }]}>
                  {t.emptyBudgetsBody}
                </Text>
              </AppCard>
            ) : (
              <>
                {budgetsVm.categoryBudgets.length > 0 && (
                  <AppCard padded theme={theme}>
                    <Text
                      style={[
                        styles.sectionSubTitle,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {t.perCategoryLabel}
                    </Text>
                    <BarChart
                      items={budgetsVm.categoryBudgets.map((b) => ({
                        label: b.name || t.perCategoryLabel,
                        value: displayVm.convertBase(b.spent_base),
                        sharePct: Math.round(b.percentage),
                        color: b.color || theme.action,
                      }))}
                      currency={displayVm.displayCurrency}
                      lang={lang}
                      theme={theme}
                      emptyText={t.emptyBudgetsBody}
                    />
                  </AppCard>
                )}

                <AppCard padded theme={theme} style={{ gap: 12 }}>
                  {budgetsVm.items.map((b) => {
                    const pct = b.percentage;
                    const isOver = b.remaining < 0 || pct > 100;
                    const isNear = !isOver && pct >= 70;
                    const barColor =
                      isOver || pct > 90
                        ? theme.expense
                        : isNear
                          ? theme.warning
                          : theme.income;
                    const pillBg =
                      isOver || pct > 90
                        ? theme.expenseSoft
                        : isNear
                          ? theme.warningBg
                          : theme.incomeSoft;
                    const pillFg = barColor;
                    const statusLabel = isOver
                      ? t.statusOverBudget
                      : isNear
                        ? t.statusNearLimit
                        : t.statusOnTrack;
                    const clampedW = Math.min(100, Math.max(0, pct));
                    const rowTitle = b.category_id
                      ? b.name || t.perCategoryLabel
                      : t.overallLabel;
                    const rowInner = (
                      <View style={styles.budgetItem}>
                        <View style={styles.budgetItemHeader}>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.budgetItemTitle,
                              { color: theme.text },
                            ]}
                          >
                            {rowTitle}
                          </Text>
                          <View style={styles.budgetRightCluster}>
                            <View
                              style={[
                                styles.budgetStatusPill,
                                { backgroundColor: pillBg },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.budgetStatusText,
                                  { color: pillFg },
                                ]}
                              >
                                {statusLabel}
                              </Text>
                            </View>
                            <Text
                              style={[
                                styles.budgetPctText,
                                {
                                  color: barColor,
                                  fontVariant: ["tabular-nums"],
                                },
                              ]}
                            >
                              {Math.round(pct)}%
                            </Text>
                          </View>
                        </View>
                        <View
                          style={[
                            styles.progressTrack,
                            { backgroundColor: theme.surface },
                          ]}
                        >
                          <View
                            style={[
                              styles.progressFill,
                              {
                                width: `${clampedW}%`,
                                backgroundColor: barColor,
                              },
                            ]}
                          />
                        </View>
                        <View style={styles.budgetItemFooter}>
                          <Text
                            style={[
                              styles.memberMeta,
                              {
                                color: theme.textSecondary,
                                fontVariant: ["tabular-nums"],
                              },
                            ]}
                          >
                            {t.budgetSpent}:{" "}
                            {formatCurrency(
                              displayVm.convertBase(b.spent_base),
                              displayVm.displayCurrency,
                              lang,
                            )}{" "}
                            /{" "}
                            {formatCurrency(
                              displayVm.convertBase(b.budget),
                              displayVm.displayCurrency,
                              lang,
                            )}
                          </Text>
                          <Text
                            style={[
                              styles.memberMeta,
                              {
                                color: isOver ? theme.expense : theme.textMuted,
                                fontVariant: ["tabular-nums"],
                              },
                            ]}
                          >
                            {isOver
                              ? `${t.budgetOver}: ${formatCurrency(
                                  displayVm.convertBase(Math.abs(b.remaining)),
                                  displayVm.displayCurrency,
                                  lang,
                                )}`
                              : `${t.budgetRemaining}: ${formatCurrency(
                                  displayVm.convertBase(b.remaining),
                                  displayVm.displayCurrency,
                                  lang,
                                )}`}
                          </Text>
                        </View>
                      </View>
                    );
                    if (isOwner && !detailVm.isEnded) {
                      return (
                        <Pressable
                          key={b.id}
                          accessibilityRole="button"
                          onPress={() => {
                            budgetsVm.clearError();
                            setEditingBudget(b);
                            setBudgetSheetOpen(true);
                          }}
                          style={({ pressed }) => [pressFeedback(pressed)]}
                        >
                          {rowInner}
                        </Pressable>
                      );
                    }
                    return <View key={b.id}>{rowInner}</View>;
                  })}
                </AppCard>
              </>
            )}
          </View>
        )}

        {activeTab === "settle_up" && (
          <View style={{ gap: 12 }}>
            {settleVm.error && (
              <Text style={[styles.errorText, { color: theme.expense }]}>
                {settleVm.error}
              </Text>
            )}

            <AppCard padded theme={theme} style={{ gap: 10 }}>
              <Text
                style={[styles.sectionSubTitle, { color: theme.textSecondary }]}
              >
                {t.balanceLabel}
              </Text>
              {(settleVm.data?.balances ?? []).map((bal) => {
                const isCreditor = bal.balance > 0;
                const isDebtor = bal.balance < 0;
                const balColor = isCreditor
                  ? theme.income
                  : isDebtor
                    ? theme.expense
                    : theme.textMuted;
                const balTag = isCreditor
                  ? t.owedToYou
                  : isDebtor
                    ? t.youOwe
                    : t.balanceLabel;
                return (
                  <View key={bal.user_id} style={styles.settleRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.memberName, { color: theme.text }]}>
                        {resolveMemberName(bal.user_id)}
                        {bal.has_left ? ` (${t.leftSectionLabel})` : ""}
                      </Text>
                      <Text
                        style={[
                          styles.memberMeta,
                          {
                            color: theme.textSecondary,
                            fontVariant: ["tabular-nums"],
                          },
                        ]}
                      >
                        {t.paidLabel}:{" "}
                        {formatCurrency(
                          bal.paid_by_total,
                          trip.base_currency,
                          lang,
                        )}{" "}
                        · {t.shareLabel}:{" "}
                        {formatCurrency(bal.share, trip.base_currency, lang)}
                      </Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text
                        style={[
                          styles.settleAmt,
                          { color: balColor, fontVariant: ["tabular-nums"] },
                        ]}
                      >
                        {balTag}:{" "}
                        {formatCurrency(
                          Math.abs(bal.balance),
                          trip.base_currency,
                          lang,
                        )}
                      </Text>
                      {displayVm.displayCurrency !== trip.base_currency && (
                        <Text
                          style={[
                            styles.memberMeta,
                            {
                              color: theme.textMuted,
                              fontVariant: ["tabular-nums"],
                            },
                          ]}
                        >
                          ≈{" "}
                          {formatCurrency(
                            displayVm.convertBase(Math.abs(bal.balance)),
                            displayVm.displayCurrency,
                            lang,
                          )}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </AppCard>

            <AppCard padded theme={theme} style={{ gap: 10 }}>
              <Text
                style={[styles.sectionSubTitle, { color: theme.textSecondary }]}
              >
                {t.transferLabel}
              </Text>
              {!settleVm.data || settleVm.data.transfers.length === 0 ? (
                <Text style={[styles.hintText, { color: theme.textMuted }]}>
                  {t.nothingToSettle}
                </Text>
              ) : (
                settleVm.data.transfers.map((tr, idx) => (
                  <View
                    key={`${tr.from_user_id}-${tr.to_user_id}-${idx}`}
                    style={styles.settleRow}
                  >
                    <Text
                      style={[
                        styles.memberName,
                        { color: theme.text, flex: 1 },
                      ]}
                    >
                      {resolveMemberName(tr.from_user_id)} →{" "}
                      {resolveMemberName(tr.to_user_id)}
                    </Text>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text
                        style={[
                          styles.settleAmt,
                          {
                            color: theme.text,
                            fontVariant: ["tabular-nums"],
                          },
                        ]}
                      >
                        {formatCurrency(
                          tr.amount_base,
                          trip.base_currency,
                          lang,
                        )}
                      </Text>
                      {displayVm.displayCurrency !== trip.base_currency && (
                        <Text
                          style={[
                            styles.memberMeta,
                            {
                              color: theme.textMuted,
                              fontVariant: ["tabular-nums"],
                            },
                          ]}
                        >
                          ≈{" "}
                          {formatCurrency(
                            displayVm.convertBase(tr.amount_base),
                            displayVm.displayCurrency,
                            lang,
                          )}
                        </Text>
                      )}
                    </View>
                  </View>
                ))
              )}
            </AppCard>
          </View>
        )}
      </ScrollView>

      {activeTab === "transactions" &&
        !isDesktop &&
        detailVm.canAddTransactions &&
        trip.is_active !== false && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.newTransaction}
            onPress={() => {
              setEditingTxn(null);
              setTxnModalOpen(true);
            }}
            style={({ pressed }) => [
              styles.fab,
              { backgroundColor: theme.action },
              pressFeedback(pressed),
            ]}
          >
            <Feather name="plus" size={22} color={theme.actionText} />
          </Pressable>
        )}

      <InviteMemberSheet
        visible={inviteOpen}
        isOwner={isOwner}
        members={members}
        vm={membersVm}
        theme={theme}
        t={t}
        onClose={() => setInviteOpen(false)}
      />

      <CreateTripSheet
        visible={editTripOpen}
        editing={trip}
        defaultBaseCurrency={trip.base_currency}
        submitError={detailVm.error}
        theme={theme}
        t={t}
        onClose={() => setEditTripOpen(false)}
        onSubmit={handleSaveTrip}
      />

      <TripTransactionDetailSheet
        transaction={selectedTxn}
        tripBaseCurrency={trip.base_currency}
        displayCurrency={displayVm.displayCurrency}
        displayAmount={
          selectedTxn ? displayVm.convertBase(selectedTxn.base_amount) : 0
        }
        members={members}
        currentUserId={currentUserId}
        isOwner={isOwner}
        lang={lang}
        theme={theme}
        t={t}
        onClose={() => setSelectedTxn(null)}
        onEdit={(tx) => {
          setEditingTxn(tx);
          setTxnModalOpen(true);
        }}
        onDelete={handleDeleteTxn}
      />

      <TransactionFormModal
        visible={txnModalOpen}
        editing={null}
        categories={categories}
        baseCurrency={trip.base_currency}
        submitError={txnsVm.error}
        theme={theme}
        t={t}
        onClose={() => {
          setTxnModalOpen(false);
          setEditingTxn(null);
          setSlipDraft(null);
          slipVm.clearDeclinedNotice();
        }}
        tripMode
        tripEnded={!detailVm.canAddTransactions}
        tripName={trip.name}
        tripBaseCurrency={trip.base_currency}
        tripMembers={activeMembers}
        recorderUserId={currentUserId}
        editingTripTxn={editingTxn}
        slipDraft={slipDraft}
        slipDeclinedNotice={slipVm.declinedManualNotice}
        onScanSlip={() => {
          setTxnModalOpen(false);
          void slipVm.openCapture();
        }}
        onEnableSlipAi={slipVm.openConsentSheet}
        onSubmitTrip={handleSubmitTxn}
        onDelete={
          editingTxn
            ? async (id) => {
                await handleDeleteTxn(id);
              }
            : undefined
        }
        onLookupTripRate={displayVm.getRate}
        onOpenQuickFx={onOpenQuickFx}
      />

      <TransferOwnershipSheet
        visible={transferOpen}
        members={members}
        currentOwnerUserId={trip.owner_user_id}
        busy={ownershipVm.busy}
        error={ownershipVm.error}
        theme={theme}
        t={t}
        onClose={() => {
          setTransferOpen(false);
          ownershipVm.clearError();
        }}
        onConfirmTransfer={async (newOwnerId) =>
          Boolean(await ownershipVm.transferOwnership(newOwnerId))
        }
      />

      {detailVm.canAddTransactions && (
        <>
          <SlipCaptureSheet vm={slipVm} theme={theme} t={t} />
          <SlipConsentSheet
            visible={slipVm.consentSheetOpen}
            theme={theme}
            t={t}
            onAccept={() => void slipVm.acceptConsent()}
            onDecline={() => void slipVm.declineConsent()}
            onLearnMore={slipVm.openPrivacyNotice}
            onClose={slipVm.closeConsentSheet}
          />
          <SlipPrivacyNoticeSheet
            visible={slipVm.privacyNoticeOpen}
            theme={theme}
            t={t}
            onClose={slipVm.closePrivacyNotice}
          />
          <SlipPreviewSheet
            visible={slipVm.step === "preview"}
            analysis={slipVm.singleAnalysis}
            model={slipVm.result?.model}
            cached={slipVm.result?.cached}
            categories={categories}
            tripMode
            tripMembers={acceptedMembers}
            recorderUserId={currentUserId}
            theme={theme}
            t={t}
            onApply={(draft) => {
              const applied = slipVm.applyToTransactionForm(draft);
              setEditingTxn(null);
              setSlipDraft(applied);
              setTxnModalOpen(true);
            }}
            onEditManually={slipVm.enterManually}
            onRetry={() => void slipVm.retry()}
            onCancel={slipVm.reset}
            onCreateCategory={
              onCreateCategory
                ? (name, type) =>
                    onCreateCategory({
                      name,
                      type,
                      icon: "tag",
                      color: "#85CCD1",
                    })
                : undefined
            }
          />
          <ScreenshotPreviewSheet
            visible={
              slipVm.step === "preview_multi" ||
              slipVm.step === "importing" ||
              slipVm.step === "done_multi"
            }
            analysis={slipVm.screenshotAnalysis}
            items={slipVm.multiItems}
            importing={slipVm.step === "importing"}
            importProgress={slipVm.importProgress}
            importResult={slipVm.importResult}
            rateLimitRemainingSec={slipVm.rateLimitRemainingSec}
            model={slipVm.result?.model}
            cached={slipVm.result?.cached}
            categories={categories}
            tripMode
            tripMembers={acceptedMembers}
            recorderUserId={currentUserId}
            theme={theme}
            t={t}
            onToggleItem={slipVm.toggleTransaction}
            onSelectAll={slipVm.selectAll}
            onDeselectAll={slipVm.deselectAll}
            onEditItem={slipVm.editTransaction}
            onImportSelected={() => void slipVm.importAllAsTrip()}
            onEditManually={slipVm.enterManually}
            onRetry={() => void slipVm.retry()}
            onCancel={slipVm.reset}
            onCreateCategory={
              onCreateCategory
                ? (name, type) =>
                    onCreateCategory({
                      name,
                      type,
                      icon: "tag",
                      color: "#85CCD1",
                    })
                : undefined
            }
          />
        </>
      )}

      <TripBudgetFormSheet
        visible={budgetSheetOpen}
        editing={editingBudget}
        categories={categories}
        baseCurrency={trip.base_currency}
        saving={budgetsVm.saving}
        error={budgetsVm.error}
        theme={theme}
        t={t}
        onClose={() => {
          setBudgetSheetOpen(false);
          setEditingBudget(null);
          budgetsVm.clearError();
        }}
        onSubmit={async (input) =>
          editingBudget
            ? budgetsVm.updateBudget(editingBudget.id, input)
            : budgetsVm.createBudget(input)
        }
        onDelete={
          editingBudget ? (bid) => budgetsVm.deleteBudget(bid) : undefined
        }
      />

      <TripExportSheet
        visible={exportOpen}
        tripName={trip.name}
        vm={exportVm}
        theme={theme}
        t={t}
        onClose={() => {
          setExportOpen(false);
          exportVm.clearFeedback();
        }}
      />

      <ImportSheet
        visible={importOpen && !detailVm.isEnded}
        mode="trip"
        tripName={trip.name}
        vm={importVm}
        lang={lang}
        theme={theme}
        t={t}
        onClose={() => {
          setImportOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 96, gap: 14 },
  scrollContentDesktop: {
    maxWidth: 880,
    width: "100%",
    alignSelf: "center",
    padding: 24,
  },
  topBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  topLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  backBtn: {
    minHeight: 40,
    borderRadius: 12,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 32,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: { width: 7, height: 7, borderRadius: 3.5 },
  statusText: { fontSize: 12, fontWeight: "700" },
  topActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  currencyPillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 40,
    borderRadius: 12,
    borderWidth: 1,
  },
  currencyPillLabel: { fontSize: 12, fontWeight: "600" },
  currencyPillCode: { fontSize: 13, fontWeight: "800" },
  inviteBtn: {
    minHeight: 40,
    borderRadius: 12,
  },
  currencyDrawer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: "700" },
  heroCard: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 },
  heroHead: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  tripTitle: { fontSize: 20, fontWeight: "800" },
  tripDates: { fontSize: 12 },
  avatarsRow: { flexDirection: "row", alignItems: "center" },
  avatarCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -6,
  },
  avatarInitials: { fontSize: 10, fontWeight: "800" },
  moreMembers: { fontSize: 11, fontWeight: "700", marginLeft: 4 },
  totalsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  statLabel: { fontSize: 11, fontWeight: "600", textTransform: "uppercase" },
  statValue: { fontSize: 20, fontWeight: "800" },
  statSub: { fontSize: 12 },
  progressTrack: { height: 7, borderRadius: 4, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 4 },
  budgetCaption: { fontSize: 11, textAlign: "right" },
  segmented: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flexGrow: 1,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: "center",
  },
  segText: { fontSize: 12, fontWeight: "700" },
  filterBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-end",
    gap: 8,
  },
  filterPickerCol: { flex: 1, minWidth: 140 },
  clearFilterBtn: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  addTxnBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addTxnText: { fontSize: 13, fontWeight: "700" },
  listCard: { borderWidth: 1, borderRadius: 16, overflow: "hidden" },
  emptyBox: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    gap: 12,
  },
  emptyTitle: { fontSize: 15, fontWeight: "700" },
  emptyCta: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  memberItemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 4,
  },
  memberName: { fontSize: 14, fontWeight: "600" },
  memberMeta: { fontSize: 12 },
  smallDangerBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  smallDangerText: { fontSize: 12, fontWeight: "700" },
  leaveBtn: {
    marginTop: 6,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  settingsActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  settingsActionText: { fontSize: 14, fontWeight: "700" },
  confirmRow: { gap: 10 },
  confirmText: { fontSize: 13, fontWeight: "700" },
  errorText: { fontSize: 14, fontWeight: "600", marginTop: 12 },
  endedPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  endedPillText: { fontSize: 11, fontWeight: "700" },
  endedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  endedBannerText: { fontSize: 12, fontWeight: "600", flex: 1 },
  leftSection: {
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 4,
    gap: 8,
  },
  leftSectionTitle: { fontSize: 12, fontWeight: "700" },
  hintText: { fontSize: 12, textAlign: "center" },
  budgetHeroCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 6,
  },
  budgetHeroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  budgetHeroLabel: {
    color: "#A5D8DC",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  budgetHeroValue: { color: "#F4FAFA", fontSize: 22, fontWeight: "800" },
  budgetHeroSub: { color: "#86B9BE", fontSize: 12 },
  sectionSubTitle: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  budgetItem: { gap: 6 },
  budgetItemHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  budgetItemTitle: { fontSize: 14, fontWeight: "700", flex: 1 },
  budgetRightCluster: { flexDirection: "row", alignItems: "center", gap: 6 },
  budgetStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  budgetStatusText: { fontSize: 11, fontWeight: "700" },
  budgetPctText: { fontSize: 12, fontWeight: "700" },
  budgetItemFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  settleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 4,
  },
  settleAmt: { fontSize: 13, fontWeight: "700" },
  tripTxnHeaderActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  fab: {
    position: "absolute",
    right: 18,
    bottom: 24,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
});
