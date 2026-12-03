import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

export interface KeyValueStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

const IDB_NAME = "coin_collector_offline";
const IDB_STORE = "kv";

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
  });
}

async function idbGet(key: string): Promise<string | null> {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readonly");
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () =>
      resolve(typeof req.result === "string" ? req.result : null);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(key: string, value: string): Promise<void> {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbRemove(key: string): Promise<void> {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Web uses native IndexedDB (falling back to AsyncStorage/localStorage if unavailable);
// iOS/Android use AsyncStorage.
export const platformOfflineStorage: KeyValueStorage = {
  async getItem(key: string) {
    if (Platform.OS === "web" && typeof indexedDB !== "undefined") {
      try {
        return await idbGet(key);
      } catch {
        // Fallback when IndexedDB is blocked (e.g. private browsing)
      }
    }
    return AsyncStorage.getItem(key);
  },

  async setItem(key: string, value: string) {
    if (Platform.OS === "web" && typeof indexedDB !== "undefined") {
      try {
        await idbSet(key, value);
        return;
      } catch {
        // Fallback when IndexedDB is blocked
      }
    }
    await AsyncStorage.setItem(key, value);
  },

  async removeItem(key: string) {
    if (Platform.OS === "web" && typeof indexedDB !== "undefined") {
      try {
        await idbRemove(key);
        return;
      } catch {
        // Fallback
      }
    }
    await AsyncStorage.removeItem(key);
  },
};
