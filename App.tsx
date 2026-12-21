import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { StatusBar } from "expo-status-bar";
import { LockScreen } from "./src/components/LockScreen";
import { AppButton, installWebPressFeedback } from "./src/components/common";
import { PendingRecurringSheet } from "./src/components/PendingRecurringSheet";
import { PendingInvitesSheet } from "./src/components/PendingInvitesSheet";
import { PendingTripInviteBanner } from "./src/components/PendingTripInviteBanner";
import { QuickFxIcon } from "./src/components/QuickFxIcon";
import { QuickFxSheet } from "./src/components/QuickFxSheet";
import { ScreenshotPreviewSheet } from "./src/components/ScreenshotPreviewSheet";
import { SlipCaptureSheet } from "./src/components/SlipCaptureSheet";
import { SlipConsentSheet } from "./src/components/SlipConsentSheet";
import { SlipPreviewSheet } from "./src/components/SlipPreviewSheet";
import { SlipPrivacyNoticeSheet } from "./src/components/SlipPrivacyNoticeSheet";
import { SplashScreen } from "./src/components/SplashScreen";
import { SyncStatusBar } from "./src/components/SyncStatusBar";
import {
  isMobileSubPageRoute,
  NavigationShell,
  type AppTab,
} from "./src/components/TabBar";
import { TransactionFormModal } from "./src/components/TransactionFormModal";
import { LockProvider, useAppLock } from "./src/hooks/useAppLock";
import { useAccountFilter } from "./src/hooks/useAccountFilter";
import { useSourceAppFilter } from "./src/hooks/useSourceAppFilter";
import { useAccounts } from "./src/hooks/useAccounts";
import {
  useAuthViewModel,
  type AuthViewModel,
} from "./src/hooks/useAuthViewModel";
import { useBudgets } from "./src/hooks/useBudgets";
import { useCategoriesViewModel } from "./src/hooks/useCategoriesViewModel";
import { NetworkProvider } from "./src/hooks/useNetworkStatus";
import { useOfflineQueue } from "./src/hooks/useOfflineQueue";
import { clearComparisonCache } from "./src/hooks/useComparison";
import { useRecurring } from "./src/hooks/useRecurring";
import { useRecurringPending } from "./src/hooks/useRecurringPending";
import {
  clearRecurringPreviewCache,
  useRecurringPreview,
} from "./src/hooks/useRecurringPreview";
import { useReportsViewModel } from "./src/hooks/useReportsViewModel";
import { useQuickFx } from "./src/hooks/useQuickFx";
import { useSearch } from "./src/hooks/useSearch";
import { useSettingsViewModel } from "./src/hooks/useSettingsViewModel";
import { useSlipCapture } from "./src/hooks/useSlipCapture";
import { useTransactionsViewModel } from "./src/hooks/useTransactionsViewModel";
import { useTrips } from "./src/hooks/useTrips";
import { AccountsView } from "./src/views/AccountsView";
import { AuthView } from "./src/views/AuthView";
import { BudgetsView } from "./src/views/BudgetsView";
import { CategoriesView } from "./src/views/CategoriesView";
import { RecurringView } from "./src/views/RecurringView";
import { ReportsView } from "./src/views/ReportsView";
import { SearchView } from "./src/views/SearchView";
import {
  resetSettingsScrollPosition,
  SettingsView,
} from "./src/views/SettingsView";
import { TransactionsView } from "./src/views/TransactionsView";
import { TripDetailView } from "./src/views/TripDetailView";
import { TripsListView } from "./src/views/TripsListView";
import type { SlipTransactionDraft } from "./src/types/slip";
import type { TransactionDTO } from "./src/types/transaction";

const APP_ICON = require("./assets/icon.png");

export default function App() {
  return (
    <NetworkProvider>
      <AuthLockedRoot />
    </NetworkProvider>
  );
}

function AuthLockedRoot() {
  const authVM = useAuthViewModel();
  return (
    <LockProvider authed={Boolean(authVM.user)}>
      <AppShell authVM={authVM} />
    </LockProvider>
  );
}

