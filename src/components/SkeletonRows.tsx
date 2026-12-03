import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { ThemePalette } from '../utils/theme';
import { ShimmerBlock } from './Shimmer';

interface SkeletonRowsProps {
  count?: number;
  theme: ThemePalette;
  variant?: 'default' | 'actions';
}

const ROW_TITLE_WIDTHS = ['52%', '40%', '58%', '44%', '49%'] as const;
const ROW_SUB_WIDTHS = ['34%', '28%', '38%', '30%', '35%'] as const;

export function SkeletonRows({ count = 4, theme, variant = 'default' }: SkeletonRowsProps) {
  return (
    <View style={[styles.wrap, { backgroundColor: theme.card, borderColor: theme.border }]}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.row,
            idx < count - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border },
          ]}
        >
          <ShimmerBlock theme={theme} width={40} height={40} borderRadius={12} />
          <View style={styles.lines}>
            <ShimmerBlock
              theme={theme}
              width={ROW_TITLE_WIDTHS[idx % ROW_TITLE_WIDTHS.length]}
              height={13}
              borderRadius={6}
            />
            <ShimmerBlock
              theme={theme}
              width={ROW_SUB_WIDTHS[idx % ROW_SUB_WIDTHS.length]}
              height={10}
              borderRadius={5}
            />
          </View>
          {variant === 'actions' ? (
            <View style={styles.actionPills}>
              <ShimmerBlock theme={theme} width={30} height={30} borderRadius={9} />
              <ShimmerBlock theme={theme} width={30} height={30} borderRadius={9} />
            </View>
          ) : (
            <ShimmerBlock theme={theme} width={72} height={14} borderRadius={6} />
          )}
        </View>
      ))}
    </View>
  );
}

