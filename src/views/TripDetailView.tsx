import React, { useCallback, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { CreateTripSheet } from "../components/CreateTripSheet";
import { InviteMemberSheet } from "../components/InviteMemberSheet";
import { SkeletonRows } from "../components/SkeletonRows";
import { TransactionFormModal } from "../components/TransactionFormModal";
import { TripTransactionDetailSheet } from "../components/TripTransactionDetailSheet";
import { TripTransactionRow } from "../components/TripTransactionRow";
import { useDisplayCurrency } from "../hooks/useDisplayCurrency";
import { useTripDetail } from "../hooks/useTripDetail";
import { useTripMembers } from "../hooks/useTripMembers";
import { useTripTransactions } from "../hooks/useTripTransactions";
import { SUPPORTED_CURRENCIES, type AppLanguage } from "../types/settings";
import type { CategoryDTO } from "../types/category";
import type {
  TripTransaction,
  UpsertTripRequest,
  UpsertTripTransactionRequest,
} from "../types/trip";
import { formatCurrency } from "../utils/format";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

type TripTab = "transactions" | "members" | "settings";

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
}: TripDetailViewProps) {
  const [activeTab, setActiveTab] = useState<TripTab>("transactions");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editTripOpen, setEditTripOpen] = useState(false);
  const [confirmDeleteTrip, setConfirmDeleteTrip] = useState(false);
  const [txnModalOpen, setTxnModalOpen] = useState(false);
  const [editingTxn, setEditingTxn] = useState<TripTransaction | null>(null);
  const [selectedTxn, setSelectedTxn] = useState<TripTransaction | null>(null);
  const [showCurrencyMenu, setShowCurrencyMenu] = useState(false);

  const detailVm = useTripDetail(tripId, true);

  const handleMutated = useCallback(() => {
    void detailVm.refresh();
    onTripChanged();
  }, [detailVm.refresh, onTripChanged]);

  const txnsVm = useTripTransactions(tripId, true, handleMutated);
  const membersVm = useTripMembers(tripId, handleMutated);

  const trip = detailVm.detail;
  const isOwner = Boolean(trip && trip.owner_user_id === currentUserId);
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

  const handleLeaveTrip = async () => {
    const myMember = (detailVm.members || []).find(
      (m) => m.user_id === currentUserId,
    );
    if (!myMember) return;
    const ok = await membersVm.remove(myMember.id);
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
        <Pressable onPress={onBack} style={styles.backRow}>
          <Feather name="arrow-left" size={18} color={theme.actionInk} />
          <Text style={[styles.backText, { color: theme.actionInk }]}>
            {t.navTrips}
          </Text>
        </Pressable>
        <Text style={[styles.errorText, { color: theme.expense }]}>
          {detailVm.error || t.emptyTransactionsTitle}
        </Text>
      </View>
    );
  }

  const members = trip.members || [];
  const acceptedMembers = members.filter((m) => m.status === "accepted");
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
    { key: "members", label: t.membersTab },
    ...(isOwner ? [{ key: "settings" as const, label: t.settingsTab }] : []),
  ];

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
            <Pressable
              accessibilityRole="button"
              onPress={onBack}
              style={styles.backRow}
            >
              <Feather name="arrow-left" size={18} color={theme.actionInk} />
              <Text style={[styles.backText, { color: theme.actionInk }]}>
                {t.navTrips}
              </Text>
            </Pressable>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor:
                    detailVm.realtimeStatus === "live"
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
                      detailVm.realtimeStatus === "live"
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
                      detailVm.realtimeStatus === "live"
                        ? theme.income
                        : detailVm.realtimeStatus === "offline"
                          ? theme.warningText
                          : theme.textSecondary,
                  },
                ]}
              >
                {detailVm.realtimeStatus === "live"
                  ? t.realtimeLive
                  : detailVm.realtimeStatus === "offline"
                    ? t.realtimeOffline
                    : t.realtimePolling}
              </Text>
            </View>
          </View>

          <View style={styles.topActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowCurrencyMenu((v) => !v)}
              style={[
                styles.currencyPillBtn,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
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
                size={13}
                color={theme.actionInk}
              />
            </Pressable>

            {isOwner && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setInviteOpen(true)}
                style={[
                  styles.inviteBtn,
                  { backgroundColor: theme.actionSoft },
                ]}
              >
                <Feather name="user-plus" size={14} color={theme.actionInk} />
                <Text
                  style={[styles.inviteBtnText, { color: theme.actionInk }]}
                >
                  {t.inviteMember}
                </Text>
              </Pressable>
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
            {SUPPORTED_CURRENCIES.map((code) => {
              const active = displayVm.displayCurrency === code;
              return (
                <Pressable
                  key={code}
                  onPress={() => {
                    displayVm.setDisplayCurrency(code);
                    setShowCurrencyMenu(false);
                  }}
                  style={[
                    styles.chip,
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
                      styles.chipText,
                      { color: active ? theme.actionInk : theme.text },
                    ]}
                  >
                    {code}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <View
          style={[
            styles.heroCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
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
        </View>

        <View style={[styles.segmented, { backgroundColor: theme.surface }]}>
          {visibleTabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[
                  styles.segBtn,
                  active && {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                    borderWidth: 1,
                  },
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
            <View style={styles.filterBar}>
              <TextInput
                style={[
                  styles.dateFilterInput,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                placeholder={t.startDateLabel}
                placeholderTextColor={theme.textMuted}
                value={txnsVm.from}
                onChangeText={txnsVm.setFrom}
              />
              <TextInput
                style={[
                  styles.dateFilterInput,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                placeholder={t.endDateLabel}
                placeholderTextColor={theme.textMuted}
                value={txnsVm.to}
                onChangeText={txnsVm.setTo}
              />
              {(txnsVm.from || txnsVm.to) && (
                <Pressable
                  onPress={txnsVm.clearFilters}
                  style={[styles.clearFilterBtn, { borderColor: theme.border }]}
                >
                  <Feather name="x" size={14} color={theme.textSecondary} />
                </Pressable>
              )}
              {isDesktop && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setEditingTxn(null);
                    setTxnModalOpen(true);
                  }}
                  style={[styles.addTxnBtn, { backgroundColor: theme.action }]}
                >
                  <Feather name="plus" size={15} color={theme.actionText} />
                  <Text
                    style={[styles.addTxnText, { color: theme.actionText }]}
                  >
                    {t.newTransaction}
                  </Text>
                </Pressable>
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
                <Pressable
                  onPress={() => {
                    setEditingTxn(null);
                    setTxnModalOpen(true);
                  }}
                  style={[styles.emptyCta, { backgroundColor: theme.action }]}
                >
                  <Text
                    style={[styles.addTxnText, { color: theme.actionText }]}
                  >
                    {t.newTransaction}
                  </Text>
                </Pressable>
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
            {members.map((m) => {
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
                      onPress={() => void membersVm.remove(m.id)}
                      style={[
                        styles.smallDangerBtn,
                        { backgroundColor: theme.expenseSoft },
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

            {!isOwner && (
              <Pressable
                onPress={() => void handleLeaveTrip()}
                style={[
                  styles.leaveBtn,
                  { backgroundColor: theme.expenseSoft },
                ]}
              >
                <Text
                  style={[styles.smallDangerText, { color: theme.expense }]}
                >
                  {t.leaveTrip}
                </Text>
              </Pressable>
            )}
          </View>
        )}

        {activeTab === "settings" && isOwner && (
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
            <Pressable
              onPress={() => setEditTripOpen(true)}
              style={[
                styles.settingsActionBtn,
                { backgroundColor: theme.actionSoft },
              ]}
            >
              <Feather name="edit-2" size={16} color={theme.actionInk} />
              <Text
                style={[styles.settingsActionText, { color: theme.actionInk }]}
              >
                {t.editTrip}
              </Text>
            </Pressable>

            {!confirmDeleteTrip ? (
              <Pressable
                onPress={() => setConfirmDeleteTrip(true)}
                style={[
                  styles.settingsActionBtn,
                  { backgroundColor: theme.expenseSoft },
                ]}
              >
                <Feather name="trash-2" size={16} color={theme.expense} />
                <Text
                  style={[styles.settingsActionText, { color: theme.expense }]}
                >
                  {t.deleteTrip}
                </Text>
              </Pressable>
            ) : (
              <View style={styles.confirmRow}>
                <Text style={[styles.confirmText, { color: theme.expense }]}>
                  {t.confirmDelete}
                </Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Pressable
                    onPress={() => setConfirmDeleteTrip(false)}
                    style={[
                      styles.chip,
                      {
                        borderColor: theme.border,
                        backgroundColor: theme.surface,
                      },
                    ]}
                  >
                    <Text
                      style={{ color: theme.textSecondary, fontWeight: "600" }}
                    >
                      {t.cancel}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handleDeleteTrip()}
                    style={[
                      styles.chip,
                      {
                        borderColor: theme.expense,
                        backgroundColor: theme.expense,
                      },
                    ]}
                  >
                    <Text style={{ color: "#fff", fontWeight: "700" }}>
                      {t.delete}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {activeTab === "transactions" && !isDesktop && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.newTransaction}
          onPress={() => {
            setEditingTxn(null);
            setTxnModalOpen(true);
          }}
          style={[styles.fab, { backgroundColor: theme.action }]}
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
        }}
        tripMode
        tripBaseCurrency={trip.base_currency}
        tripMembers={members}
        recorderUserId={currentUserId}
        editingTripTxn={editingTxn}
        onSubmitTrip={handleSubmitTxn}
        onDelete={
          editingTxn
            ? async (id) => {
                await handleDeleteTxn(id);
              }
            : undefined
        }
        onLookupTripRate={displayVm.getRate}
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
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  topLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 4,
  },
  backText: { fontSize: 14, fontWeight: "700" },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: "700" },
  topActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  currencyPillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  currencyPillLabel: { fontSize: 12 },
  currencyPillCode: { fontSize: 12, fontWeight: "800" },
  inviteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  inviteBtnText: { fontSize: 12, fontWeight: "700" },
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
  segmented: { flexDirection: "row", borderRadius: 12, padding: 4, gap: 4 },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: "center",
  },
  segText: { fontSize: 13, fontWeight: "700" },
  filterBar: { flexDirection: "row", alignItems: "center", gap: 8 },
  dateFilterInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
  },
  clearFilterBtn: { padding: 8, borderRadius: 10, borderWidth: 1 },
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
