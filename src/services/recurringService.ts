import { apiRequest } from './apiClient';
import { getLocalTzOffsetMinutes } from '../utils/dateRange';
import type { RecurringRuleDTO, UpsertRecurringRequestDTO } from '../types/recurring';

export const recurringService = {
  list(): Promise<RecurringRuleDTO[]> {
    const params = new URLSearchParams({ tz_offset: String(getLocalTzOffsetMinutes()) });
    return apiRequest<RecurringRuleDTO[]>(`/api/v1/recurring?${params.toString()}`);
  },

  create(input: UpsertRecurringRequestDTO): Promise<RecurringRuleDTO> {
    return apiRequest<RecurringRuleDTO>('/api/v1/recurring', {
      method: 'POST',
      body: JSON.stringify({
        type: input.type,
        amount: Number(input.amount),
        category_id: input.category_id,
        note: input.note.trim(),
        frequency: input.frequency,
        interval_count: Math.max(1, Math.trunc(input.interval_count || 1)),
        day_of_month: input.day_of_month ?? null,
        start_date: input.start_date,
        end_date: input.end_date || null,
      }),
    });
  },

  update(id: string, input: UpsertRecurringRequestDTO): Promise<RecurringRuleDTO> {
    return apiRequest<RecurringRuleDTO>(`/api/v1/recurring/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({
        type: input.type,
        amount: Number(input.amount),
        category_id: input.category_id,
        note: input.note.trim(),
        frequency: input.frequency,
        interval_count: Math.max(1, Math.trunc(input.interval_count || 1)),
        day_of_month: input.day_of_month ?? null,
        start_date: input.start_date,
        end_date: input.end_date || null,
      }),
    });
  },

  remove(id: string): Promise<void> {
    return apiRequest<void>(`/api/v1/recurring/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
