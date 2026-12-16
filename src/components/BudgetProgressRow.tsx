import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CategoryIcon } from './CategoryIcon';
import { categoryTintPair, resolveCategoryColor } from '../utils/categoryColors';
import { formatCurrency } from '../utils/format';
import type { BudgetStatusDTO } from '../types/budget';
import type { AppLanguage } from '../types/settings';
import type { Translations } from '../utils/i18n';
import type { ThemePalette } from '../utils/theme';

interface BudgetProgressRowProps {
  item: BudgetStatusDTO;
  currency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  onPress?: () => void;
}

export function BudgetProgressRow({
  item,
  currency,
  lang,
  theme,
  t,
  onPress,
}: BudgetProgressRowProps) {
  const pct = item.percentage;
  const isOver = item.remaining < 0 || pct > 100;
  const isNear = !isOver && pct >= 70;
  const barColor = isOver || pct > 90 ? theme.expense : isNear ? theme.warning : theme.income;
  const pillBg = isOver || pct > 90 ? theme.expenseSoft : isNear ? theme.warningBg : theme.incomeSoft;
  const pillFg = isOver || pct > 90 ? theme.expense : isNear ? theme.warningText : theme.income;
  const statusLabel = isOver
    ? t.statusOverBudget
    : isNear
    ? t.statusNearLimit
    : t.statusOnTrack;

  const clampedWidth = Math.min(100, Math.max(0, pct));
  const title = item.budget.category_id ? item.category_name || t.categoryLabel : t.overallBudget;
  const catColor = resolveCategoryColor(
    item.category_color,
    item.category_icon,
    title,
    'expense'
  );
  const tint = categoryTintPair(catColor, theme.mode);

  const inner = (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <View style={styles.left}>
          <View style={[styles.iconWell, { backgroundColor: tint.bg }]}>
            <CategoryIcon
              icon={item.category_icon}
              categoryName={title}
              type="expense"
              size={16}
              color={tint.fg}
            />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={[styles.title, { color: theme.text }]}>
              {title}
            </Text>
            <Text style={[styles.periodTag, { color: theme.textMuted }]}>
              {item.budget.period === 'yearly' ? t.yearly : t.monthly}
            </Text>
          </View>
        </View>
        <View style={styles.rightCluster}>
          <View style={[styles.statusPill, { backgroundColor: pillBg }]}>
            <Text style={[styles.statusPillText, { color: pillFg }]}>{statusLabel}</Text>
          </View>
          <Text
            style={[
              styles.pctText,
              { color: barColor, fontVariant: ['tabular-nums'] },
            ]}
          >
            {Math.round(pct)}%
          </Text>
        </View>
      </View>

      <View style={[styles.track, { backgroundColor: theme.surface }]}>
        <View style={[styles.fill, { width: `${clampedWidth}%`, backgroundColor: barColor }]} />
      </View>

      <View style={styles.bottomRow}>
        <Text style={[styles.meta, { color: theme.textSecondary, fontVariant: ['tabular-nums'] }]}>
          {t.budgetSpent}: {formatCurrency(item.spent, currency, lang)} /{' '}
          {formatCurrency(item.budget.amount, currency, lang)}
        </Text>
        <Text
          style={[
            styles.meta,
            {
              color: isOver ? theme.expense : theme.textMuted,
              fontWeight: isOver ? '700' : '600',
              fontVariant: ['tabular-nums'],
            },
          ]}
        >
          {isOver
            ? `${t.budgetOver}: ${formatCurrency(Math.abs(item.remaining), currency, lang)}`
            : `${t.budgetRemaining}: ${formatCurrency(item.remaining, currency, lang)}`}
        </Text>
      </View>
    </View>
  );

  if (!onPress) return inner;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [pressed && { opacity: 0.85 }]}>
      {inner}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  left: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 },
  iconWell: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '700' },
  periodTag: { fontSize: 12, fontWeight: '600' },
  rightCluster: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusPill: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  statusPillText: { fontSize: 11, fontWeight: '700' },
  pctText: { fontSize: 14, fontWeight: '800', minWidth: 36, textAlign: 'right' },
  track: { height: 9, borderRadius: 99, overflow: 'hidden' },
  fill: { height: 9, borderRadius: 99 },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  meta: { fontSize: 12, fontWeight: '600' },
});
