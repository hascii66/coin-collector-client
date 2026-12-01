import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { formatCurrency } from '../utils/format';
import type { AppLanguage } from '../types/settings';
import type { Translations } from '../utils/i18n';
import type { ThemePalette } from '../utils/theme';

interface SummaryCardProps {
  income: number;
  expense: number;
  balance: number;
  currency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  subtitle?: string;
  incomeCount?: number;
  expenseCount?: number;
  isDesktop?: boolean;
}

export function SummaryCard({
  income,
  expense,
  balance,
  currency,
  lang,
  theme,
  t,
  subtitle,
  incomeCount,
  expenseCount,
  isDesktop = false,
}: SummaryCardProps) {
  const countLabel = (n: number) => `${n} ${n === 1 ? t.entrySingle : t.entryPlural}`;

  return (
    <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
      <View
        style={[
          styles.primaryCard,
          { backgroundColor: theme.card, borderColor: theme.border },
          isDesktop && { flex: 1.35 },
        ]}
      >
        <View style={styles.cardHeader}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>{t.netBalance}</Text>
          <View
            style={[
              styles.iconPill,
              { backgroundColor: balance >= 0 ? theme.incomeSoft : theme.expenseSoft },
            ]}
          >
            <Feather
              name={balance >= 0 ? 'trending-up' : 'trending-down'}
              size={15}
              color={balance >= 0 ? theme.income : theme.expense}
            />
          </View>
        </View>
        <Text
          style={[
            styles.primaryValue,
            { color: theme.text, fontVariant: ['tabular-nums'] },
          ]}
        >
          {formatCurrency(balance, currency, lang)}
        </Text>
        {subtitle ? (
          <Text style={[styles.subText, { color: theme.textMuted }]}>{subtitle}</Text>
        ) : null}
      </View>

      <View style={[styles.subRow, isDesktop && { flex: 1.85 }]}>
        <View style={[styles.secondaryCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>{t.moneyIn}</Text>
            <View style={[styles.iconPill, { backgroundColor: theme.incomeSoft }]}>
              <Feather name="arrow-down-left" size={14} color={theme.income} />
            </View>
          </View>
          <Text
            style={[
              styles.secondaryValue,
              { color: theme.income, fontVariant: ['tabular-nums'] },
            ]}
          >
            +{formatCurrency(income, currency, lang)}
          </Text>
          {incomeCount !== undefined ? (
            <Text style={[styles.subText, { color: theme.textMuted }]}>
              {countLabel(incomeCount)}
            </Text>
          ) : null}
        </View>

        <View style={[styles.secondaryCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>{t.moneyOut}</Text>
            <View style={[styles.iconPill, { backgroundColor: theme.expenseSoft }]}>
              <Feather name="arrow-up-right" size={14} color={theme.expense} />
            </View>
          </View>
          <Text
            style={[
              styles.secondaryValue,
              { color: theme.expense, fontVariant: ['tabular-nums'] },
            ]}
          >
            -{formatCurrency(expense, currency, lang)}
          </Text>
          {expenseCount !== undefined ? (
            <Text style={[styles.subText, { color: theme.textMuted }]}>
              {countLabel(expenseCount)}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 12, marginBottom: 16 },
  gridDesktop: { flexDirection: 'row', alignItems: 'stretch' },
  primaryCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 18,
    justifyContent: 'space-between',
  },
  subRow: { flexDirection: 'row', gap: 12 },
  secondaryCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
    justifyContent: 'space-between',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconPill: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 13, fontWeight: '600' },
  primaryValue: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  secondaryValue: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  subText: { fontSize: 12, marginTop: 6 },
});
