import type { UpsertTransactionRequestDTO, TransactionType } from '../types/transaction';
import type { UpsertCategoryRequestDTO } from '../types/category';

export function mapTransactionToUpsertDTO(input: {
  type: TransactionType;
  amount: number;
  category: string;
  date: string;
  note?: string;
}): UpsertTransactionRequestDTO {
  return {
    type: input.type,
    amount: Number(input.amount),
    category: input.category.trim(),
    date: input.date.trim(),
    note: (input.note ?? '').trim(),
  };
}

export function mapCategoryToUpsertDTO(input: {
  name: string;
  type: TransactionType;
  icon?: string;
}): UpsertCategoryRequestDTO {
  return {
    name: input.name.trim(),
    type: input.type,
    icon: (input.icon ?? '').trim(),
  };
}
