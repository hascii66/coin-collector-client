import type { AppLanguage } from '../types/settings';

export function formatCurrency(amount: number, currency: string, lang: AppLanguage = 'en'): string {
  const locale = lang === 'th' ? 'th-TH' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}
