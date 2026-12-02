import React from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import type { Translations } from '../utils/i18n';
import type { ThemePalette } from '../utils/theme';

const APP_ICON = require('../../assets/icon.png');

interface SplashScreenProps {
  theme: ThemePalette;
  t: Translations;
}

export function SplashScreen({ theme, t }: SplashScreenProps) {
  return (
    <View style={[styles.root, { backgroundColor: theme.ground }]}>
      <View
        style={[
          styles.iconHalo,
          { backgroundColor: theme.actionSoft, borderColor: theme.action },
        ]}
      >
        <Image source={APP_ICON} style={styles.icon} />
      </View>
      <Text style={[styles.title, { color: theme.text }]}>{t.appName}</Text>
      <Text style={[styles.tagline, { color: theme.textSecondary }]}>{t.tagline}</Text>
      <ActivityIndicator size="small" color={theme.actionInk} style={styles.spinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  iconHalo: {
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  icon: {
    width: 82,
    height: 82,
    borderRadius: 41,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 4,
  },
  spinner: {
    marginTop: 26,
  },
});