export function SummaryCardSkeleton({
  theme,
  isDesktop = false,
}: {
  theme: ThemePalette;
  isDesktop?: boolean;
}) {
  return (
    <View
      style={[
        styles.heroCard,
        isDesktop && styles.heroCardDesktop,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      <View style={[styles.heroLeft, isDesktop && styles.heroLeftDesktop]}>
        <View style={styles.heroTopRow}>
          <ShimmerBlock theme={theme} width={96} height={12} borderRadius={6} />
          <ShimmerBlock theme={theme} width={72} height={11} borderRadius={6} />
        </View>
        <ShimmerBlock theme={theme} width={170} height={30} borderRadius={8} style={styles.mt4} />
        <ShimmerBlock theme={theme} width="68%" height={11} borderRadius={5} style={styles.mt6} />
        <ShimmerBlock theme={theme} width="100%" height={4} borderRadius={99} style={styles.mt6} />
      </View>

      <View style={[styles.metricRow, isDesktop && styles.metricRowDesktop]}>
        {[0, 1].map((i) => (
          <View
            key={i}
            style={[
              styles.metricTile,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={styles.metricTop}>
              <ShimmerBlock theme={theme} width={22} height={22} borderRadius={11} />
              <ShimmerBlock theme={theme} width={58} height={11} borderRadius={5} />
            </View>
            <ShimmerBlock theme={theme} width="78%" height={18} borderRadius={6} />
            <ShimmerBlock theme={theme} width="46%" height={10} borderRadius={5} />
          </View>
        ))}
      </View>
    </View>
  );
}

const COLUMN_HEIGHTS = [54, 88, 66, 102, 74, 92] as const;
const BAR_WIDTHS = ['82%', '62%', '44%', '28%'] as const;

export function ReportsSkeleton({
  mode,
  theme,
  isDesktop = false,
}: {
  mode: 'daily' | 'monthly' | 'yearly';
  theme: ThemePalette;
  isDesktop?: boolean;
}) {
  return (
    <View style={styles.stack}>
      <SummaryCardSkeleton theme={theme} isDesktop={isDesktop} />

      {mode === 'yearly' ? (
        <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <ShimmerBlock theme={theme} width={140} height={14} borderRadius={6} />
          <View style={styles.columnsRow}>
            {COLUMN_HEIGHTS.map((h, i) => (
              <View key={i} style={styles.columnGroup}>
                <View style={styles.columnBars}>
                  <ShimmerBlock theme={theme} width={12} height={h} borderRadius={5} />
                  <ShimmerBlock theme={theme} width={12} height={Math.round(h * 0.68)} borderRadius={5} />
                </View>
                <ShimmerBlock theme={theme} width={24} height={9} borderRadius={4} />
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <ShimmerBlock theme={theme} width={150} height={14} borderRadius={6} />
          <View style={styles.donutWrap}>
            <View style={styles.donutFrame}>
              <ShimmerBlock theme={theme} width={144} height={144} borderRadius={72} />
              <View style={[styles.donutHole, { backgroundColor: theme.card }]}>
                <ShimmerBlock theme={theme} width={64} height={16} borderRadius={6} />
                <ShimmerBlock theme={theme} width={42} height={10} borderRadius={5} />
              </View>
            </View>
            <View style={styles.donutLegend}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={styles.legendRow}>
                  <ShimmerBlock theme={theme} width={10} height={10} borderRadius={5} />
                  <ShimmerBlock theme={theme} width="44%" height={12} borderRadius={6} />
                  <ShimmerBlock theme={theme} width={54} height={12} borderRadius={6} />
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <ShimmerBlock theme={theme} width={120} height={14} borderRadius={6} />
        <View style={styles.barsWrap}>
          {BAR_WIDTHS.map((w, i) => (
            <View key={i} style={styles.barItem}>
              <View style={styles.barLabelRow}>
                <ShimmerBlock theme={theme} width={92} height={12} borderRadius={6} />
                <ShimmerBlock theme={theme} width={60} height={12} borderRadius={6} />
              </View>
              <ShimmerBlock theme={theme} width={w} height={8} borderRadius={99} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

export function BudgetsSkeleton({ theme }: { theme: ThemePalette }) {
  return (
    <View style={styles.stack}>
      <View style={[styles.heroCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.heroTopRow}>
          <ShimmerBlock theme={theme} width={128} height={12} borderRadius={6} />
          <ShimmerBlock theme={theme} width={42} height={14} borderRadius={6} />
        </View>
        <ShimmerBlock theme={theme} width={196} height={26} borderRadius={8} />
        <ShimmerBlock theme={theme} width="100%" height={8} borderRadius={99} />
        <ShimmerBlock theme={theme} width={132} height={11} borderRadius={5} />
      </View>

      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <View style={styles.budgetTop}>
            <View style={styles.budgetLeft}>
              <ShimmerBlock theme={theme} width={38} height={38} borderRadius={11} />
              <View style={styles.lines}>
                <ShimmerBlock theme={theme} width="46%" height={13} borderRadius={6} />
                <ShimmerBlock theme={theme} width="26%" height={10} borderRadius={5} />
              </View>
            </View>
            <ShimmerBlock theme={theme} width={64} height={22} borderRadius={99} />
          </View>
          <ShimmerBlock theme={theme} width="100%" height={9} borderRadius={99} />
          <View style={styles.heroTopRow}>
            <ShimmerBlock theme={theme} width={116} height={11} borderRadius={5} />
            <ShimmerBlock theme={theme} width={88} height={11} borderRadius={5} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function SettingsSkeleton({
  theme,
  isDesktop = false,
}: {
  theme: ThemePalette;
  isDesktop?: boolean;
}) {
  return (
    <View style={styles.stack}>
      <View style={[styles.settingsTwoCol, isDesktop && styles.settingsTwoColDesktop]}>
        {[0, 1].map((i) => (
          <View
            key={i}
            style={[
              styles.sectionCard,
              isDesktop && styles.flex1,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <ShimmerBlock theme={theme} width={104} height={14} borderRadius={6} />
            <ShimmerBlock theme={theme} width="100%" height={40} borderRadius={12} />
          </View>
        ))}
      </View>

      {[0, 1].map((i) => (
        <View
          key={i}
          style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <ShimmerBlock theme={theme} width={132} height={14} borderRadius={6} />
          <View style={styles.chipRow}>
            {[0, 1, 2, 3].map((j) => (
              <ShimmerBlock key={j} theme={theme} width={68} height={34} borderRadius={10} />
            ))}
          </View>
        </View>
      ))}

      <SkeletonRows count={2} theme={theme} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: 12 },
  lines: { flex: 1, gap: 7 },
  actionPills: { flexDirection: 'row', gap: 6 },
  stack: { gap: 14 },
  flex1: { flex: 1 },
  mt4: { marginTop: 4 },
  mt6: { marginTop: 6 },
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 12,
    marginBottom: 14,
  },
  heroCardDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingVertical: 20,
    gap: 20,
  },
  heroLeft: { gap: 4 },
  heroLeftDesktop: { flex: 1.2 },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  metricRow: { flexDirection: 'row', gap: 10 },
  metricRowDesktop: { flex: 1.3 },
  metricTile: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  metricTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  columnsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 124,
    paddingTop: 8,
  },
  columnGroup: { alignItems: 'center', gap: 8 },
  columnBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  donutWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 18,
    paddingVertical: 4,
  },
  donutFrame: {
    width: 144,
    height: 144,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutHole: {
    position: 'absolute',
    width: 102,
    height: 102,
    borderRadius: 51,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  donutLegend: { flex: 1, minWidth: 160, gap: 12 },
  legendRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  barsWrap: { gap: 12 },
  barItem: { gap: 6 },
  barLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  budgetTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  budgetLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  settingsTwoCol: { gap: 12 },
  settingsTwoColDesktop: { flexDirection: 'row' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
