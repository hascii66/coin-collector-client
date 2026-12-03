import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import type { OfflineQueueViewModel } from '../hooks/useOfflineQueue';
import type { Translations } from '../utils/i18n';
import type { ThemePalette } from '../utils/theme';

interface SyncStatusBarProps {
  vm: OfflineQueueViewModel;
  theme: ThemePalette;
  t: Translations;
}

function formatSyncTime(iso: string | null): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function SyncStatusBar({ vm, theme, t }: SyncStatusBarProps) {
  const showBar = !vm.isOnline || vm.pendingCount > 0 || vm.syncing || Boolean(vm.toastMessage);
  if (!showBar) return null;

  const bgColor = !vm.isOnline
    ? theme.warningBg
    : vm.toastMessage
    ? theme.expenseSoft
    : theme.actionSoft;
  const fgColor = !vm.isOnline
    ? theme.warningText
    : vm.toastMessage
    ? theme.expense
    : theme.actionInk;

  return (
    <View style={[styles.bar, { backgroundColor: bgColor, borderBottomColor: theme.border }]}>
      <View style={styles.left}>
        {vm.syncing ? (
          <ActivityIndicator size="small" color={fgColor} />
        ) : (
          <Feather
            name={!vm.isOnline ? 'wifi-off' : vm.toastMessage ? 'alert-triangle' : 'refresh-cw'}
            size={14}
            color={fgColor}
          />
        )}
        <Text numberOfLines={1} style={[styles.text, { color: fgColor }]}>
          {!vm.isOnline
            ? `${t.syncOffline}${vm.pendingCount > 0 ? ` · ${vm.pendingCount} ${t.syncPending}` : ''}`
            : vm.syncing
            ? `${t.syncSyncing} (${vm.pendingCount})`
            : vm.toastMessage
            ? `${t.syncDroppedToast}: ${vm.toastMessage}`
            : `${vm.pendingCount} ${t.syncPending}`}
          {vm.lastSyncedAt && !vm.toastMessage ? ` · ${t.syncLastSynced} ${formatSyncTime(vm.lastSyncedAt)}` : ''}
        </Text>
      </View>

      <View style={styles.actions}>
        {vm.isOnline && vm.pendingCount > 0 && !vm.syncing && (
          <Pressable
            accessibilityRole="button"
            onPress={() => void vm.retrySync()}
            style={[styles.retryBtn, { borderColor: fgColor }]}
          >
            <Text style={[styles.retryText, { color: fgColor }]}>{t.syncRetry}</Text>
          </Pressable>
        )}
        {vm.toastMessage && (
          <Pressable accessibilityRole="button" onPress={vm.dismissToast} hitSlop={8}>
            <Feather name="x" size={15} color={fgColor} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 10,
    width: '100%',
    flexShrink: 0,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 },
  text: { fontSize: 12, fontWeight: '700', flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  retryBtn: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  retryText: { fontSize: 11, fontWeight: '800' },
});
