import * as DocumentPicker from "expo-document-picker";
import { Platform } from "react-native";
import type {
  ImportFormat,
  ImportResultDTO,
  ImportTarget,
  PickedImportFile,
  UploadImportOptions,
} from "../types/import";
import {
  parseDownloadFilename,
  resolveExportMimeType,
} from "../utils/exportData";
import { apiRequestMultipart, apiRequestRaw } from "./apiClient";
import { settingsService } from "./settingsService";

export function detectImportFormat(filename: string): ImportFormat {
  return filename.trim().toLowerCase().endsWith(".json") ? "json" : "csv";
}

function buildImportEndpoint(target: ImportTarget): string {
  return target === "personal"
    ? "/api/v1/transactions/import"
    : `/api/v1/trips/${encodeURIComponent(target.tripId)}/import`;
}

function buildTemplateEndpoint(
  target: ImportTarget,
  format: ImportFormat,
): string {
  const qs = `format=${encodeURIComponent(format)}`;
  return target === "personal"
    ? `/api/v1/transactions/import/template?${qs}`
    : `/api/v1/trips/${encodeURIComponent(target.tripId)}/import/template?${qs}`;
}

export const importService = {
  async pickFile(): Promise<PickedImportFile | null> {
    if (Platform.OS === "web" && typeof document !== "undefined") {
      return await new Promise<PickedImportFile | null>((resolve) => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".csv,.json,text/csv,application/json";
        let settled = false;
        const finish = (val: PickedImportFile | null) => {
          if (settled) return;
          settled = true;
          if (input.parentNode) input.parentNode.removeChild(input);
          resolve(val);
        };
        input.onchange = () => {
          const picked = input.files?.[0];
          if (!picked) {
            finish(null);
            return;
          }
          finish({
            name: picked.name,
            size: picked.size,
            mimeType: picked.type,
            file: picked,
          });
        };
        input.oncancel = () => finish(null);
        input.style.display = "none";
        document.body.appendChild(input);
        input.click();
      });
    }

    const res = await DocumentPicker.getDocumentAsync({
      type: ["text/csv", "application/json", "text/comma-separated-values", "*/*"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (res.canceled || !res.assets || res.assets.length === 0) {
      return null;
    }
    const asset = res.assets[0];
    return {
      name: asset.name,
      size: asset.size,
      mimeType: asset.mimeType,
      uri: asset.uri,
    };
  },

  async uploadImport(
    target: ImportTarget,
    picked: PickedImportFile,
    opts: UploadImportOptions,
  ): Promise<ImportResultDTO> {
    const form = new FormData();
    if (picked.file) {
      form.append("file", picked.file, picked.name);
    } else if (picked.content !== undefined) {
      const mime =
        opts.format === "json" ? "application/json" : "text/csv";
      if (typeof Blob !== "undefined") {
        form.append("file", new Blob([picked.content], { type: mime }), picked.name);
      } else {
        form.append(
          "file",
          {
            uri: picked.uri ?? "",
            name: picked.name,
            type: mime,
          } as unknown as Blob,
        );
      }
    } else if (picked.uri) {
      form.append(
        "file",
        {
          uri: picked.uri,
          name: picked.name,
          type:
            picked.mimeType ||
            (opts.format === "json" ? "application/json" : "text/csv"),
        } as unknown as Blob,
      );
    }

    form.append("format", opts.format);
    form.append("dry_run", opts.dryRun ? "true" : "false");
    form.append(
      "auto_create_categories",
      opts.autoCreateCategories ? "true" : "false",
    );
    if (target === "personal" && opts.accountId) {
      form.append("account_id", opts.accountId);
    }
    if (target === "personal" && opts.autoCreateAccounts !== undefined) {
      form.append(
        "auto_create_accounts",
        opts.autoCreateAccounts ? "true" : "false",
      );
    }

    return apiRequestMultipart<ImportResultDTO>(
      buildImportEndpoint(target),
      form,
    );
  },

  async downloadTemplate(
    target: ImportTarget,
    format: ImportFormat,
  ): Promise<string> {
    const res = await apiRequestRaw(buildTemplateEndpoint(target, format), {
      method: "GET",
    });
    const fallbackName =
      target === "personal"
        ? `transactions-import-template.${format}`
        : `trip-${target.tripId}-import-template.${format}`;
    const filename =
      parseDownloadFilename(res.contentDisposition) ?? fallbackName;
    const mime = res.contentType ?? resolveExportMimeType(format);
    await settingsService.exportTextFile(filename, mime, res.text);
    return filename;
  },
};
