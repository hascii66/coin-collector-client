import { useCallback, useEffect, useState } from 'react';
import { categoryService } from '../services/categoryService';
import type { CategoryDTO, UpsertCategoryRequestDTO } from '../types/category';

export interface CategoriesViewModel {
  categories: CategoryDTO[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addCategory: (input: UpsertCategoryRequestDTO) => Promise<boolean>;
  editCategory: (id: string, input: UpsertCategoryRequestDTO) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<void>;
}

export function useCategoriesViewModel(enabled: boolean): CategoriesViewModel {
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setCategories([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await categoryService.list();
      setCategories(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addCategory = useCallback(
    async (input: UpsertCategoryRequestDTO): Promise<boolean> => {
      setError(null);
      try {
        await categoryService.create(input);
        await refresh();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to create category');
        return false;
      }
    },
    [refresh]
  );

  const editCategory = useCallback(
    async (id: string, input: UpsertCategoryRequestDTO): Promise<boolean> => {
      setError(null);
      try {
        await categoryService.update(id, input);
        await refresh();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to update category');
        return false;
      }
    },
    [refresh]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      setError(null);
      try {
        await categoryService.remove(id);
        await refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to delete category');
      }
    },
    [refresh]
  );

  return { categories, loading, error, refresh, addCategory, editCategory, deleteCategory };
}