function AppShell({ authVM }: { authVM: AuthViewModel }) {
  const [tab, setTab] = useState<AppTab>("transactions");
  const prevRootTabRef = useRef<AppTab>("transactions");
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [invitesSheetOpen, setInvitesSheetOpen] = useState(false);
  const [showRecurring, setShowRecurring] = useState(false);
  const [showAccounts, setShowAccounts] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionDTO | null>(null);
  const [slipDraft, setSlipDraft] = useState<SlipTransactionDraft | null>(null);

  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const lockVM = useAppLock();
  const settingsVM = useSettingsViewModel();
  const { theme, t, settings } = settingsVM;
  const authed = Boolean(authVM.user);
  const quickFxVM = useQuickFx(settings.currency, t, {
    shortcutEnabled: authed && lockVM.lockState !== "locked",
  });

  const accountsVM = useAccounts(authed);
  const accountFilterVM = useAccountFilter();
  const sourceAppFilterVM = useSourceAppFilter();

  useEffect(() => {
    if (
      accountFilterVM.selectedAccountId !== "all" &&
      accountsVM.accounts.length > 0 &&
      !accountsVM.accounts.some(
        (a) => a.id === accountFilterVM.selectedAccountId,
      )
    ) {
      accountFilterVM.resetFilter();
    }
  }, [
    accountsVM.accounts,
    accountFilterVM.selectedAccountId,
    accountFilterVM.resetFilter,
  ]);

  const txVM = useTransactionsViewModel(
    authed,
    settings.firstDayOfMonth,
    accountFilterVM.activeAccountId,
    sourceAppFilterVM.activeSourceApp,
  );
  const catVM = useCategoriesViewModel(authed);
  const searchVM = useSearch(
    authed && tab === "search",
    accountFilterVM.activeAccountId,
    sourceAppFilterVM.activeSourceApp,
  );
  const budVM = useBudgets(
    authed && (tab === "budgets" || tab === "reports"),
    settings.firstDayOfMonth,
    accountFilterVM.activeAccountId,
  );
  const repVM = useReportsViewModel(
    authed && tab === "reports",
    settings.firstDayOfMonth,
    accountFilterVM.activeAccountId,
    sourceAppFilterVM.activeSourceApp,
  );
  const tripsVM = useTrips(authed, authVM.user?.id, authVM.user?.email);
  const recVM = useRecurring(authed && tab === "settings" && showRecurring);
  const upcoming7VM = useRecurringPreview(authed && tab === "transactions", 7);
  const preview30VM = useRecurringPreview(
    authed && tab === "settings" && showRecurring,
    30,
  );

  const refreshAllActive = useCallback(() => {
    clearComparisonCache();
    clearRecurringPreviewCache();
    void txVM.refresh();
    void catVM.refresh();
    void accountsVM.refresh();
    if (tab === "transactions") void upcoming7VM.refresh(true);
    if (tab === "search") void searchVM.refresh();
    if (tab === "budgets" || tab === "reports") void budVM.refresh();
    if (tab === "reports") void repVM.refresh();
    if (tab === "trips") void tripsVM.refresh();
    if (tab === "settings" && showRecurring) {
      void recVM.refresh();
      void preview30VM.refresh(true);
    }
  }, [
    tab,
    showRecurring,
    txVM.refresh,
    catVM.refresh,
    accountsVM.refresh,
    upcoming7VM.refresh,
    searchVM.refresh,
    budVM.refresh,
    repVM.refresh,
    tripsVM.refresh,
    recVM.refresh,
    preview30VM.refresh,
  ]);

  const slipVM = useSlipCapture(t, {
    userId: authVM.user?.id,
    defaultAccountId: accountsVM.defaultAccount?.id ?? null,
    categories: catVM.categories,
    baseCurrency: settings.currency,
    onImported: refreshAllActive,
    onFallbackToManual: () => {
      txVM.clearError();
      setEditingTx(null);
      setSlipDraft(null);
      setModalOpen(true);
    },
  });

  const pendingVM = useRecurringPending(
    authed,
    Math.max(txVM.pendingRecurringCount, recVM.pendingRecurringCount),
    refreshAllActive,
  );

  useEffect(() => {
    const extCount = Math.max(
      txVM.pendingRecurringCount,
      recVM.pendingRecurringCount,
    );
    if (extCount > 0) {
      pendingVM.syncExternalCount(extCount);
    }
  }, [
    txVM.pendingRecurringCount,
    recVM.pendingRecurringCount,
    pendingVM.syncExternalCount,
  ]);

  const handleTempIdReconciled = useCallback(
    (tempId: string, realId: string) => {
      setSelectedTripId((curr) => (curr === tempId ? realId : curr));
      if (accountFilterVM.selectedAccountId === tempId) {
        accountFilterVM.setSelectedAccountId(realId);
      }
    },
    [accountFilterVM.selectedAccountId, accountFilterVM.setSelectedAccountId],
  );

  const offlineVM = useOfflineQueue(
    authed,
    refreshAllActive,
    handleTempIdReconciled,
  );

  // Lock mobile web root to dynamic viewport height (100dvh) so top/bottom bars stay pinned.
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    document.documentElement.style.backgroundColor = theme.ground;
    document.documentElement.style.colorScheme = theme.mode;
    document.documentElement.style.height = "100dvh";
    document.documentElement.style.overflow = "hidden";
    document.body.style.backgroundColor = theme.ground;
    document.body.style.height = "100dvh";
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    const rootEl = document.getElementById("root");
    if (rootEl) {
      rootEl.style.height = "100dvh";
      rootEl.style.maxHeight = "100dvh";
      rootEl.style.overflow = "hidden";
    }
  }, [theme.ground, theme.mode]);

  useEffect(() => {
    if (Platform.OS !== "web") return;
    return installWebPressFeedback();
  }, []);

  // Dismiss static pre-JS PWA splash smoothly once auth state resolves.
  useEffect(() => {
    if (
      Platform.OS !== "web" ||
      typeof document === "undefined" ||
      authVM.loading
    )
      return;
    const splash = document.getElementById("pwa-splash");
    if (!splash) return;
    splash.style.pointerEvents = "none";
    splash.style.opacity = "0";
    const timer = setTimeout(() => splash.remove(), 220);
    return () => clearTimeout(timer);
  }, [authVM.loading]);

  // Track user interactions on web (throttled 30s inside useAppLock) while unlocked.
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    if (!authed || lockVM.lockState === "locked") return;
    const onAct = () => lockVM.recordActivity();
    window.addEventListener("pointerdown", onAct, { passive: true });
    window.addEventListener("keydown", onAct, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onAct);
      window.removeEventListener("keydown", onAct);
    };
  }, [authed, lockVM.lockState, lockVM.recordActivity]);

  const handleSelectTab = (next: AppTab) => {
    if (
      tab === "transactions" ||
      tab === "trips" ||
      tab === "reports" ||
      tab === "settings"
    ) {
      prevRootTabRef.current = tab;
    }
    setTab(next);
    if (next !== "trips") {
      setSelectedTripId(null);
    }
    if (next !== "settings") {
      setShowRecurring(false);
      setShowAccounts(false);
    }
  };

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
      <SafeAreaView style={[styles.root, { backgroundColor: theme.ground }]}>
        <StatusBar style={theme.mode === "dark" ? "light" : "dark"} />
        <SplashScreen theme={theme} t={t} />
      </SafeAreaView>
    );
  }

  if (!authVM.user) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: theme.ground }]}>
        <StatusBar style={theme.mode === "dark" ? "light" : "dark"} />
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
      {tab === "transactions" && (
        <TransactionsView
          vm={txVM}
          categories={catVM.categories}
          accounts={accountsVM.accounts}
          selectedAccountId={accountFilterVM.selectedAccountId}
          onSelectAccount={accountFilterVM.setSelectedAccountId}
          selectedSourceApp={sourceAppFilterVM.selectedSourceApp}
          onSelectSourceApp={sourceAppFilterVM.setSelectedSourceApp}
          upcomingItems={upcoming7VM.items}
          pendingVM={pendingVM}
          currency={settings.currency}
          lang={settings.language}
          theme={theme}
          t={t}
          isDesktop={isDesktop}
          onAddNew={openQuickAdd}
          onEdit={openEditTx}
          onScanSlip={() => void slipVM.openCapture()}
          onOpenTrips={() => {
            setSelectedTripId(null);
            setTab("trips");
          }}
        />
      )}
      {tab === "search" && (
        <SearchView
          vm={searchVM}
          categories={catVM.categories}
          accounts={accountsVM.accounts}
          selectedAccountId={accountFilterVM.selectedAccountId}
          onSelectAccount={accountFilterVM.setSelectedAccountId}
          selectedSourceApp={sourceAppFilterVM.selectedSourceApp}
          onSelectSourceApp={sourceAppFilterVM.setSelectedSourceApp}
          currency={settings.currency}
          lang={settings.language}
          theme={theme}
          t={t}
          isDesktop={isDesktop}
          onEdit={openEditTx}
          onChanged={() => void txVM.refresh()}
          onOpenTrips={() => {
            setSelectedTripId(null);
            setTab("trips");
          }}
          onBack={() => handleSelectTab(prevRootTabRef.current)}
        />
      )}
      {tab === "trips" &&
        (selectedTripId ? (
          <TripDetailView
            tripId={selectedTripId}
            currentUserId={authVM.user.id}
            categories={catVM.categories}
            defaultDisplayCurrency={settings.currency}
            lang={settings.language}
            theme={theme}
            t={t}
            isDesktop={isDesktop}
            onBack={() => setSelectedTripId(null)}
            onTripChanged={() => {
              void tripsVM.refresh();
              void txVM.refresh();
            }}
            onOpenQuickFx={quickFxVM.openWithPrefill}
            onCreateCategory={catVM.addCategory}
          />
        ) : (
          <TripsListView
            trips={tripsVM.trips}
            loading={tripsVM.loading}
            error={tripsVM.error}
            defaultBaseCurrency={settings.currency}
            theme={theme}
            t={t}
            isDesktop={isDesktop}
            onSelectTrip={(id) => setSelectedTripId(id)}
            onCreateTrip={tripsVM.createTrip}
            onRefresh={() => void tripsVM.refresh()}
          />
        ))}
      {tab === "accounts" && (
        <AccountsView
          vm={accountsVM}
          categories={catVM.categories}
          currency={settings.currency}
          lang={settings.language}
          theme={theme}
          t={t}
          isDesktop={isDesktop}
          onBack={() => handleSelectTab("settings")}
        />
      )}
      {tab === "budgets" && (
        <BudgetsView
          vm={budVM}
          categories={catVM.categories}
          accounts={accountsVM.accounts}
          selectedAccountId={accountFilterVM.selectedAccountId}
          onSelectAccount={accountFilterVM.setSelectedAccountId}
          currency={settings.currency}
          lang={settings.language}
          theme={theme}
          t={t}
          isDesktop={isDesktop}
          onBack={() => handleSelectTab("settings")}
        />
      )}
      {tab === "categories" && (
        <CategoriesView
          vm={catVM}
          theme={theme}
          t={t}
          isDesktop={isDesktop}
          onBack={() => handleSelectTab("settings")}
        />
      )}
      {tab === "reports" && (
        <ReportsView
          vm={repVM}
          budgets={budVM.items}
          categories={catVM.categories}
          accounts={accountsVM.accounts}
          selectedAccountId={accountFilterVM.selectedAccountId}
          onSelectAccount={accountFilterVM.setSelectedAccountId}
          selectedSourceApp={sourceAppFilterVM.selectedSourceApp}
          onSelectSourceApp={sourceAppFilterVM.setSelectedSourceApp}
          firstDayOfMonth={settings.firstDayOfMonth}
          currency={settings.currency}
          lang={settings.language}
          theme={theme}
          t={t}
          isDesktop={isDesktop}
        />
      )}
      {tab === "settings" &&
        (showAccounts ? (
          <AccountsView
            vm={accountsVM}
            categories={catVM.categories}
            currency={settings.currency}
            lang={settings.language}
            theme={theme}
            t={t}
            isDesktop={isDesktop}
            onBack={() => setShowAccounts(false)}
          />
        ) : showRecurring ? (
          <RecurringView
            vm={recVM}
            previewVM={preview30VM}
            pendingVM={pendingVM}
            categories={catVM.categories}
            accounts={accountsVM.accounts}
            currency={settings.currency}
            firstDayOfMonth={settings.firstDayOfMonth}
            lang={settings.language}
            theme={theme}
            t={t}
            isDesktop={isDesktop}
            onBack={() => setShowRecurring(false)}
            onChanged={() => {
              void txVM.refresh();
              void catVM.refresh();
              void accountsVM.refresh();
              void preview30VM.refresh(true);
              void upcoming7VM.refresh(true);
            }}
          />
        ) : (
          <SettingsView
            vm={settingsVM}
            lockVm={lockVM}
            slipVm={slipVM}
            accounts={accountsVM.accounts}
            defaultAccountId={accountsVM.defaultAccount?.id ?? null}
            userEmail={authVM.user.email}
            isDesktop={isDesktop}
            onSignOut={async () => {
              resetSettingsScrollPosition();
              await lockVM.clearLockOnSignOut();
              await authVM.signOut();
            }}
            onOpenRecurring={() => setShowRecurring(true)}
            onOpenAccounts={() => setShowAccounts(true)}
            onOpenCategories={() => setTab("categories")}
            onOpenBudgets={() => setTab("budgets")}
            onImported={() => {
              void txVM.refresh();
              void catVM.refresh();
              void accountsVM.refresh();
              void budVM.refresh();
              void repVM.refresh();
              void recVM.refresh();
              void preview30VM.refresh(true);
              void upcoming7VM.refresh(true);
            }}
          />
        ))}
    </View>
  );

  const isLocked = authed && lockVM.lockState === "locked";
  const isMobileSubPage = isMobileSubPageRoute(
    tab,
    selectedTripId,
    showAccounts,
    showRecurring,
  );

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: theme.ground }]}
      onStartShouldSetResponderCapture={() => {
        if (!isLocked) lockVM.recordActivity();
        return false;
      }}
    >
      <StatusBar style={theme.mode === "dark" ? "light" : "dark"} />

      {isDesktop ? (
        <View style={styles.desktopShell}>
          <NavigationShell
            active={tab}
            onSelect={handleSelectTab}
            onQuickAdd={openQuickAdd}
            isDesktop
            theme={theme}
            t={t}
            userEmail={authVM.user.email}
            currency={settings.currency}
            firstDayOfMonth={settings.firstDayOfMonth}
            onOpenQuickFx={quickFxVM.open}
          />
          <View style={styles.desktopMain}>
            <SyncStatusBar vm={offlineVM} theme={theme} t={t} />
            {authVM.verificationStatus === "verified" && (
              <View
                style={[
                  styles.defaultToastBar,
                  {
                    backgroundColor: theme.incomeSoft,
                    borderBottomColor: theme.border,
                  },
                ]}
              >
                <Feather name="check-circle" size={15} color={theme.income} />
                <Text
                  style={[styles.defaultToastText, { color: theme.income }]}
                >
                  {t.emailVerifiedSignedInNotice}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.cancel}
                  onPress={authVM.dismissVerification}
                  hitSlop={8}
                >
                  <Feather name="x" size={15} color={theme.income} />
                </Pressable>
              </View>
            )}
            {accountsVM.showDefaultAccountToast && (
              <View
                style={[
                  styles.defaultToastBar,
                  {
                    backgroundColor: theme.actionSoft,
                    borderBottomColor: theme.border,
                  },
                ]}
              >
                <Feather name="info" size={14} color={theme.actionInk} />
                <Text
                  style={[styles.defaultToastText, { color: theme.actionInk }]}
                >
                  {t.backfilledDefaultAccountToast}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={accountsVM.dismissDefaultAccountToast}
                  hitSlop={8}
                >
                  <Feather name="x" size={15} color={theme.actionInk} />
                </Pressable>
              </View>
            )}
            <PendingTripInviteBanner
              count={tripsVM.pendingInvites.length}
              theme={theme}
              t={t}
              onPress={() => setInvitesSheetOpen(true)}
            />
            {activeScreen}
          </View>
        </View>
      ) : (
        <View style={styles.mobileShell}>
          {!isMobileSubPage && (
            <View
              style={[
                styles.mobileTopBar,
                Platform.OS === "web" &&
                  ({
                    paddingTop: "calc(11px + env(safe-area-inset-top))",
                  } as object),
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <View style={styles.mobileBrandRow}>
                <Image source={APP_ICON} style={styles.mobileBrandIcon} />
                <Text style={[styles.mobileBrand, { color: theme.text }]}>
                  {t.appName}
                </Text>
              </View>
              <View style={styles.mobileTopRight}>
                <Text style={[styles.mobileMeta, { color: theme.textMuted }]}>
                  {settings.currency} · {t.dayPrefix} {settings.firstDayOfMonth}
                </Text>
                <AppButton
                  label=""
                  iconNode={<QuickFxIcon size={16} color={theme.text} />}
                  variant="outline"
                  size="sm"
                  theme={theme}
                  accessibilityLabel={t.quickFx}
                  onPress={quickFxVM.open}
                  style={styles.mobileQuickFxBtn}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.navSearch}
                  onPress={() =>
                    handleSelectTab(
                      tab === "search" ? prevRootTabRef.current : "search",
                    )
                  }
                  style={[
                    styles.mobileSearchBtn,
                    {
                      backgroundColor:
                        tab === "search" ? theme.actionSoft : theme.surface,
                    },
                  ]}
                >
                  <Feather
                    name="search"
                    size={16}
                    color={
                      tab === "search" ? theme.actionInk : theme.textSecondary
                    }
                  />
                </Pressable>
              </View>
            </View>
          )}

          <SyncStatusBar vm={offlineVM} theme={theme} t={t} />
          {authVM.verificationStatus === "verified" && (
            <View
              style={[
                styles.defaultToastBar,
                {
                  backgroundColor: theme.incomeSoft,
                  borderBottomColor: theme.border,
                },
              ]}
            >
              <Feather name="check-circle" size={15} color={theme.income} />
              <Text style={[styles.defaultToastText, { color: theme.income }]}>
                {t.emailVerifiedSignedInNotice}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.cancel}
                onPress={authVM.dismissVerification}
                hitSlop={8}
              >
                <Feather name="x" size={15} color={theme.income} />
              </Pressable>
            </View>
          )}
          {accountsVM.showDefaultAccountToast && (
            <View
              style={[
                styles.defaultToastBar,
                {
                  backgroundColor: theme.actionSoft,
                  borderBottomColor: theme.border,
                },
              ]}
            >
              <Feather name="info" size={14} color={theme.actionInk} />
              <Text
                style={[styles.defaultToastText, { color: theme.actionInk }]}
              >
                {t.backfilledDefaultAccountToast}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={accountsVM.dismissDefaultAccountToast}
                hitSlop={8}
              >
                <Feather name="x" size={15} color={theme.actionInk} />
              </Pressable>
            </View>
          )}
          <PendingTripInviteBanner
            count={tripsVM.pendingInvites.length}
            theme={theme}
            t={t}
            onPress={() => setInvitesSheetOpen(true)}
          />

          <View
            style={[
              styles.mobileBody,
              isMobileSubPage &&
                Platform.OS === "web" &&
                ({
                  paddingTop: "env(safe-area-inset-top)",
                  paddingBottom: "env(safe-area-inset-bottom)",
                } as object),
            ]}
          >
            {activeScreen}
          </View>

          {!isMobileSubPage && (
            <NavigationShell
              active={tab}
              onSelect={handleSelectTab}
              onQuickAdd={openQuickAdd}
              isDesktop={false}
              theme={theme}
              t={t}
              userEmail={authVM.user.email}
              currency={settings.currency}
              firstDayOfMonth={settings.firstDayOfMonth}
              onOpenQuickFx={quickFxVM.open}
            />
          )}
        </View>
      )}

      <TransactionFormModal
        visible={modalOpen}
        editing={editingTx}
        categories={catVM.categories}
        accounts={accountsVM.accounts}
        defaultAccountId={accountsVM.defaultAccount?.id}
        baseCurrency={settings.currency}
        submitError={txVM.error}
        endedTrips={tripsVM.trips}
        onOpenQuickFx={quickFxVM.openWithPrefill}
        slipDraft={slipDraft}
        slipDeclinedNotice={slipVM.declinedManualNotice}
        onScanSlip={() => {
          setModalOpen(false);
          void slipVM.openCapture();
        }}
        onEnableSlipAi={slipVM.openConsentSheet}
        theme={theme}
        t={t}
        onClose={() => {
          setModalOpen(false);
          setSlipDraft(null);
          slipVM.clearDeclinedNotice();
        }}
        onSubmit={async (input) => {
          const ok = editingTx
            ? await txVM.editTransaction(editingTx.id, input)
            : await txVM.addTransaction(input);
          if (ok) {
            clearComparisonCache();
            void accountsVM.refresh();
            if (tab === "search") void searchVM.refresh();
            if (tab === "reports") void repVM.refresh();
            if (tab === "budgets" || tab === "reports") void budVM.refresh();
          }
          return ok;
        }}
        onDelete={async (id) => {
          await txVM.deleteTransaction(id);
          clearComparisonCache();
          void accountsVM.refresh();
          if (tab === "search") void searchVM.refresh();
          if (tab === "reports") void repVM.refresh();
          if (tab === "budgets" || tab === "reports") void budVM.refresh();
        }}
      />

      <PendingRecurringSheet
        vm={pendingVM}
        categories={catVM.categories}
        currency={settings.currency}
        lang={settings.language}
        theme={theme}
        t={t}
      />

      <PendingInvitesSheet
        visible={invitesSheetOpen}
        invites={tripsVM.pendingInvites}
        lang={settings.language}
        theme={theme}
        t={t}
        onClose={() => setInvitesSheetOpen(false)}
        onAccept={tripsVM.acceptInvite}
        onDecline={tripsVM.declineInvite}
      />

      <QuickFxSheet
        vm={quickFxVM}
        baseCurrency={settings.currency}
        lang={settings.language}
        theme={theme}
        t={t}
      />

      <SlipCaptureSheet vm={slipVM} theme={theme} t={t} />

      <SlipConsentSheet
        visible={slipVM.consentSheetOpen}
        theme={theme}
        t={t}
        onAccept={() => void slipVM.acceptConsent()}
        onDecline={() => void slipVM.declineConsent()}
        onLearnMore={slipVM.openPrivacyNotice}
        onClose={slipVM.closeConsentSheet}
      />

      <SlipPrivacyNoticeSheet
        visible={slipVM.privacyNoticeOpen}
        theme={theme}
        t={t}
        onClose={slipVM.closePrivacyNotice}
      />

      <SlipPreviewSheet
        visible={slipVM.step === "preview"}
        analysis={slipVM.singleAnalysis}
        model={slipVM.result?.model}
        cached={slipVM.result?.cached}
        categories={catVM.categories}
        theme={theme}
        t={t}
        onApply={(draft) => {
          const applied = slipVM.applyToTransactionForm(draft);
          txVM.clearError();
          setEditingTx(null);
          setSlipDraft(applied);
          setModalOpen(true);
        }}
        onEditManually={slipVM.enterManually}
        onRetry={() => void slipVM.retry()}
        onCancel={slipVM.reset}
        onCreateCategory={async (name, type) =>
          catVM.addCategory({ name, type, icon: "tag", color: "#85CCD1" })
        }
      />

      <ScreenshotPreviewSheet
        visible={
          slipVM.step === "preview_multi" ||
          slipVM.step === "importing" ||
          slipVM.step === "done_multi"
        }
        analysis={slipVM.screenshotAnalysis}
        items={slipVM.multiItems}
        importing={slipVM.step === "importing"}
        importProgress={slipVM.importProgress}
        importResult={slipVM.importResult}
        rateLimitRemainingSec={slipVM.rateLimitRemainingSec}
        model={slipVM.result?.model}
        cached={slipVM.result?.cached}
        categories={catVM.categories}
        theme={theme}
        t={t}
        onToggleItem={slipVM.toggleTransaction}
        onSelectAll={slipVM.selectAll}
        onDeselectAll={slipVM.deselectAll}
        onEditItem={slipVM.editTransaction}
        onImportSelected={() => void slipVM.importSelected()}
        onEditManually={slipVM.enterManually}
        onRetry={() => void slipVM.retry()}
        onCancel={slipVM.reset}
        onCreateCategory={async (name, type) =>
          catVM.addCategory({ name, type, icon: "tag", color: "#85CCD1" })
        }
      />

      {isLocked && (
        <View style={styles.lockLayer}>
          <SyncStatusBar vm={offlineVM} theme={theme} t={t} />
          <View style={styles.lockOverlayBody}>
            <LockScreen
              vm={lockVM}
              theme={theme}
              t={t}
              onSignOut={authVM.signOut}
            />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0, overflow: "hidden" },
  desktopShell: { flex: 1, flexDirection: "row", minHeight: 0 },
  desktopMain: {
    flex: 1,
    alignItems: "center",
    minHeight: 0,
    overflow: "hidden",
  },
  mobileShell: { flex: 1, minHeight: 0, overflow: "hidden" },
  mobileTopBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
    flexShrink: 0,
  },
  mobileBrandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  mobileBrandIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  mobileBrand: { fontSize: 17, fontWeight: "800", letterSpacing: -0.3 },
  mobileTopRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  mobileMeta: { fontSize: 12, fontWeight: "600" },
  mobileSearchBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  mobileQuickFxBtn: { paddingHorizontal: 8, paddingVertical: 8 },
  mobileBody: { flex: 1, minHeight: 0, overflow: "hidden" },
  workspace: { flex: 1, width: "100%", minHeight: 0 },
  workspaceDesktop: { maxWidth: 1120 },
  lockLayer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 100,
  },
  lockOverlayBody: {
    flex: 1,
    position: "relative",
  },
  defaultToastBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    width: "100%",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  defaultToastText: { flex: 1, fontSize: 12, fontWeight: "700" },
});
