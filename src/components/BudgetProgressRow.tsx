import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CategoryIcon } from './CategoryIcon';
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
  const barColor =
    pct > 90 ? theme.expense : pct >= 70 ? theme.warning : theme.income;
  const clampedWidth = Math.min(100, Math.max(0, pct));
  const title = item.budget.category_id ? item.category_name || 'Category' : t.overallBudget;
  const isOver = item.remaining < 0;

  const inner = (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <View style={styles.left}>
          <View style={[styles.iconWell, { backgroundColor: theme.surface }]}>
            <CategoryIcon
              icon={item.category_icon}
              categoryName={title}
              type="expense"
              size={16}
              color={barColor}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
            <Text style={[styles.periodTag, { color: theme.textMuted }]}>
              {item.budget.period === 'yearly' ? t.yearly : t.monthly}
            </Text>
          </View>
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
  left: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  iconWell: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '700' },
  periodTag: { fontSize: 12, fontWeight: '600' },
  pctText: { fontSize: 15, fontWeight: '800' },
  track: { height: 9, borderRadius: 99, overflow: 'hidden' },
  fill: { height: 9, borderRadius: 99 },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  meta: { fontSize: 12, fontWeight: '600' },
});
