import type { TransactionType } from "./transaction";

export interface CategoryDTO {
  id: string;
  user_id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color?: string;
}

export interface UpsertCategoryRequestDTO {
  name: string;
  type: TransactionType;
  icon: string;
  color?: string;
}
