import { apiRequest } from "./apiClient";
import type {
  BudgetDTO,
  BudgetListResponseDTO,
  UpsertBudgetRequestDTO,
} from "../types/budget";

export const budgetService = {
  list(month: string, firstDay: number): Promise<BudgetListResponseDTO> {
    const params = new URLSearchParams({ month, first_day: String(firstDay) });
    return apiRequest<BudgetListResponseDTO>(
      `/api/v1/budgets?${params.toString()}`,
    );
  },

  create(input: UpsertBudgetRequestDTO): Promise<BudgetDTO> {
    return apiRequest<BudgetDTO>("/api/v1/budgets", {
      method: "POST",
      body: JSON.stringify({
        category_id: input.category_id,
        amount: Number(input.amount),
        period: input.period,
        ...(input.start_date ? { start_date: input.start_date } : {}),
      }),
    });
  },

  update(id: string, input: UpsertBudgetRequestDTO): Promise<BudgetDTO> {
    return apiRequest<BudgetDTO>(`/api/v1/budgets/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({
        category_id: input.category_id,
        amount: Number(input.amount),
        period: input.period,
        ...(input.start_date ? { start_date: input.start_date } : {}),
      }),
    });
  },

  remove(id: string): Promise<void> {
    return apiRequest<void>(`/api/v1/budgets/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
