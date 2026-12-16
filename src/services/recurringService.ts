import { apiRequest } from "./apiClient";
import { getLocalTzOffsetMinutes } from "../utils/dateRange";
import type {
  EditRecurringScopeRequestDTO,
  EditRecurringScopeResponseDTO,
  PendingRecurringResponseDTO,
  RecurringListResponseDTO,
  RecurringOccurrencesResponseDTO,
  RecurringPreviewDTO,
  RecurringRuleDTO,
  SalaryPresetRequestDTO,
  SalaryPresetResponseDTO,
  UpsertRecurringRequestDTO,
} from "../types/recurring";

export const recurringService = {
  async list(
    tzOffset = getLocalTzOffsetMinutes(),
    accountId?: string | null,
  ): Promise<RecurringListResponseDTO> {
    const params = new URLSearchParams({ tz_offset: String(tzOffset) });
    if (accountId && accountId !== "all") {
      params.set("account_id", accountId);
    }
    const raw = await apiRequest<RecurringListResponseDTO | RecurringRuleDTO[]>(
      `/api/v1/recurring?${params.toString()}`,
    );
    if (Array.isArray(raw)) {
      return { items: raw, pending_recurring_count: 0 };
    }
    return {
      items: Array.isArray(raw?.items) ? raw.items : [],
      pending_recurring_count: Number(raw?.pending_recurring_count ?? 0),
    };
  },

  preview(
    days = 30,
    tzOffset = getLocalTzOffsetMinutes(),
  ): Promise<RecurringPreviewDTO[]> {
    const params = new URLSearchParams({
      tz_offset: String(tzOffset),
      days: String(days),
    });
    return apiRequest<RecurringPreviewDTO[]>(
      `/api/v1/recurring/preview?${params.toString()}`,
    );
  },

  listPending(
    tzOffset = getLocalTzOffsetMinutes(),
  ): Promise<PendingRecurringResponseDTO> {
    const params = new URLSearchParams({ tz_offset: String(tzOffset) });
    return apiRequest<PendingRecurringResponseDTO>(
      `/api/v1/recurring/pending?${params.toString()}`,
    );
  },

  skip(id: string, occurrenceDate: string): Promise<RecurringRuleDTO> {
    return apiRequest<RecurringRuleDTO>(
      `/api/v1/recurring/${encodeURIComponent(id)}/skip`,
      {
        method: "POST",
        body: JSON.stringify({ occurrence_date: occurrenceDate }),
      },
    );
  },

  snooze(
    id: string,
    occurrenceDate: string,
    days: number,
  ): Promise<RecurringRuleDTO> {
    return apiRequest<RecurringRuleDTO>(
      `/api/v1/recurring/${encodeURIComponent(id)}/snooze`,
      {
        method: "POST",
        body: JSON.stringify({
          occurrence_date: occurrenceDate,
          days: Math.min(30, Math.max(1, Math.trunc(days))),
        }),
      },
    );
  },

  confirm(id: string, occurrenceDate: string): Promise<RecurringRuleDTO> {
    return apiRequest<RecurringRuleDTO>(
      `/api/v1/recurring/${encodeURIComponent(id)}/confirm`,
      {
        method: "POST",
        body: JSON.stringify({ occurrence_date: occurrenceDate }),
      },
    );
  },

  editScope(
    id: string,
    input: EditRecurringScopeRequestDTO,
  ): Promise<EditRecurringScopeResponseDTO> {
    return apiRequest<EditRecurringScopeResponseDTO>(
      `/api/v1/recurring/${encodeURIComponent(id)}/edit-scope`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
  },

  getOccurrences(
    id: string,
    from?: string,
    to?: string,
    tzOffset = getLocalTzOffsetMinutes(),
  ): Promise<RecurringOccurrencesResponseDTO> {
    const params = new URLSearchParams({ tz_offset: String(tzOffset) });
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return apiRequest<RecurringOccurrencesResponseDTO>(
      `/api/v1/recurring/${encodeURIComponent(id)}/occurrences?${params.toString()}`,
    );
  },

  create(input: UpsertRecurringRequestDTO): Promise<RecurringRuleDTO> {
    return apiRequest<RecurringRuleDTO>("/api/v1/recurring", {
      method: "POST",
      body: JSON.stringify({
        ...(input.account_id !== undefined
          ? { account_id: input.account_id }
          : {}),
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

  update(
    id: string,
    input: UpsertRecurringRequestDTO,
  ): Promise<RecurringRuleDTO> {
    return apiRequest<RecurringRuleDTO>(
      `/api/v1/recurring/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify({
          ...(input.account_id !== undefined
            ? { account_id: input.account_id }
            : {}),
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
      },
    );
  },

  remove(id: string): Promise<void> {
    return apiRequest<void>(`/api/v1/recurring/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  createSalaryPreset(
    input: SalaryPresetRequestDTO,
  ): Promise<SalaryPresetResponseDTO> {
    return apiRequest<SalaryPresetResponseDTO>(
      "/api/v1/recurring/presets/salary",
      {
        method: "POST",
        body: JSON.stringify({
          amount: Number(input.amount),
          day_of_month: Math.min(
            31,
            Math.max(1, Math.trunc(input.day_of_month || 1)),
          ),
          ...(input.start_date ? { start_date: input.start_date } : {}),
          ...(input.note ? { note: input.note.trim() } : {}),
          ...(input.language ? { language: input.language } : {}),
        }),
      },
    );
  },
};
