import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Platform, Share } from "react-native";
import { useTripExport, type TripExportViewModel } from "../useTripExport";
import { ApiHttpError } from "../../services/apiClient";
import * as apiClient from "../../services/apiClient";
import { settingsService } from "../../services/settingsService";
import { tripService } from "../../services/tripService";
import { getTranslations } from "../../utils/i18n";

function mountHook(tripId: string, defaultStart = "") {
  const t = getTranslations("en");
  let latest!: TripExportViewModel;

  function Harness() {
    latest = useTripExport(tripId, t, defaultStart);
    return null;
  }

  const container = document.createElement("div");
  const root = createRoot(container);
  act(() => {
    root.render(React.createElement(Harness));
  });
  return {
    get: () => latest,
    t,
    unmount: () => act(() => root.unmount()),
  };
}

describe("useTripExport & tripService.exportTrip", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("defaults format to csv, runs export without date range when All dates is selected, and sets successMessage", async () => {
    const exportSpy = jest
      .spyOn(tripService, "exportTrip")
      .mockResolvedValue("trip-t1-2026-12-09.csv");

    const h = mountHook("t1", "2026-12-01");
    expect(h.get().format).toBe("csv");
    expect(h.get().useDateRange).toBe(false);

    let ok = false;
    await act(async () => {
      ok = await h.get().runExport();
    });

    expect(ok).toBe(true);
    expect(exportSpy).toHaveBeenCalledWith("t1", {
      format: "csv",
      from: undefined,
      to: undefined,
    });
    expect(h.get().successMessage).toBe(h.t.exportReady);
    expect(h.get().lastFilename).toBe("trip-t1-2026-12-09.csv");
    expect(h.get().error).toBeNull();
    h.unmount();
  });

  it("validates date range when enabled and passes valid from/to on json export", async () => {
    const exportSpy = jest
      .spyOn(tripService, "exportTrip")
      .mockResolvedValue("trip-t1-2026-12-09.json");

    const h = mountHook("t1", "2026-12-01");
    act(() => {
      h.get().setFormat("json");
      h.get().setUseDateRange(true);
      h.get().setFromDate("2026-02-30");
    });

    let ok = true;
    await act(async () => {
      ok = await h.get().runExport();
    });
    expect(ok).toBe(false);
    expect(h.get().error).toBe(h.t.errInvalidDate);
    expect(exportSpy).not.toHaveBeenCalled();

    act(() => {
      h.get().setFromDate("2026-12-10");
      h.get().setToDate("2026-12-05");
    });
    await act(async () => {
      ok = await h.get().runExport();
    });
    expect(ok).toBe(false);
    expect(h.get().error).toBe(h.t.errInvalidDate);
    expect(exportSpy).not.toHaveBeenCalled();

    act(() => {
      h.get().setFromDate("2026-12-01");
      h.get().setToDate("2026-12-08");
    });
    await act(async () => {
      ok = await h.get().runExport();
    });
    expect(ok).toBe(true);
    expect(exportSpy).toHaveBeenCalledWith("t1", {
      format: "json",
      from: "2026-12-01",
      to: "2026-12-08",
    });
    h.unmount();
  });

  it("maps 403, 404, and generic export errors cleanly", async () => {
    const exportSpy = jest
      .spyOn(tripService, "exportTrip")
      .mockRejectedValueOnce(new ApiHttpError(403, "forbidden"))
      .mockRejectedValueOnce(new ApiHttpError(404, "trip not found"))
      .mockRejectedValueOnce(new Error("boom"));

    const h = mountHook("t1");

    await act(async () => {
      await h.get().runExport();
    });
    expect(h.get().error).toBe(h.t.notTripMember);

    await act(async () => {
      await h.get().runExport();
    });
    expect(h.get().error).toBe(h.t.tripNotFound);

    await act(async () => {
      await h.get().runExport();
    });
    expect(h.get().error).toBe(h.t.exportFailed);
    expect(exportSpy).toHaveBeenCalledTimes(3);
    h.unmount();
  });

  it("tripService.exportTrip delivers via Blob download on Web and Share.share on native", async () => {
    const origOS = Platform.OS;
    const rawSpy = jest.spyOn(apiClient, "apiRequestRaw").mockResolvedValue({
      text: "date,type\r\n2026-12-01,expense",
      contentType: "text/csv; charset=utf-8",
      contentDisposition: 'attachment; filename="trip-t1-2026-12-09.csv"',
    });

    // Web branch: Blob + anchor click + revokeObjectURL
    (Platform as { OS: string }).OS = "web";
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    const blobUrls: string[] = [];
    URL.createObjectURL = jest.fn((b: Blob) => {
      expect(b).toBeInstanceOf(Blob);
      blobUrls.push("blob:mock-1");
      return "blob:mock-1";
    });
    URL.revokeObjectURL = jest.fn();
    const clickSpy = jest.fn();
    const origCreateElement = document.createElement.bind(document);
    jest.spyOn(document, "createElement").mockImplementation((tag: string) => {
      const el = origCreateElement(tag);
      if (tag === "a") {
        (el as HTMLAnchorElement).click = clickSpy;
      }
      return el;
    });

    try {
      const fileWeb = await tripService.exportTrip("t1", {
        format: "csv",
        from: "2026-12-01",
      });
      expect(fileWeb).toBe("trip-t1-2026-12-09.csv");
      expect(rawSpy).toHaveBeenCalledWith(
        "/api/v1/trips/t1/export?format=csv&from=2026-12-01",
      );
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(blobUrls).toEqual(["blob:mock-1"]);

      // Native branch: Share.share
      (Platform as { OS: string }).OS = "ios";
      const shareSpy = jest
        .spyOn(Share, "share")
        .mockResolvedValue({ action: "sharedAction" });
      rawSpy.mockResolvedValueOnce({
        text: '{"summary":{},"rows":[]}',
        contentType: "application/json; charset=utf-8",
        contentDisposition: null,
      });

      const exportSpy = jest.spyOn(settingsService, "exportTextFile");
      const fileNative = await tripService.exportTrip("t1", { format: "json" });
      expect(fileNative).toMatch(/^trip-t1-\d{4}-\d{2}-\d{2}\.json$/);
      expect(exportSpy).toHaveBeenCalledWith(
        fileNative,
        "application/json;charset=utf-8",
        '{"summary":{},"rows":[]}',
      );
      expect(shareSpy).toHaveBeenCalledWith({
        title: fileNative,
        message: '{"summary":{},"rows":[]}',
      });
    } finally {
      (Platform as { OS: string }).OS = origOS;
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    }
  });
});
