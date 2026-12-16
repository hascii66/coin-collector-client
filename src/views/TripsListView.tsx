import React, { useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { AppButton, AppCard } from "../components/common";
import { CreateTripSheet } from "../components/CreateTripSheet";
import { SkeletonRows } from "../components/SkeletonRows";
import { isTripEnded } from "../hooks/useTripDetail";
import { formatCurrency } from "../utils/format";
import type { Trip, TripSummary, UpsertTripRequest } from "../types/trip";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

interface TripsListViewProps {
  trips: TripSummary[];
  loading: boolean;
  error: string | null;
  defaultBaseCurrency: string;
  theme: ThemePalette;
  t: Translations;
  isDesktop: boolean;
  onSelectTrip: (tripId: string) => void;
  onCreateTrip: (input: UpsertTripRequest) => Promise<Trip | null>;
  onRefresh?: () => void;
}

export function TripsListView({
  trips,
  loading,
  error,
  defaultBaseCurrency,
  theme,
  t,
  isDesktop,
  onSelectTrip,
  onCreateTrip,
  onRefresh,
}: TripsListViewProps) {
  const [createOpen, setCreateOpen] = useState(false);
  // Soft-deleted trips (is_active === false) never appear in default lists; ended trips remain visible read-only.
  const visibleTrips = trips.filter((tr) => tr.is_active !== false);

  const handleCreate = async (input: UpsertTripRequest): Promise<boolean> => {
    const created = await onCreateTrip(input);
    if (created) {
      onSelectTrip(created.id);
      return true;
    }
    return false;
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.ground }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop && styles.scrollContentDesktop,
        ]}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={loading && trips.length > 0}
              onRefresh={onRefresh}
              tintColor={theme.actionInk}
            />
          ) : undefined
        }
      >
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: theme.text }]}>
              {t.tripsTitle}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {t.tripsSubtitle}
            </Text>
          </View>
          <AppButton
            label={t.createTrip}
            icon="plus"
            theme={theme}
            onPress={() => setCreateOpen(true)}
          />
        </View>

        {error ? (
          <View
            style={[
              styles.errorBox,
              {
                backgroundColor: theme.expenseSoft,
                borderColor: theme.expense,
              },
            ]}
          >
            <Text style={[styles.errorText, { color: theme.expense }]}>
              {error}
            </Text>
          </View>
        ) : null}

        {loading && visibleTrips.length === 0 ? (
          <SkeletonRows count={4} theme={theme} />
        ) : visibleTrips.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View
              style={[
                styles.emptyIconWrap,
                { backgroundColor: theme.actionSoft },
              ]}
            >
              <Feather name="map" size={26} color={theme.actionInk} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              {t.noTripsTitle}
            </Text>
            <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
              {t.noTripsBody}
            </Text>
            <AppButton
              label={t.createTrip}
              icon="plus"
              size="lg"
              theme={theme}
              onPress={() => setCreateOpen(true)}
              style={styles.emptyBtn}
            />
          </View>
        ) : (
          <View style={styles.list}>
            {visibleTrips.map((trip) => {
              const hasBudget =
                typeof trip.budget_amount === "number" &&
                trip.budget_amount > 0;
              const pct = hasBudget
                ? Math.min(
                    100,
                    Math.round(
                      (trip.spent_base / (trip.budget_amount as number)) * 100,
                    ),
                  )
                : 0;
              const overBudget =
                hasBudget && trip.spent_base > (trip.budget_amount as number);
              const ended = isTripEnded(trip);

              return (
                <AppCard
                  key={trip.id}
                  theme={theme}
                  onPress={() => onSelectTrip(trip.id)}
                  style={styles.card}
                >
                  <View style={styles.cardTop}>
                    <View style={styles.cardTitleWrap}>
                      <Text
                        numberOfLines={1}
                        style={[styles.cardTitle, { color: theme.text }]}
                      >
                        {trip.name}
                      </Text>
                      <Text
                        style={[
                          styles.cardDates,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {trip.start_date}
                        {trip.end_date ? ` → ${trip.end_date}` : ""}
                      </Text>
                    </View>
                    <View style={styles.pillRow}>
                      <View
                        style={[
                          styles.statusPill,
                          {
                            backgroundColor: ended
                              ? theme.expenseSoft
                              : theme.actionSoft,
                            borderColor: ended ? theme.expense : theme.action,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.currencyPillText,
                            { color: ended ? theme.expense : theme.actionInk },
                          ]}
                        >
                          {ended ? t.tripEndedBadge : t.tripActiveBadge}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.currencyPill,
                          { backgroundColor: theme.surface },
                        ]}
                      >
                        <Text
                          style={[
                            styles.currencyPillText,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {trip.base_currency}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.cardStats}>
                    <View style={styles.memberRow}>
                      <View
                        style={[
                          styles.avatarBadge,
                          {
                            backgroundColor: theme.surface,
                            borderColor: theme.border,
                          },
                        ]}
                      >
                        <Feather
                          name="users"
                          size={12}
                          color={theme.textSecondary}
                        />
                      </View>
                      <Text
                        style={[
                          styles.statText,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {trip.member_count} {t.memberCountLabel}
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.spentText,
                        { color: theme.text, fontVariant: ["tabular-nums"] },
                      ]}
                    >
                      {t.spentLabel}:{" "}
                      {formatCurrency(trip.spent_base, trip.base_currency)}
                    </Text>
                  </View>

                  {hasBudget ? (
                    <View style={styles.budgetWrap}>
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
                              width: `${pct}%`,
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
                          {
                            color: overBudget ? theme.expense : theme.textMuted,
                            fontVariant: ["tabular-nums"],
                          },
                        ]}
                      >
                        {formatCurrency(trip.spent_base, trip.base_currency)} /{" "}
                        {formatCurrency(
                          trip.budget_amount as number,
                          trip.base_currency,
                        )}
                      </Text>
                    </View>
                  ) : null}
                </AppCard>
              );
            })}
          </View>
        )}
      </ScrollView>

      <CreateTripSheet
        visible={createOpen}
        defaultBaseCurrency={defaultBaseCurrency}
        submitError={error}
        theme={theme}
        t={t}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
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
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  headerText: { flex: 1, gap: 2 },
  title: { fontSize: 22, fontWeight: "800", letterSpacing: -0.4 },
  subtitle: { fontSize: 13 },
  headerCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  headerCtaText: { fontSize: 13, fontWeight: "700" },
  errorBox: { borderWidth: 1, borderRadius: 12, padding: 12 },
  errorText: { fontSize: 13, fontWeight: "600" },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 28,
    alignItems: "center",
    gap: 10,
  },
  emptyIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 17, fontWeight: "700", textAlign: "center" },
  emptyBody: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    maxWidth: 320,
  },
  emptyBtn: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  emptyBtnText: { fontSize: 14, fontWeight: "700" },
  list: { gap: 12 },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  cardTitleWrap: { flex: 1, gap: 3 },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  cardDates: { fontSize: 12 },
  pillRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  currencyPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  currencyPillText: { fontSize: 11, fontWeight: "800" },
  cardStats: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  memberRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  avatarBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  statText: { fontSize: 12, fontWeight: "600" },
  spentText: { fontSize: 14, fontWeight: "700" },
  budgetWrap: { gap: 4 },
  progressTrack: { height: 6, borderRadius: 3, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 3 },
  budgetCaption: { fontSize: 11, textAlign: "right" },
});
