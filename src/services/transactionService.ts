import { apiRequest } from './apiClient';
import { getLocalTzOffsetMinutes } from '../utils/dateRange';
import { mapTransactionToUpsertDTO } from '../utils/mappers';
import type {
  TransactionDTO,
  TransactionListResponseDTO,
  UpsertTransactionRequestDTO,
} from '../types/transaction';

export const transactionService = {
  listByMonth(month: string, firstDay: number): Promise<TransactionListResponseDTO> {
    const params = new URLSearchParams({
      month,
      first_day: String(firstDay),
      tz_offset: String(getLocalTzOffsetMinutes()),
    });
    return apiRequest<TransactionListResponseDTO>(`/api/v1/transactions?${params.toString()}`);
  },

  getById(id: string): Promise<TransactionDTO> {
    return apiRequest<TransactionDTO>(`/api/v1/transactions/${encodeURIComponent(id)}`);
  },

  create(input: UpsertTransactionRequestDTO): Promise<TransactionDTO> {
    const payload = mapTransactionToUpsertDTO(input);
    return apiRequest<TransactionDTO>('/api/v1/transactions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, input: UpsertTransactionRequestDTO): Promise<TransactionDTO> {
    const payload = mapTransactionToUpsertDTO(input);
    return apiRequest<TransactionDTO>(`/api/v1/transactions/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  remove(id: string): Promise<void> {
    return apiRequest<void>(`/api/v1/transactions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
