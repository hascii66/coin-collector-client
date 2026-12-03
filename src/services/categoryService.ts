import { apiRequest } from "./apiClient";
import { mapCategoryToUpsertDTO } from "../utils/mappers";
import type { CategoryDTO, UpsertCategoryRequestDTO } from "../types/category";

export const categoryService = {
  list(): Promise<CategoryDTO[]> {
    return apiRequest<CategoryDTO[]>("/api/v1/categories");
  },

  create(input: UpsertCategoryRequestDTO): Promise<CategoryDTO> {
    const payload = mapCategoryToUpsertDTO(input);
    return apiRequest<CategoryDTO>("/api/v1/categories", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(id: string, input: UpsertCategoryRequestDTO): Promise<CategoryDTO> {
    const payload = mapCategoryToUpsertDTO(input);
    return apiRequest<CategoryDTO>(
      `/api/v1/categories/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
    );
  },

  remove(id: string): Promise<void> {
    return apiRequest<void>(`/api/v1/categories/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
