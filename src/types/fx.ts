export interface FxConversion {
  from: string;
  to: string;
  amount: number;
  rate: number;
  converted: number;
  rate_date: string;
  source: string;
  stale?: boolean;
}

export interface FxCurrency {
  code: string;
  name: string;
}
