import React, { act } from "react";
import { createRoot } from "react-dom/client";
import * as apiClient from "../../services/apiClient";
import {
  detectImportFormat,
  importService,
} from "../../services/importService";
import { settingsService } from "../../services/settingsService";
import { getTranslations } from "../../utils/i18n";
import { useImport, type ImportViewModel } from "../useImport";

jest.mock("expo-document-picker", () => ({
  getDocumentAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
}));

jest.mock("../../services/supabase", () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: jest.fn(async () => ({
        data: { session: { access_token: "test-token" } },
      })),
    },
  },
}));

describe("Phase 3 useImport ViewModel", () => {
  const t = getTranslations("en");
  const originalFetch = global.fetch;

  afterEach(() => {
    jest.restoreAllMocks();
    global.fetch = originalFetch;
  });

  it("handles preview -> commit flow, auto-detects format, and invalidates personal caches", async () => {
    const uploadSpy = jest
      .spyOn(importService, "uploadImport")
      .mockResolvedValueOnce({
        dry_run: true,
        total_rows: 3,
        valid_rows: 2,
        invalid_rows: [{ row: 2, reason: "date must be YYYY-MM-DD" }],
        duplicate_rows: 0,
        would_create: { transactions: 2, categories: 1, accounts: 0 },
        sample: [
          {
            row: 1,
            date: "2026-12-01",
            type: "expense",
            currency: "THB",
            original_amount: 120,
            exchange_rate: 1,
            base_amount: 120,
            category_name: "Food",
            note: "Lunch",
          },
        ],
        created: 0,
        skipped_duplicates: 0,
      })
      .mockResolvedValueOnce({
        dry_run: false,
        total_rows: 3,
        valid_rows: 2,
        duplicate_rows: 0,
        would_create: { transactions: 2, categories: 1, accounts: 0 },
        created: 2,
        skipped_duplicates: 0,
        failed: [{ row: 2, reason: "date must be YYYY-MM-DD" }],
      });

    const invSpy = jest
      .spyOn(apiClient, "invalidateOfflineCache")
      .mockResolvedValue(undefined);
    const onSuccess = jest.fn();

    let vm!: ImportViewModel;
    function Harness() {
      vm = useImport("personal", t, {
        defaultAccountId: "acc-1",
        online: true,
        onSuccess,
      });
      return null;
    }

    const container = document.createElement("div");
    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(Harness));
    });

    // Guard: commit without preview is ignored
    await act(async () => {
      const early = await vm.runCommit();
      expect(early).toBeNull();
    });

    act(() => {
      vm.selectFile({ name: "export.json", content: "[]" });
    });
    expect(vm.format).toBe("json");
    expect(detectImportFormat("data.CSV")).toBe("csv");

    await act(async () => {
      const dry = await vm.runPreview();
      expect(dry?.valid_rows).toBe(2);
    });
    expect(uploadSpy).toHaveBeenCalledWith(
      "personal",
      expect.objectContaining({ name: "export.json" }),
      expect.objectContaining({ dryRun: true, format: "json", accountId: "acc-1" }),
    );
    expect(onSuccess).not.toHaveBeenCalled();

    await act(async () => {
      const committed = await vm.runCommit();
      expect(committed?.created).toBe(2);
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(invSpy).toHaveBeenCalledWith("/api/v1/transactions");
    expect(invSpy).toHaveBeenCalledWith("/api/v1/reports");
    expect(invSpy).toHaveBeenCalledWith("/api/v1/budgets");
    expect(invSpy).toHaveBeenCalledWith("/api/v1/recurring");
    expect(invSpy).toHaveBeenCalledWith("/api/v1/accounts");
    act(() => root.unmount());
  });

  it("maps 400 and 409/403 API errors and invalidates trip caches on trip commit", async () => {
    const uploadSpy = jest
      .spyOn(importService, "uploadImport")
      .mockRejectedValueOnce(new apiClient.ApiHttpError(400, "invalid csv"))
      .mockRejectedValueOnce(new apiClient.ApiHttpError(409, "trip ended"))
      .mockResolvedValueOnce({
        dry_run: true,
        total_rows: 1,
        valid_rows: 1,
        duplicate_rows: 0,
        would_create: { transactions: 1, categories: 0, accounts: 0 },
        created: 0,
        skipped_duplicates: 0,
      })
      .mockResolvedValueOnce({
        dry_run: false,
        total_rows: 1,
        valid_rows: 1,
        duplicate_rows: 0,
        would_create: { transactions: 1, categories: 0, accounts: 0 },
        created: 1,
        skipped_duplicates: 0,
      });
    const invSpy = jest
      .spyOn(apiClient, "invalidateOfflineCache")
      .mockResolvedValue(undefined);

    let vm!: ImportViewModel;
    function Harness() {
      vm = useImport({ tripId: "trip-42" }, t, { online: true });
      return null;
    }
    const container = document.createElement("div");
    const root = createRoot(container);
    act(() => {
      root.render(React.createElement(Harness));
    });
    act(() => {
      vm.selectFile({ name: "trip.csv", content: "x" });
    });

    await act(async () => {
      await vm.runPreview();
    });
    expect(vm.error).toBe("invalid csv");

    await act(async () => {
      await vm.runPreview();
    });
    expect(vm.error).toBe(t.tripEndedNoNewTxn);

    await act(async () => {
      await vm.runPreview();
    });
    await act(async () => {
      await vm.runCommit();
    });
    expect(uploadSpy).toHaveBeenCalledTimes(4);
    expect(invSpy).toHaveBeenCalledWith("/api/v1/trips/trip-42");
    expect(invSpy).toHaveBeenCalledWith("/api/v1/transactions");
    act(() => root.unmount());
  });

  it("blocks preview, commit, and templates when offline without queuing, and downloads templates when online", async () => {
    const dlSpy = jest
      .spyOn(importService, "downloadTemplate")
      .mockResolvedValue("transactions-import-template.csv");

    let vmOff!: ImportViewModel;
    function OfflineHarness() {
      vmOff = useImport("personal", t, { online: false });
      return null;
    }
    const container = document.createElement("div");
    const root1 = createRoot(container);
    act(() => {
      root1.render(React.createElement(OfflineHarness));
    });
    act(() => {
      vmOff.selectFile({ name: "a.csv", content: "a" });
    });
    await act(async () => {
      expect(await vmOff.runPreview()).toBeNull();
    });
    expect(vmOff.error).toBe(t.importRequiresConnection);
    await act(async () => {
      expect(await vmOff.downloadTemplate("csv")).toBe(false);
    });
    expect(dlSpy).not.toHaveBeenCalled();
    act(() => root1.unmount());

    // Online template download succeeds + invokes settingsService.exportTextFile
    dlSpy.mockRestore();
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      headers: {
        get: (k: string) =>
          k === "content-type"
            ? "text/csv; charset=utf-8"
            : 'attachment; filename="transactions-import-template.csv"',
      },
      text: async () => "id,date,type,category\r\n",
    })) as unknown as typeof fetch;
    const exportFileSpy = jest
      .spyOn(settingsService, "exportTextFile")
      .mockResolvedValue(undefined);

    let vmOn!: ImportViewModel;
    function OnlineHarness() {
      vmOn = useImport("personal", t, { online: true });
      return null;
    }
    const root2 = createRoot(container);
    act(() => {
      root2.render(React.createElement(OnlineHarness));
    });
    await act(async () => {
      expect(await vmOn.downloadTemplate("csv")).toBe(true);
    });
    expect(exportFileSpy).toHaveBeenCalledWith(
      "transactions-import-template.csv",
      "text/csv; charset=utf-8",
      "id,date,type,category\r\n",
    );
    act(() => root2.unmount());
  });
});
