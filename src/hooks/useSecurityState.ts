import { useCallback, useEffect, useState } from 'react';
import type { ActivityEntry, ActivityModule, SecuritySettings } from '../types/security';
import { MIN_PBKDF2_ITERATIONS } from '../utils/cryptoCommon';

const SETTINGS_STORAGE_KEY = 'secure3_settings_v1';
const ACTIVITY_STORAGE_KEY = 'secure3_activity_v1';
const MAX_ACTIVITY_ENTRIES = 25;

const DEFAULT_SETTINGS: SecuritySettings = {
  enableActivityLog: true,
  pbkdf2Iterations: MIN_PBKDF2_ITERATIONS,
};

function readStoredSettings(): SecuritySettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SecuritySettings>;
    const iterations =
      typeof parsed.pbkdf2Iterations === 'number' &&
      parsed.pbkdf2Iterations >= MIN_PBKDF2_ITERATIONS &&
      parsed.pbkdf2Iterations <= 2_000_000
        ? parsed.pbkdf2Iterations
        : MIN_PBKDF2_ITERATIONS;

    return {
      enableActivityLog:
        typeof parsed.enableActivityLog === 'boolean'
          ? parsed.enableActivityLog
          : DEFAULT_SETTINGS.enableActivityLog,
      pbkdf2Iterations: iterations,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function readStoredActivities(enabled: boolean): ActivityEntry[] {
  if (!enabled) return [];
  try {
    const raw = window.localStorage.getItem(ACTIVITY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ActivityEntry =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.timestamp === 'string' &&
          typeof item.module === 'string' &&
          typeof item.action === 'string' &&
          typeof item.detail === 'string' &&
          (item.outcome === 'success' || item.outcome === 'error')
      )
      .slice(0, MAX_ACTIVITY_ENTRIES);
  } catch {
    return [];
  }
}

export function useSecurityState() {
  const [settings, setSettings] = useState<SecuritySettings>(() => readStoredSettings());
  const [activities, setActivities] = useState<ActivityEntry[]>(() =>
    readStoredActivities(readStoredSettings().enableActivityLog)
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [settings]);

  useEffect(() => {
    try {
      if (settings.enableActivityLog) {
        window.localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(activities));
      } else {
        window.localStorage.removeItem(ACTIVITY_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [activities, settings.enableActivityLog]);

  const recordActivity = useCallback(
    (
      module: ActivityModule,
      action: string,
      detail: string,
      outcome: 'success' | 'error' = 'success'
    ) => {
      if (!settings.enableActivityLog) return;
      const entry: ActivityEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestamp: new Date().toISOString(),
        module,
        action,
        detail,
        outcome,
      };
      setActivities((prev) => [entry, ...prev].slice(0, MAX_ACTIVITY_ENTRIES));
    },
    [settings.enableActivityLog]
  );

  const updateSettings = useCallback((patch: Partial<SecuritySettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (!next.enableActivityLog) {
        setActivities([]);
      }
      return next;
    });
  }, []);

  const clearActivityLog = useCallback(() => {
    setActivities([]);
    try {
      window.localStorage.removeItem(ACTIVITY_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const clearAllLocalData = useCallback(() => {
    setActivities([]);
    setSettings(DEFAULT_SETTINGS);
    try {
      window.localStorage.removeItem(ACTIVITY_STORAGE_KEY);
      window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return {
    settings,
    activities,
    recordActivity,
    updateSettings,
    clearActivityLog,
    clearAllLocalData,
  };
}
