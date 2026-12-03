import type { AppLanguage } from '../types/settings';
import type { TransactionDTO } from '../types/transaction';

export function formatCurrency(amount: number, currency: string, lang: AppLanguage = 'en'): string {
  const locale = lang === 'th' ? 'th-TH' : 'en-US';
  const zeroDec = currency === 'JPY' || currency === 'KRW';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: zeroDec ? 0 : 2,
      maximumFractionDigits: zeroDec ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(zeroDec ? 0 : 2)}`;
  }
}

export function effectiveBaseAmount(tx: Pick<TransactionDTO, 'amount' | 'base_amount'>): number {
  return tx.base_amount && tx.base_amount > 0 ? tx.base_amount : tx.amount;
}

export function isForeignCurrencyTx(
  tx: Pick<TransactionDTO, 'currency' | 'exchange_rate'>,
  baseCurrency: string
): boolean {
  const txCurr = (tx.currency ?? '').trim().toUpperCase();
  if (!txCurr) return false;
  return txCurr !== baseCurrency.trim().toUpperCase() || (tx.exchange_rate !== undefined && tx.exchange_rate !== 1);
}

// Formats converted multi-currency amounts such as "¥10,000 ≈ $68.50" (or single currency when same as base).
export function formatTransactionAmount(
  tx: Pick<TransactionDTO, 'type' | 'amount' | 'currency' | 'original_amount' | 'exchange_rate' | 'base_amount'>,
  baseCurrency: string,
  lang: AppLanguage = 'en'
): { primary: string; secondary?: string } {
  const sign = tx.type === 'income' ? '+' : '-';
  const baseAmt = effectiveBaseAmount(tx);
  const txCurr = (tx.currency ?? '').trim().toUpperCase();
  const origAmt = tx.original_amount && tx.original_amount > 0 ? tx.original_amount : baseAmt;

  if (isForeignCurrencyTx(tx, baseCurrency)) {
    return {
      primary: `${sign}${formatCurrency(origAmt, txCurr, lang)}`,
      secondary: `≈ ${formatCurrency(baseAmt, baseCurrency, lang)}`,
    };
  }
  return {
    primary: `${sign}${formatCurrency(baseAmt, baseCurrency, lang)}`,
  };
}
