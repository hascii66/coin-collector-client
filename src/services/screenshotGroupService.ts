import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import type { SourceApp } from "../types/slip";

export const SCREENSHOT_GROUPS_STORAGE_KEY = "cc_screenshot_groups_v1";
export const MAX_SCREENSHOT_GROUPS = 50;

export interface ScreenshotGroupMeta {
  screenshot_group_id: string;
  source_app?: SourceApp;
  summary_total: number;
  transaction_count: number;
  currency?: string;
  imported_at: string;
}

async function readRaw(): Promise<string | null> {
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    try {
      const v = window.localStorage.getItem(SCREENSHOT_GROUPS_STORAGE_KEY);
      if (v !== null) return v;
    } catch {
      // Fallback to AsyncStorage
    }
  }
  try {
    return await AsyncStorage.getItem(SCREENSHOT_GROUPS_STORAGE_KEY);
  } catch {
    return null;
  }
}

async function writeRaw(raw: string): Promise<void> {
  if (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    window.localStorage
  ) {
    try {
      window.localStorage.setItem(SCREENSHOT_GROUPS_STORAGE_KEY, raw);
    } catch {
      // Ignore quota / blocked errors
    }
  }
  try {
    await AsyncStorage.setItem(SCREENSHOT_GROUPS_STORAGE_KEY, raw);
  } catch {
    // Ignore storage errors
  }
}

function parseList(raw: string | null): ScreenshotGroupMeta[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (g): g is ScreenshotGroupMeta =>
        Boolean(g) &&
        typeof g === "object" &&
        typeof (g as ScreenshotGroupMeta).screenshot_group_id === "string" &&
        Number.isFinite(Number((g as ScreenshotGroupMeta).summary_total)),
    );
  } catch {
    return [];
  }
}

export const screenshotGroupService = {
  async list(): Promise<ScreenshotGroupMeta[]> {
    return parseList(await readRaw());
  },

  async getById(groupId: string): Promise<ScreenshotGroupMeta | null> {
    const key = groupId.trim();
    if (!key) return null;
    const all = await this.list();
    return all.find((g) => g.screenshot_group_id === key) ?? null;
  },

  async save(meta: ScreenshotGroupMeta): Promise<ScreenshotGroupMeta[]> {
    const key = meta.screenshot_group_id.trim();
    if (!key) return this.list();
    const existing = await this.list();
    const next = [
      { ...meta, screenshot_group_id: key },
      ...existing.filter((g) => g.screenshot_group_id !== key),
    ].slice(0, MAX_SCREENSHOT_GROUPS);
    await writeRaw(JSON.stringify(next));
    return next;
  },

  async remove(groupId: string): Promise<ScreenshotGroupMeta[]> {
    const key = groupId.trim();
    const existing = await this.list();
    const next = existing.filter((g) => g.screenshot_group_id !== key);
    await writeRaw(JSON.stringify(next));
    return next;
  },
};
