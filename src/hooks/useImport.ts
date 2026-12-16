import { useCallback, useEffect, useState } from "react";
import { ApiHttpError, invalidateOfflineCache } from "../services/apiClient";
import {
  detectImportFormat,
  importService,
} from "../services/importService";
import { useNetworkStatus } from "./useNetworkStatus";
import type {
  ImportFormat,
  ImportResultDTO,
  ImportTarget,
  PickedImportFile,
} from "../types/import";
import type { Translations } from "../utils/i18n";

export interface UseImportOptions {
  defaultAccountId?: string | null;
  online?: boolean;
  onSuccess?: () => void | Promise<void>;
}

export interface ImportViewModel {
  file: PickedImportFile | null;
  format: ImportFormat;
  setFormat: (f: ImportFormat) => void;
  targetAccountId: string | null;
  setTargetAccountId: (id: string | null) => void;
  autoCreateCategories: boolean;
  setAutoCreateCategories: (v: boolean) => void;
  preview: ImportResultDTO | null;
  result: ImportResultDTO | null;
  loading: boolean;
  error: string | null;
  online: boolean;
  pickFile: () => Promise<void>;
  selectFile: (file: PickedImportFile) => void;
  runPreview: () => Promise<ImportResultDTO | null>;
  runCommit: () => Promise<ImportResultDTO | null>;
  downloadTemplate: (fmt: ImportFormat) => Promise<boolean>;
  reset: () => void;
}

async function invalidateAfterImport(target: ImportTarget): Promise<void> {
  if (target === "personal") {
    await Promise.all([
      invalidateOfflineCache("/api/v1/transactions"),
      invalidateOfflineCache("/api/v1/reports"),
      invalidateOfflineCache("/api/v1/budgets"),
      invalidateOfflineCache("/api/v1/recurring"),
      invalidateOfflineCache("/api/v1/accounts"),
      invalidateOfflineCache("/api/v1/categories"),
    ]);
    return;
  }
  const tripPrefix = `/api/v1/trips/${encodeURIComponent(target.tripId)}`;
  await Promise.all([
    invalidateOfflineCache(tripPrefix),
    invalidateOfflineCache("/api/v1/transactions"),
    invalidateOfflineCache("/api/v1/accounts"),
  ]);
}

function mapImportError(err: unknown, t: Translations): string {
  if (err instanceof ApiHttpError) {
    if (err.status === 0) return t.importRequiresConnection;
    if (err.status === 409) return t.tripEndedNoNewTxn;
    if (err.status === 403) return t.notTripMember;
    if (err.status === 404) return t.tripNotFound;
    return err.message;
  }
  return err instanceof Error ? err.message : t.importFailed;
}

export function useImport(
  target: ImportTarget,
  t: Translations,
  options: UseImportOptions = {},
): ImportViewModel {
  const netStatus = useNetworkStatus();
  const {
    defaultAccountId = null,
    online = netStatus.isOnline,
    onSuccess,
  } = options;
  const [file, setFile] = useState<PickedImportFile | null>(null);
  const [format, setFormatState] = useState<ImportFormat>("csv");
  const [targetAccountId, setTargetAccountIdState] = useState<string | null>(
    defaultAccountId,
  );
  const [autoCreateCategories, setAutoCreateCategoriesState] = useState(true);
  const [preview, setPreview] = useState<ImportResultDTO | null>(null);
  const [result, setResult] = useState<ImportResultDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTargetAccountIdState((prev) => prev ?? defaultAccountId);
  }, [defaultAccountId]);

  const clearRunOutputs = () => {
    setPreview(null);
    setResult(null);
    setError(null);
  };

  const selectFile = useCallback((picked: PickedImportFile) => {
    setFile(picked);
    setFormatState(detectImportFormat(picked.name));
    clearRunOutputs();
  }, []);

  const pickFile = useCallback(async () => {
    setError(null);
    try {
      const picked = await importService.pickFile();
      if (picked) {
        selectFile(picked);
      }
    } catch (e) {
      setError(mapImportError(e, t));
    }
  }, [selectFile, t]);

  const setFormat = useCallback((f: ImportFormat) => {
    setFormatState(f);
    clearRunOutputs();
  }, []);

  const setTargetAccountId = useCallback((id: string | null) => {
    setTargetAccountIdState(id);
    clearRunOutputs();
  }, []);

  const setAutoCreateCategories = useCallback((v: boolean) => {
    setAutoCreateCategoriesState(v);
    clearRunOutputs();
  }, []);

  const runPreview = useCallback(async () => {
    if (!online) {
      setError(t.importRequiresConnection);
      return null;
    }
    if (!file) return null;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await importService.uploadImport(target, file, {
        format,
        dryRun: true,
        accountId: targetAccountId,
        autoCreateCategories,
      });
      setPreview(res);
      return res;
    } catch (e) {
      setError(mapImportError(e, t));
      return null;
    } finally {
      setLoading(false);
    }
  }, [
    autoCreateCategories,
    file,
    format,
    online,
    t,
    target,
    targetAccountId,
  ]);

  const runCommit = useCallback(async () => {
    if (!online) {
      setError(t.importRequiresConnection);
      return null;
    }
    if (!file || !preview || preview.valid_rows <= 0) {
      return null;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await importService.uploadImport(target, file, {
        format,
        dryRun: false,
        accountId: targetAccountId,
        autoCreateCategories,
      });
      setResult(res);
      await invalidateAfterImport(target);
      await onSuccess?.();
      return res;
    } catch (e) {
      setError(mapImportError(e, t));
      return null;
    } finally {
      setLoading(false);
    }
  }, [
    autoCreateCategories,
    file,
    format,
    onSuccess,
    online,
    preview,
    t,
    target,
    targetAccountId,
  ]);

  const downloadTemplate = useCallback(
    async (fmt: ImportFormat) => {
      if (!online) {
        setError(t.importRequiresConnection);
        return false;
      }
      setError(null);
      try {
        await importService.downloadTemplate(target, fmt);
        return true;
      } catch (e) {
        setError(mapImportError(e, t));
        return false;
      }
    },
    [online, t, target],
  );

  const reset = useCallback(() => {
    setFile(null);
    setFormatState("csv");
    setTargetAccountIdState(defaultAccountId);
    setAutoCreateCategoriesState(true);
    clearRunOutputs();
  }, [defaultAccountId]);

  return {
    file,
    format,
    setFormat,
    targetAccountId,
    setTargetAccountId,
    autoCreateCategories,
    setAutoCreateCategories,
    preview,
    result,
    loading,
    error,
    online,
    pickFile,
    selectFile,
    runPreview,
    runCommit,
    downloadTemplate,
    reset,
  };
}
