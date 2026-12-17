import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";
import type {
  SlipAnalyzeResponseDTO,
  SlipDocumentTypeOption,
  SlipErrorCode,
  SlipImageAsset,
} from "../types/slip";
import { ApiHttpError, apiRequestMultipart } from "./apiClient";

export const MAX_SLIP_EDGE_PX = 1024;
export const MAX_SLIP_BYTES = 5 * 1024 * 1024;
const DOWNSCALE_BYTE_THRESHOLD = 4.5 * 1024 * 1024;

export class SlipApiError extends Error {
  readonly code: SlipErrorCode;
  readonly status: number;
  readonly retryAfterSeconds?: number;

  constructor(
    code: SlipErrorCode,
    status: number,
    message?: string,
    retryAfterSeconds?: number,
  ) {
    super(message || code);
    this.name = "SlipApiError";
    this.code = code;
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function pickWebImageFile(): Promise<SlipImageAsset | null> {
  if (typeof document === "undefined") return Promise.resolve(null);
  return new Promise<SlipImageAsset | null>((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png";
    let settled = false;
    const finish = (val: SlipImageAsset | null) => {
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
      const previewUrl =
        typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
          ? URL.createObjectURL(picked)
          : undefined;
      finish({
        name: picked.name || "slip.jpg",
        mimeType: picked.type || "image/jpeg",
        size: picked.size,
        file: picked,
        previewUrl,
      });
    };
    input.oncancel = () => finish(null);
    input.style.display = "none";
    document.body.appendChild(input);
    input.click();
  });
}

async function downscaleWebImage(
  asset: SlipImageAsset,
  maxEdge: number,
): Promise<SlipImageAsset> {
  if (
    typeof document === "undefined" ||
    typeof Image === "undefined" ||
    !asset.file
  ) {
    return asset;
  }
  const srcUrl =
    asset.previewUrl ||
    (typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
      ? URL.createObjectURL(asset.file)
      : undefined);
  if (!srcUrl) return asset;

  try {
    const dims = await new Promise<{
      img: HTMLImageElement;
      width: number;
      height: number;
    } | null>((resolve) => {
      const img = new Image();
      img.onload = () =>
        resolve({
          img,
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height,
        });
      img.onerror = () => resolve(null);
      img.src = srcUrl;
    });

    if (!dims || dims.width <= 0 || dims.height <= 0) {
      return asset;
    }
    const longest = Math.max(dims.width, dims.height);
    if (
      longest <= maxEdge &&
      (asset.size ?? 0) <= DOWNSCALE_BYTE_THRESHOLD &&
      (asset.mimeType === "image/jpeg" || asset.mimeType === "image/png")
    ) {
      return { ...asset, width: dims.width, height: dims.height };
    }

    const scale = longest > maxEdge ? maxEdge / longest : 1;
    const targetW = Math.max(1, Math.round(dims.width * scale));
    const targetH = Math.max(1, Math.round(dims.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return asset;
    ctx.drawImage(dims.img, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) => {
      if (typeof canvas.toBlob === "function") {
        canvas.toBlob((b) => resolve(b), "image/jpeg", 0.85);
      } else {
        resolve(null);
      }
    });
    if (!blob) return asset;

    const nextPreview =
      typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
        ? URL.createObjectURL(blob)
        : asset.previewUrl;

    return {
      name: asset.name.replace(/\.[^.]+$/, "") + ".jpg",
      mimeType: "image/jpeg",
      size: blob.size,
      file: blob,
      previewUrl: nextPreview,
      width: targetW,
      height: targetH,
    };
  } catch {
    return asset;
  }
}

async function downscaleNativeImage(
  asset: SlipImageAsset,
  maxEdge: number,
): Promise<SlipImageAsset> {
  if (!asset.uri) return asset;
  const longest = Math.max(asset.width ?? 0, asset.height ?? 0);
  if (
    longest > 0 &&
    longest <= maxEdge &&
    (asset.size ?? 0) <= DOWNSCALE_BYTE_THRESHOLD &&
    (asset.mimeType === "image/jpeg" || asset.mimeType === "image/png")
  ) {
    return asset;
  }

  try {
    const actions: ImageManipulator.Action[] = [];
    if (longest > maxEdge) {
      if ((asset.width ?? 0) >= (asset.height ?? 0)) {
        actions.push({ resize: { width: maxEdge } });
      } else {
        actions.push({ resize: { height: maxEdge } });
      }
    }
    const manipulated = await ImageManipulator.manipulateAsync(
      asset.uri,
      actions,
      { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG },
    );
    return {
      ...asset,
      name: asset.name.replace(/\.[^.]+$/, "") + ".jpg",
      mimeType: "image/jpeg",
      uri: manipulated.uri,
      previewUrl: manipulated.uri,
      width: manipulated.width,
      height: manipulated.height,
    };
  } catch {
    return asset;
  }
}

function base64ToBlob(base64: string, mimeType: string): Blob | null {
  if (typeof Blob === "undefined" || typeof atob !== "function") return null;
  const clean = base64.includes(",") ? base64.split(",")[1] : base64;
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export const slipService = {
  async pickFromGallery(): Promise<SlipImageAsset | null> {
    if (Platform.OS === "web") {
      return pickWebImageFile();
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return null;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 0.9,
    });
    if (res.canceled || !res.assets || res.assets.length === 0) return null;
    const a = res.assets[0];
    return {
      name: a.fileName || "slip.jpg",
      mimeType: a.mimeType || "image/jpeg",
      size: a.fileSize,
      uri: a.uri,
      previewUrl: a.uri,
      width: a.width,
      height: a.height,
    };
  },

  async pickFromCamera(): Promise<SlipImageAsset | null> {
    if (Platform.OS === "web") {
      return pickWebImageFile();
    }
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return null;
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 0.9,
    });
    if (res.canceled || !res.assets || res.assets.length === 0) return null;
    const a = res.assets[0];
    return {
      name: a.fileName || "slip.jpg",
      mimeType: a.mimeType || "image/jpeg",
      size: a.fileSize,
      uri: a.uri,
      previewUrl: a.uri,
      width: a.width,
      height: a.height,
    };
  },

  async downscaleImage(
    asset: SlipImageAsset,
    maxEdge = MAX_SLIP_EDGE_PX,
  ): Promise<SlipImageAsset> {
    if (Platform.OS === "web") {
      return downscaleWebImage(asset, maxEdge);
    }
    return downscaleNativeImage(asset, maxEdge);
  },

  async analyzeSlip(
    image: SlipImageAsset | string,
    mimeType: string,
    tzOffsetMinutes: number,
    tripId?: string,
    documentType?: SlipDocumentTypeOption,
    tripId?: string,
    documentType?: SlipDocumentTypeOption,
  ): Promise<SlipAnalyzeResponseDTO> {
    const form = new FormData();
    const resolvedMime = (mimeType || "image/jpeg").trim().toLowerCase();

    if (typeof image === "string") {
      const blob = base64ToBlob(image, resolvedMime);
      if (blob) {
        form.append("image", blob, "slip.jpg");
      } else {
        form.append("image", image);
      }
    } else if (image.file) {
      form.append("image", image.file, image.name || "slip.jpg");
    } else if (image.base64) {
      const blob = base64ToBlob(image.base64, resolvedMime);
      if (blob) {
        form.append("image", blob, image.name || "slip.jpg");
      } else {
        form.append("image", image.base64);
      }
    } else if (image.uri) {
      form.append("image", {
        uri: image.uri,
        name: image.name || "slip.jpg",
        type: resolvedMime,
      } as unknown as Blob);
    } else {
      throw new SlipApiError("invalid_image", 400, "No image selected");
    }

    form.append("tz_offset", String(Math.trunc(tzOffsetMinutes)));
    if (tripId && tripId.trim()) {
      form.append("trip_id", tripId.trim());
    }
    if (documentType) {
      form.append("document_type", documentType);
    }
    if (tripId && tripId.trim()) {
      form.append("trip_id", tripId.trim());
    }
    if (documentType) {
      form.append("document_type", documentType);
    }

    try {
      return await apiRequestMultipart<SlipAnalyzeResponseDTO>(
        "/api/v1/slips/analyze",
        form,
      );
    } catch (e) {
      if (e instanceof ApiHttpError) {
        if (e.status === 0) {
          throw new SlipApiError("offline", 0, e.message);
        }
        if (e.status === 400) {
          throw new SlipApiError("invalid_image", 400, e.message);
        }
        if (e.status === 403) {
          throw new SlipApiError("forbidden", 403, e.message);
        }
        if (e.status === 409) {
          throw new SlipApiError("trip_ended", 409, e.message);
        }
        if (e.status === 429) {
          throw new SlipApiError(
            "rate_limited",
            429,
            e.message,
            e.retryAfterSeconds,
          );
        }
        if (e.status === 503) {
          throw new SlipApiError("disabled", 503, e.message);
        }
        throw new SlipApiError("unavailable", e.status, e.message);
      }
      if (
        e instanceof TypeError ||
        (e instanceof Error &&
          /network|failed to fetch|offline/i.test(e.message))
      ) {
        throw new SlipApiError("offline", 0, e.message);
      }
      throw new SlipApiError(
        "unavailable",
        502,
        e instanceof Error ? e.message : "Slip analysis failed",
      );
    }
  },
};
