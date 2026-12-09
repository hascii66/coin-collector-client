import { apiRequest } from "./apiClient";
import type { AccountDTO, UpsertAccountRequestDTO } from "../types/account";
import type { TransactionSearchResponseDTO } from "../types/transaction";

export const accountService = {
  list(includeArchived = false): Promise<AccountDTO[]> {
    const qs = includeArchived ? "?include_archived=true" : "";
    return apiRequest<AccountDTO[]>(`/api/v1/accounts${qs}`);
  },

  get(id: string): Promise<AccountDTO> {
    return apiRequest<AccountDTO>(`/api/v1/accounts/${encodeURIComponent(id)}`);
  },

  create(input: UpsertAccountRequestDTO): Promise<AccountDTO> {
    return apiRequest<AccountDTO>("/api/v1/accounts", {
      method: "POST",
      body: JSON.stringify({
        name: input.name.trim(),
        kind: input.kind,
        ...(input.currency
          ? { currency: input.currency.trim().toUpperCase() }
          : {}),
        ...(input.opening_balance !== undefined
          ? { opening_balance: Number(input.opening_balance) }
          : {}),
        ...(input.is_default !== undefined
          ? { is_default: Boolean(input.is_default) }
          : {}),
        ...(input.color ? { color: input.color.trim() } : {}),
      }),
    });
  },

  update(id: string, input: UpsertAccountRequestDTO): Promise<AccountDTO> {
    return apiRequest<AccountDTO>(
      `/api/v1/accounts/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify({
          name: input.name.trim(),
          kind: input.kind,
          ...(input.currency
            ? { currency: input.currency.trim().toUpperCase() }
            : {}),
          ...(input.opening_balance !== undefined
            ? { opening_balance: Number(input.opening_balance) }
            : {}),
          ...(input.is_default !== undefined
            ? { is_default: Boolean(input.is_default) }
            : {}),
          ...(input.color ? { color: input.color.trim() } : {}),
        }),
      },
    );
  },

  archive(id: string): Promise<void> {
    return apiRequest<void>(`/api/v1/accounts/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  setDefault(id: string): Promise<AccountDTO> {
    return apiRequest<AccountDTO>(
      `/api/v1/accounts/${encodeURIComponent(id)}/set-default`,
      { method: "POST" },
    );
  },

  listTransactions(
    id: string,
    params: {
      from?: string;
      to?: string;
      limit?: number;
      offset?: number;
    } = {},
  ): Promise<TransactionSearchResponseDTO> {
    const qs = new URLSearchParams();
    if (params.from?.trim()) qs.set("from", params.from.trim());
    if (params.to?.trim()) qs.set("to", params.to.trim());
    if (params.limit !== undefined) qs.set("limit", String(params.limit));
    if (params.offset !== undefined) qs.set("offset", String(params.offset));
    const q = qs.toString();
    return apiRequest<TransactionSearchResponseDTO>(
      `/api/v1/accounts/${encodeURIComponent(id)}/transactions${q ? `?${q}` : ""}`,
    );
  },
};
