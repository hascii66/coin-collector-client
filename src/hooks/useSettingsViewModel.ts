import { useCallback, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { settingsService } from '../services/settingsService';
import {
  DEFAULT_SETTINGS,
  type AppLanguage,
  type AppSettings,
  type ThemePreference,
} from '../types/settings';
import { getTranslations, type Translations } from '../utils/i18n';
import { resolveTheme, type ThemePalette } from '../utils/theme';

export interface SettingsViewModel {
  settings: AppSettings;
  theme: ThemePalette;
  t: Translations;
  loading: boolean;
  updateCurrency: (currency: string) => Promise<void>;
  updateFirstDayOfMonth: (day: number) => Promise<void>;
  updateTheme: (preference: ThemePreference) => Promise<void>;
  updateLanguage: (language: AppLanguage) => Promise<void>;
}

export function useSettingsViewModel(): SettingsViewModel {
  const systemScheme = useColorScheme();
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    settingsService.load().then((loaded) => {
      setSettings(loaded);
      setLoading(false);
    });
  }, []);

  const persist = useCallback((updater: (prev: AppSettings) => AppSettings) => {
    setSettings((prev) => {
      const next = updater(prev);
      void settingsService.save(next);
      return next;
    });
  }, []);

  const updateCurrency = useCallback(
    async (currency: string) => persist((prev) => ({ ...prev, currency })),
    [persist]
  );

  const updateFirstDayOfMonth = useCallback(
    async (day: number) => {
      const clamped = Math.min(28, Math.max(1, Math.trunc(day || 1)));
      persist((prev) => ({ ...prev, firstDayOfMonth: clamped }));
    },
    [persist]
  );

  const updateTheme = useCallback(
    async (theme: ThemePreference) => persist((prev) => ({ ...prev, theme })),
    [persist]
  );

  const updateLanguage = useCallback(
    async (language: AppLanguage) => persist((prev) => ({ ...prev, language })),
    [persist]
  );

  const theme = useMemo(
    () => resolveTheme(settings.theme, systemScheme),
    [settings.theme, systemScheme]
  );
  const t = useMemo(() => getTranslations(settings.language), [settings.language]);

  return {
    settings,
    theme,
    t,
    loading,
    updateCurrency,
    updateFirstDayOfMonth,
    updateTheme,
    updateLanguage,
  };
}
