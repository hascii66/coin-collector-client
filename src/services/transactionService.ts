import { ApiHttpError, apiRequest } from "./apiClient";
import { getLocalTzOffsetMinutes } from "../utils/dateRange";
import { mapTransactionToUpsertDTO } from "../utils/mappers";
import type {
  ScreenshotGroupResponseDTO,
  TransactionDTO,
  TransactionListResponseDTO,
  TransactionSearchParamsDTO,
  TransactionSearchResponseDTO,
  UpsertTransactionRequestDTO,
} from "../types/transaction";

export class DuplicateTransactionError extends Error {
  readonly status = 409;
  constructor(message = "Already imported") {
    super(message);
    this.name = "DuplicateTransactionError";
  }
}

export function isDuplicateTransactionError(err: unknown): boolean {
  if (err instanceof DuplicateTransactionError) return true;
  if (err instanceof ApiHttpError && err.status === 409) return true;
  if (
    err &&
    typeof err === "object" &&
    "status" in err &&
    (err as { status?: unknown }).status === 409
  ) {
    return true;
  }
  return (
    err instanceof Error &&
    /\b409\b|already imported|duplicate/i.test(err.message)
  );
}

export const transactionService = {
  listByMonth(
    month: string,
    firstDay: number,
    accountId?: string | null,
    sourceApp?: string | null,
  ): Promise<TransactionListResponseDTO> {
    const params = new URLSearchParams({
      month,
      first_day: String(firstDay),
      tz_offset: String(getLocalTzOffsetMinutes()),
    });
    if (accountId && accountId !== "all") {
      params.set("account_id", accountId);
    }
    if (sourceApp && sourceApp !== "all") {
      params.set("source_app", sourceApp);
    }
    return apiRequest<TransactionListResponseDTO>(
      `/api/v1/transactions?${params.toString()}`,
    );
  },

  search(
    filter: TransactionSearchParamsDTO,
  ): Promise<TransactionSearchResponseDTO> {
    const params = new URLSearchParams();
    if (filter.q?.trim()) params.set("q", filter.q.trim());
    if (filter.from?.trim()) params.set("from", filter.from.trim());
    if (filter.to?.trim()) params.set("to", filter.to.trim());
    if (filter.type) params.set("type", filter.type);
    if (filter.min_amount !== undefined && Number.isFinite(filter.min_amount)) {
      params.set("min_amount", String(filter.min_amount));
    }
    if (filter.max_amount !== undefined && Number.isFinite(filter.max_amount)) {
      params.set("max_amount", String(filter.max_amount));
    }
    if (filter.account_id?.trim() && filter.account_id !== "all") {
      params.set("account_id", filter.account_id.trim());
    }
    if (filter.source_app?.trim() && filter.source_app !== "all") {
      params.set("source_app", filter.source_app.trim());
    }
    if (filter.category_id?.trim())
      params.set("category_id", filter.category_id.trim());
    params.set("limit", String(Math.min(100, Math.max(1, filter.limit ?? 50))));
    params.set("offset", String(Math.max(0, filter.offset ?? 0)));
    return apiRequest<TransactionSearchResponseDTO>(
      `/api/v1/transactions/search?${params.toString()}`,
    );
  },

  getById(id: string): Promise<TransactionDTO> {
    return apiRequest<TransactionDTO>(
      `/api/v1/transactions/${encodeURIComponent(id)}`,
    );
  },

  getByGroup(groupId: string): Promise<ScreenshotGroupResponseDTO> {
    return apiRequest<ScreenshotGroupResponseDTO>(
      `/api/v1/transactions/groups/${encodeURIComponent(groupId)}`,
    );
  },

  async create(input: UpsertTransactionRequestDTO): Promise<TransactionDTO> {
    const payload = mapTransactionToUpsertDTO(input);
    try {
      return await apiRequest<TransactionDTO>("/api/v1/transactions", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (isDuplicateTransactionError(err)) {
        throw new DuplicateTransactionError(
          err instanceof Error ? err.message : undefined,
        );
      }
      throw err;
    }
  },

  update(
    id: string,
    input: UpsertTransactionRequestDTO,
  ): Promise<TransactionDTO> {
    const payload = mapTransactionToUpsertDTO(input);
    return apiRequest<TransactionDTO>(
      `/api/v1/transactions/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
    );
  },

  remove(id: string): Promise<void> {
    return apiRequest<void>(`/api/v1/transactions/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
