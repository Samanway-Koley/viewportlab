import { DEFAULT_STARTER_COLLECTIONS } from '../data/genericViewports.js';
import { normalizeThemeMode } from './theme.js';

export const STORAGE_SCHEMA_VERSION = 1;

const KEYS = {
  WORKSPACES: 'bpd_v1_saved_workspaces',
  CUSTOM_PRESETS: 'bpd_v1_custom_presets',
  COLLECTIONS: 'bpd_v1_device_collections',
  PREFERENCES: 'bpd_v1_preferences',
  RECENT_URLS: 'bpd_v1_recent_urls',
  ACTIVE_DRAFT: 'bpd_v1_active_workspace'
};

export function checkLocalStorageAvailable() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { available: false, reason: 'Browser localStorage API is unavailable in this context.' };
    }
    const probeKey = '__bpd_storage_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return { available: true, reason: null };
  } catch (err) {
    return {
      available: false,
      reason:
        err?.name === 'QuotaExceededError'
          ? 'Browser storage quota is full.'
          : 'Browser privacy settings blocked localStorage access. Session changes still work in memory.'
    };
  }
}

export function safeReadStorage(key, fallbackValue) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { value: fallbackValue, error: null };
    }
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return { value: fallbackValue, error: null };
    }
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && 'schemaVersion' in parsed && 'data' in parsed) {
      return { value: parsed.data, error: null };
    }
    return { value: parsed, error: null };
  } catch (err) {
    return {
      value: fallbackValue,
      error: `Stored data for "${key}" could not be read (${err?.message || 'corrupted JSON'}). Using safe defaults.`
    };
  }
}

export function safeWriteStorage(key, data) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: false, error: 'localStorage is unavailable in this browser session.' };
    }
    const envelope = JSON.stringify({
      schemaVersion: STORAGE_SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
      data
    });
    window.localStorage.setItem(key, envelope);
    return { ok: true, error: null };
  } catch (err) {
    const isQuota =
      err?.name === 'QuotaExceededError' || err?.code === 22 || err?.code === 1014;
    return {
      ok: false,
      error: isQuota
        ? 'Browser storage quota exceeded. Export old workspaces as JSON and remove unused entries.'
        : 'Could not save to localStorage due to browser privacy settings.'
    };
  }
}

export const DEFAULT_PREFERENCES = {
  theme: 'system',
  reducedMotion: false,
  sidebarCollapsed: false,
  pauseOffscreenPreviews: true,
  sandboxMode: 'standard',
  performanceWarningThreshold: 8,
  rememberRecentUrls: true,
  defaultCardScaleMode: 'fit',
  deviceFramesEnabled: true,
  customCardZoom: 0.55
};

export function loadAllStoredState() {
  const storageCheck = checkLocalStorageAvailable();
  const workspacesRes = safeReadStorage(KEYS.WORKSPACES, []);
  const customPresetsRes = safeReadStorage(KEYS.CUSTOM_PRESETS, []);
  const collectionsRes = safeReadStorage(KEYS.COLLECTIONS, DEFAULT_STARTER_COLLECTIONS);
  const prefsRes = safeReadStorage(KEYS.PREFERENCES, DEFAULT_PREFERENCES);
  const recentUrlsRes = safeReadStorage(KEYS.RECENT_URLS, []);
  const activeDraftRes = safeReadStorage(KEYS.ACTIVE_DRAFT, null);

  return {
    storageAvailable: storageCheck.available,
    storageWarning:
      storageCheck.reason ||
      workspacesRes.error ||
      customPresetsRes.error ||
      collectionsRes.error ||
      prefsRes.error,
    savedWorkspaces: Array.isArray(workspacesRes.value) ? workspacesRes.value : [],
    customPresets: Array.isArray(customPresetsRes.value) ? customPresetsRes.value : [],
    collections:
      Array.isArray(collectionsRes.value) && collectionsRes.value.length > 0
        ? collectionsRes.value
        : DEFAULT_STARTER_COLLECTIONS,
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...(prefsRes.value || {}),
      theme: normalizeThemeMode(prefsRes.value?.theme ?? DEFAULT_PREFERENCES.theme)
    },
    recentUrls: Array.isArray(recentUrlsRes.value) ? recentUrlsRes.value : [],
    activeDraft: activeDraftRes.value && typeof activeDraftRes.value === 'object' ? activeDraftRes.value : null
  };
}

export function saveWorkspacesList(list) {
  return safeWriteStorage(KEYS.WORKSPACES, list);
}

export function saveCustomPresetsList(list) {
  return safeWriteStorage(KEYS.CUSTOM_PRESETS, list);
}

export function saveCollectionsList(list) {
  return safeWriteStorage(KEYS.COLLECTIONS, list);
}

export function savePreferences(prefs) {
  return safeWriteStorage(KEYS.PREFERENCES, prefs);
}

export function saveRecentUrls(urls) {
  return safeWriteStorage(KEYS.RECENT_URLS, urls);
}

export function saveActiveDraft(draft) {
  return safeWriteStorage(KEYS.ACTIVE_DRAFT, draft);
}

export function clearAllLocalAppData() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      Object.values(KEYS).forEach((k) => window.localStorage.removeItem(k));
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'Unable to clear local storage.' };
  }
}
