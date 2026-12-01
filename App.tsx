import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationShell, type AppTab } from './src/components/TabBar';
import { TransactionFormModal } from './src/components/TransactionFormModal';
import { useAuthViewModel } from './src/hooks/useAuthViewModel';
import { useCategoriesViewModel } from './src/hooks/useCategoriesViewModel';
import { useReportsViewModel } from './src/hooks/useReportsViewModel';
import { useSettingsViewModel } from './src/hooks/useSettingsViewModel';
import { useTransactionsViewModel } from './src/hooks/useTransactionsViewModel';
import { AuthView } from './src/views/AuthView';
import { CategoriesView } from './src/views/CategoriesView';
import { ReportsView } from './src/views/ReportsView';
import { SettingsView } from './src/views/SettingsView';
import { TransactionsView } from './src/views/TransactionsView';
import type { TransactionDTO } from './src/types/transaction';

const APP_ICON = require('./assets/icon.png');

export default function App() {
  const [tab, setTab] = useState<AppTab>('transactions');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionDTO | null>(null);

  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const authVM = useAuthViewModel();
  const settingsVM = useSettingsViewModel();
  const { theme, t, settings } = settingsVM;
  const authed = Boolean(authVM.user);

  const txVM = useTransactionsViewModel(authed, settings.firstDayOfMonth);
  const catVM = useCategoriesViewModel(authed);
  const repVM = useReportsViewModel(authed && tab === 'reports', settings.firstDayOfMonth);

  // Sync browser ground, color-scheme, and selection accent on web for cohesive light/dark chrome.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.style.backgroundColor = theme.ground;
    document.documentElement.style.colorScheme = theme.mode;
    document.body.style.backgroundColor = theme.ground;
  }, [theme.ground, theme.mode]);

  const openQuickAdd = () => {
    txVM.clearError();
    setEditingTx(null);
    setModalOpen(true);
  };

  const openEditTx = (tx: TransactionDTO) => {
    txVM.clearError();
    setEditingTx(tx);
    setModalOpen(true);
  };

  if (authVM.loading) {
    return (
      <SafeAreaView style={[styles.centered, { backgroundColor: theme.ground }]}>
        <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={theme.action} />
      </SafeAreaView>
    );
  }

  if (!authVM.user) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: theme.ground }]}>
        <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
        <AuthView
          vm={authVM}
          theme={theme}
          t={t}
          language={settings.language}
          onToggleLanguage={(lang) => void settingsVM.updateLanguage(lang)}
          onToggleTheme={(pref) => void settingsVM.updateTheme(pref)}
        />
      </SafeAreaView>
    );
  }

  const activeScreen = (
    <View style={[styles.workspace, isDesktop && styles.workspaceDesktop]}>
      {tab === 'transactions' && (
        <TransactionsView
          vm={txVM}
          categories={catVM.categories}
          currency={settings.currency}
          lang={settings.language}
          theme={theme}
          t={t}
          isDesktop={isDesktop}
          onAddNew={openQuickAdd}
          onEdit={openEditTx}
        />
      )}
      {tab === 'categories' && (
        <CategoriesView vm={catVM} theme={theme} t={t} isDesktop={isDesktop} />
      )}
      {tab === 'reports' && (
        <ReportsView
          vm={repVM}
          currency={settings.currency}
          lang={settings.language}
          theme={theme}
          t={t}
          isDesktop={isDesktop}
        />
      )}
      {tab === 'settings' && (
        <SettingsView
          vm={settingsVM}
          userEmail={authVM.user.email}
          isDesktop={isDesktop}
          onSignOut={authVM.signOut}
        />
      )}
    </View>
  );

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.ground }]}>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />

      {isDesktop ? (
        <View style={styles.desktopShell}>
          <NavigationShell
            active={tab}
            onSelect={setTab}
            onQuickAdd={openQuickAdd}
            isDesktop
            theme={theme}
            t={t}
            userEmail={authVM.user.email}
            currency={settings.currency}
            firstDayOfMonth={settings.firstDayOfMonth}
          />
          <View style={styles.desktopMain}>{activeScreen}</View>
        </View>
      ) : (
        <View style={styles.mobileShell}>
          <View
            style={[
              styles.mobileTopBar,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={styles.mobileBrandRow}>
              <Image source={APP_ICON} style={styles.mobileBrandIcon} />
              <Text style={[styles.mobileBrand, { color: theme.text }]}>{t.appName}</Text>
            </View>
            <Text style={[styles.mobileMeta, { color: theme.textMuted }]}>
              {settings.currency} · {t.dayPrefix} {settings.firstDayOfMonth}
            </Text>
          </View>

          <View style={styles.mobileBody}>{activeScreen}</View>

          <NavigationShell
            active={tab}
            onSelect={setTab}
            onQuickAdd={openQuickAdd}
            isDesktop={false}
            theme={theme}
            t={t}
            userEmail={authVM.user.email}
            currency={settings.currency}
            firstDayOfMonth={settings.firstDayOfMonth}
          />
        </View>
      )}

      <TransactionFormModal
        visible={modalOpen}
        editing={editingTx}
        categories={catVM.categories}
        submitError={txVM.error}
        theme={theme}
        t={t}
        onClose={() => setModalOpen(false)}
        onSubmit={async (input) => {
          const ok = editingTx
            ? await txVM.editTransaction(editingTx.id, input)
            : await txVM.addTransaction(input);
          if (ok && tab === 'reports') {
            void repVM.refresh();
          }
          return ok;
        }}
        onDelete={async (id) => {
          await txVM.deleteTransaction(id);
          if (tab === 'reports') {
            void repVM.refresh();
          }
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  desktopShell: { flex: 1, flexDirection: 'row' },
  desktopMain: { flex: 1, alignItems: 'center' },
  mobileShell: { flex: 1 },
  mobileTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  mobileBrandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mobileBrandIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  mobileBrand: { fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  mobileMeta: { fontSize: 12, fontWeight: '600' },
  mobileBody: { flex: 1 },
  workspace: { flex: 1, width: '100%' },
  workspaceDesktop: { maxWidth: 1040 },
});
