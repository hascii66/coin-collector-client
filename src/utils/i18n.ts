import type { AppLanguage } from "../types/settings";

export interface Translations {
  appName: string;
  tagline: string;
  navLedger: string;
  navSearch: string;
  navCategories: string;
  navReports: string;
  navSettings: string;
  navTrips: string;
  addTransaction: string;
  quickAdd: string;
  prev: string;
  next: string;
  all: string;
  income: string;
  expense: string;
  netBalance: string;
  moneyIn: string;
  moneyOut: string;
  transactions: string;
  searchPlaceholder: string;
  exportCSV: string;
  exportJSON: string;
  edit: string;
  delete: string;
  cancel: string;
  save: string;
  saving: string;
  confirmDelete: string;
  newTransaction: string;
  editTransaction: string;
  amountLabel: string;
  amountPlaceholder: string;
  categoryLabel: string;
  categoryPlaceholder: string;
  dateLabel: string;
  today: string;
  yesterday: string;
  noteLabel: string;
  notePlaceholder: string;
  errAmountPositive: string;
  errCategoryRequired: string;
  errInvalidDate: string;
  errFutureDate: string;
  done: string;
  transactionDetail: string;
  createdAtLabel: string;
  updatedAtLabel: string;
  deleteConfirmBody: string;
  navBudgets: string;
  budgetsTitle: string;
  budgetsSubtitle: string;
  addBudget: string;
  editBudget: string;
  overallBudget: string;
  budgetAmountLabel: string;
  budgetPeriodLabel: string;
  budgetSpent: string;
  budgetRemaining: string;
  budgetOver: string;
  budgetsSummaryTitle: string;
  emptyBudgetsTitle: string;
  emptyBudgetsBody: string;
  recurringTitle: string;
  recurringSubtitle: string;
  recurringManage: string;
  addRecurring: string;
  editRecurring: string;
  frequencyLabel: string;
  freqDaily: string;
  freqWeekly: string;
  freqMonthly: string;
  freqYearly: string;
  intervalLabel: string;
  dayOfMonthLabel: string;
  startDateLabel: string;
  endDateLabel: string;
  nextRunLabel: string;
  emptyRecurringTitle: string;
  emptyRecurringBody: string;
  noNote: string;
  emptyTransactionsTitle: string;
  emptyTransactionsBody: string;
  emptyFilteredTitle: string;
  emptyFilteredBody: string;
  clearFilters: string;
  entrySingle: string;
  entryPlural: string;
  customCategories: string;
  categoriesSubtitle: string;
  categoryNamePlaceholder: string;
  iconLabel: string;
  addCategory: string;
  updateCategory: string;
  emptyCategoriesTitle: string;
  emptyCategoriesBody: string;
  daily: string;
  monthly: string;
  yearly: string;
  selectDate: string;
  dailyTransactionsTitle: string;
  savingsRate: string;
  spentRate: string;
  byCategory: string;
  monthlyComparison: string;
  emptyReport: string;
  settingsTitle: string;
  settingsSubtitle: string;
  appearanceSection: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;
  languageSection: string;
  langEnglish: string;
  langThai: string;
  currencySection: string;
  billingCycleSection: string;
  billingCycleHint: string;
  pickBillingDay: string;
  dayPrefix: string;
  accountSection: string;
  signOut: string;
  signIn: string;
  createAccount: string;
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  pleaseWait: string;
  needAccount: string;
  haveAccount: string;
  supabaseNotConfigured: string;
  authErrEmailRequired: string;
  authErrPasswordLength: string;
  billingRangeTo: string;
  searchTitle: string;
  searchSubtitle: string;
  searchInputPlaceholder: string;
  searchFromLabel: string;
  searchToLabel: string;
  searchMinAmount: string;
  searchMaxAmount: string;
  searchResultsCount: string;
  loadMore: string;
  searchEmptyTitle: string;
  searchEmptyBody: string;
  txCurrencyLabel: string;
  exchangeRateLabel: string;
  fetchingRate: string;
  rateFetchFailed: string;
  convertedPreviewLabel: string;
  originalAmountLabel: string;
  salaryPresetTitle: string;
  salaryPresetBody: string;
  salaryPresetCta: string;
  salaryPresetExists: string;
  salaryPresetCreated: string;
  salaryAmountPlaceholder: string;
  salaryPaydayLabel: string;
  syncOffline: string;
  syncPending: string;
  syncSyncing: string;
  syncLastSynced: string;
  syncRetry: string;
  syncDroppedToast: string;
  colorLabel: string;
  customColor: string;
  insightSavedPrefix: string;
  insightSavedSuffix: string;
  insightOverspentPrefix: string;
  insightSpentSummary: string;
  budgetTotalTitle: string;
  budgetOfTotal: string;
  statusOnTrack: string;
  statusNearLimit: string;
  statusOverBudget: string;
  spendingShareTitle: string;
  cashflowTrendTitle: string;
  customCategoryToggle: string;
  upcomingStripTitle: string;
  upcomingExcludedHint: string;
  next30Days: string;
  noUpcoming30Days: string;
  pendingRecurringTitle: string;
  pendingRecurringAction: string;
  pendingSheetTitle: string;
  confirmAll: string;
  skipAll: string;
  confirmBtn: string;
  skipBtn: string;
  snoozeBtn: string;
  snoozedBadge: string;
  comparisonTitle: string;
  compareMoM: string;
  compareYoY: string;
  compareVs: string;
  categoryChangesTitle: string;
  noPreviousData: string;
  tripsTitle: string;
  tripsSubtitle: string;
  createTrip: string;
  editTrip: string;
  deleteTrip: string;
  tripNameLabel: string;
  tripNamePlaceholder: string;
  tripBaseCurrency: string;
  tripBudget: string;
  noTripsTitle: string;
  noTripsBody: string;
  inviteMember: string;
  inviteEmailPlaceholder: string;
  sendInvite: string;
  resendInvite: string;
  revokeInvite: string;
  pendingInvites: string;
  pendingInvitesBanner: string;
  acceptedMembers: string;
  acceptBtn: string;
  declineBtn: string;
  paidByLabel: string;
  recordedByLabel: string;
  displayCurrencyLabel: string;
  partOfTrip: string;
  editInTrip: string;
  leaveTrip: string;
  removeMember: string;
  spentLabel: string;
  remainingLabel: string;
  membersTab: string;
  settingsTab: string;
  tripBaseHint: string;
  ownerBadge: string;
  pendingBadge: string;
  memberCountLabel: string;
  realtimeLive: string;
  realtimePolling: string;
  realtimeOffline: string;
  aboutSection: string;
  appVersionLabel: string;
  tripsLimitationsTitle: string;
  tripsLimitationsBody: string;
  newTripTransaction: string;
  editTripTransaction: string;
  tripFormContextNote: string;
  tripEndedBadge: string;
  endTrip: string;
  transferOwnership: string;
  transferOwnershipFirst: string;
  tripEndedNoNewTxn: string;
  personalDateInEndedTripNote: string;
  newOwnerLabel: string;
  confirmTransfer: string;
  confirmEndTrip: string;
  confirmLeave: string;
  leftSectionLabel: string;
  settleUpTab: string;
  spentOfTotalBudgeted: string;
  paidLabel: string;
  shareLabel: string;
  balanceLabel: string;
  owedToYou: string;
  youOwe: string;
  transferLabel: string;
  nothingToSettle: string;
  addTripBudget: string;
  editTripBudget: string;
  overallLabel: string;
  perCategoryLabel: string;
  tripCategoryTradeoffHint: string;
  realtimeLiveOtherTab: string;
  tripActiveBadge: string;
  appLocked: string;
  enterPin: string;
  useFaceId: string;
  useFingerprint: string;
  forgotPin: string;
  wrongPin: string;
  tooManyAttemptsTemplate: string;
  securitySection: string;
  lockModeLabel: string;
  lockOff: string;
  lockPin: string;
  lockBiometric: string;
  lockPinOrBiometric: string;
  lockAfterLabel: string;
  lockImmediately: string;
  lockMinutesTemplate: string;
  changePinLabel: string;
  lockNowLabel: string;
  setPinLabel: string;
  confirmPinLabel: string;
  currentPinLabel: string;
  newPinLabel: string;
  disableLockLabel: string;
  pinsDoNotMatch: string;
  enableBiometricUnlock: string;
  biometricNotAvailable: string;
  signOutToResetPin: string;
  signOutResetPinBody: string;
  exportTrip: string;
  exportAsCsv: string;
  exportAsJson: string;
  dateRange: string;
  allDates: string;
  exporting: string;
  exportReady: string;
  exportFailed: string;
  tripNotFound: string;
  notTripMember: string;
  accounts: string;
  addAccount: string;
  editAccount: string;
  accountName: string;
  accountKind: string;
  accountKindCash: string;
  accountKindBank: string;
  accountKindCreditCard: string;
  accountKindEwallet: string;
  accountKindOther: string;
  openingBalance: string;
  defaultBadge: string;
  setAsDefault: string;
  archiveAction: string;
  archivedBadge: string;
  allAccounts: string;
  requiresAnotherDefaultAccount: string;
  uncategorized: string;
  accountLabel: string;
  showArchived: string;
  confirmArchiveAccount: string;
  emptyAccountsTitle: string;
  emptyAccountsBody: string;
  archivedSection: string;
  backfilledDefaultAccountToast: string;
  accountCurrencyMismatch: string;
  manageSectionTitle: string;
  manageSectionSubtitle: string;
  close: string;
  tripBadge: string;
  tripMemberFallback: string;
  recurringShort: string;
  daysShort: string;
  languageSwitchShort: string;
  deletedBadge: string;
  editRecurringRuleTitle: string;
  scopeThisOnly: string;
  scopeThisAndFuture: string;
  scopeRuleOnly: string;
  scopeThisDesc: string;
  scopeThisAndFutureDesc: string;
  scopeRuleDesc: string;
  splitWarningTemplate: string;
  selectOccurrenceDate: string;
  nextOccurrence: string;
  noProjectedOccurrencesInRange: string;
  applyToThisOccurrence: string;
  applyToThisAndFuture: string;
  appliedSuccess: string;
  splitRuleCreated: string;
  balanceInTemplate: string;
  showInBaseTemplate: string;
  totalsInTemplate: string;
  accountCurrencyNoticeTemplate: string;
  changeAccountNewTxHint: string;
  rateFallbackLabel: string;
  currencyLockedToAccount: string;
  accountCurrencyLabel: string;
  accountNameRequiredErr: string;
  importLabel: string;
  importTransactions: string;
  importTripTransactions: string;
  chooseFile: string;
  previewLabel: string;
  importAction: string;
  dryRunLabel: string;
  totalRowsLabel: string;
  validRowsLabel: string;
  duplicatesLabel: string;
  invalidRowsLabel: string;
  rowTemplate: string;
  createdLabel: string;
  skippedDuplicatesLabel: string;
  failedLabel: string;
  autoCreateMissingCategories: string;
  downloadCSVTemplate: string;
  downloadJSONTemplate: string;
  importRequiresConnection: string;
  nothingToImport: string;
  importComplete: string;
  importFailed: string;
  someRowsFailedExpand: string;
  importingLabel: string;
  importFormatLabel: string;
  importTargetAccount: string;
  showDetails: string;
  hideDetails: string;
  formatCsv: string;
  formatJson: string;
  authWelcomeTitle: string;
  authWelcomeSubtitle: string;
  authCreateTitle: string;
  authCreateSubtitle: string;
  confirmPasswordLabel: string;
  confirmPasswordPlaceholder: string;
  authErrPasswordMismatch: string;
  showPassword: string;
  hidePassword: string;
  authHighlightLedger: string;
  authHighlightWallets: string;
  authHighlightPrivate: string;
  authLandingHeadline: string;
  backLabel: string;
  authPreviewCycleLabel: string;
  authPreviewTripLabel: string;
  authPreviewSyncLabel: string;
  quickFx: string;
  convertCurrency: string;
  fxFrom: string;
  fxTo: string;
  fxSwap: string;
  useMyBaseCurrency: string;
  fxReverse: string;
  fxConverted: string;
  fxRate: string;
  rateDatedTemplate: string;
  sourceTemplate: string;
  cachedOutdatedLabel: string;
  copyResult: string;
  copiedLabel: string;
  currencyNotSupported: string;
  rateUnavailableRetry: string;
  rateEquationTemplate: string;
  approxConvertedTemplate: string;
  fxAmountLabel: string;
  enterAnAmount: string;
  searchCurrenciesPlaceholder: string;
  scanSlip: string;
  takePhoto: string;
  chooseFromGallery: string;
  chooseSlipImage: string;
  analyzeLabel: string;
  analyzingLabel: string;
  enterManually: string;
  slipConsentTitle: string;
  slipConsentAccept: string;
  slipConsentDecline: string;
  learnMore: string;
  slipAi: string;
  slipStatusOn: string;
  slipStatusOff: string;
  slipStatusNotSet: string;
  slipOffManualNote: string;
  enableSlipAi: string;
  checkThis: string;
  useTheseDetails: string;
  editManually: string;
  retryAnalysis: string;
  slipUnavailableManual: string;
  slipRateLimited: string;
  slipNeedsConnection: string;
  slipPrivacyInlineNotice: string;
  slipPersonalOnlyNote: string;
  createCategoryTemplate: string;
  noAmountDetected: string;
  slipPrivacyTitle: string;
  slipPreviewTitle: string;
  slipConsentPoint1: string;
  slipConsentPoint2: string;
  slipConsentPoint3: string;
  slipConsentPoint4: string;
  slipPrivacySettingsHint: string;
  slipGoogleTermsLabel: string;
  slipManageAction: string;
  slipWarningsTitle: string;
  slipMerchantNoteLabel: string;
  slipAnalyzedByTemplate: string;
  slipCachedTag: string;
  slipSettingsPoweredBy: string;
  slipRetryCountdownTemplate: string;
  slipNeedsCheckA11y: string;
  slipPrivacyNoticeLink: string;
  emailVerifiedSignedInNotice: string;
  emailVerifiedReadyToSignIn: string;
  emailVerifyLinkFailed: string;
  resendVerificationEmail: string;
  verificationEmailResent: string;
  scanSlipTrip: string;
  suggestedPayerLabel: string;
  tripCategoryLabel: string;
  slipAvailableInTrips: string;
  docTypeAuto: string;
  docTypeSlip: string;
  docTypeReceipt: string;
  scanSlipOrReceipt: string;
  subtotalLabel: string;
  taxLabel: string;
  taxIncludedBadge: string;
  lineItemsLabel: string;
  lineItemsCountTemplate: string;
  includeItemsInNote: string;
  receiptNumberLabel: string;
  merchantAddressLabel: string;
  documentTypeLabel: string;
  detectedAsReceipt: string;
  detectedAsBankSlip: string;
  docTypeAppScreenshot: string;
  scanSlipReceiptOrScreenshot: string;
  scanSlipReceiptOrAppScreenshot: string;
  screenshotPreviewTitle: string;
  detectedAsAppTemplate: string;
  screenshotSummaryTemplate: string;
  selectAll: string;
  deselectAll: string;
  importSelectedTemplate: string;
  importingProgressTemplate: string;
  importedStatus: string;
  alreadyImportedStatus: string;
  failedStatus: string;
  queuedOfflineStatus: string;
  onePerMerchantHint: string;
  sameScreenshotGroupHint: string;
  tipTag: string;
  groupOrderTag: string;
  fromScreenshotGroup: string;
  sourceAppTemplate: string;
  noTransactionsDetected: string;
  partlyCutOffVerify: string;
  importSummaryToastTemplate: string;
  importSummaryWithQueuedTemplate: string;
  totalsInAppTemplate: string;
  groupReconciled: string;
  groupMismatch: string;
  groupMismatchHint: string;
  groupTotalLabel: string;
  screenshotGroupsTitle: string;
  screenshotGroupsEmpty: string;
  deleteGroupAction: string;
  deleteGroupConfirmTitle: string;
  deleteGroupConfirmBody: string;
  groupTripMirrorBlocked: string;
  groupDeletedToast: string;
  bySourceAppTitle: string;
  partialImportSummaryTemplate: string;
  retryFailedTemplate: string;
  rateLimitPauseHint: string;
}

const EN: Translations = {
  appName: "CoinCollector",
  tagline: "Personal income & expense ledger",
  navLedger: "Ledger",
  navSearch: "Search",
  navCategories: "Categories",
  navReports: "Reports",
  navSettings: "Settings",
  navTrips: "Trips",
  addTransaction: "Add Transaction",
  quickAdd: "Add",
  prev: "Prev",
  next: "Next",
  all: "All",
  income: "Income",
  expense: "Expense",
  netBalance: "Net Balance",
  moneyIn: "Money In",
  moneyOut: "Money Out",
  transactions: "Transactions",
  searchPlaceholder: "Search category or note...",
  exportCSV: "CSV",
  exportJSON: "JSON",
  edit: "Edit",
  delete: "Delete",
  cancel: "Cancel",
  save: "Save",
  saving: "Saving...",
  confirmDelete: "Delete entry?",
  newTransaction: "New Transaction",
  editTransaction: "Edit Transaction",
  amountLabel: "Amount",
  amountPlaceholder: "0.00",
  categoryLabel: "Category",
  categoryPlaceholder: "e.g. Groceries, Salary",
  dateLabel: "Date",
  today: "Today",
  yesterday: "Yesterday",
  noteLabel: "Note (optional)",
  notePlaceholder: "Add a short memo...",
  errAmountPositive: "Enter an amount greater than 0.",
  errCategoryRequired: "Choose or type a category.",
  errInvalidDate: "Use a valid YYYY-MM-DD calendar date.",
  errFutureDate: "Future dates are not allowed for transactions.",
  done: "Done",
  transactionDetail: "Transaction Detail",
  createdAtLabel: "Created",
  updatedAtLabel: "Last Updated",
  deleteConfirmBody: "This action cannot be undone.",
  navBudgets: "Budgets",
  budgetsTitle: "Budgets",
  budgetsSubtitle: "Track spending limits for the current billing cycle.",
  addBudget: "Add Budget",
  editBudget: "Edit Budget",
  overallBudget: "Overall (All Expenses)",
  budgetAmountLabel: "Limit Amount",
  budgetPeriodLabel: "Period",
  budgetSpent: "Spent",
  budgetRemaining: "Remaining",
  budgetOver: "Over budget",
  budgetsSummaryTitle: "Budget Status",
  emptyBudgetsTitle: "No budgets set yet",
  emptyBudgetsBody:
    "Create a monthly or yearly limit to monitor spending by category.",
  recurringTitle: "Recurring Rules",
  recurringSubtitle:
    "Automatically log repeating bills and income when you open the app.",
  recurringManage: "Manage Recurring Rules",
  addRecurring: "New Recurring Rule",
  editRecurring: "Edit Recurring Rule",
  frequencyLabel: "Frequency",
  freqDaily: "Daily",
  freqWeekly: "Weekly",
  freqMonthly: "Monthly",
  freqYearly: "Yearly",
  intervalLabel: "Every (interval)",
  dayOfMonthLabel: "Day of Month (1–31)",
  startDateLabel: "Start Date",
  endDateLabel: "End Date (optional)",
  nextRunLabel: "Next run",
  emptyRecurringTitle: "No recurring rules yet",
  emptyRecurringBody:
    "Add rent, salary, or subscriptions so they materialize automatically.",
  noNote: "No note",
  emptyTransactionsTitle: "No transactions in this cycle",
  emptyTransactionsBody:
    "Log your first income or expense to start tracking this billing period.",
  emptyFilteredTitle: "No matching transactions",
  emptyFilteredBody:
    "Try clearing your search or switching the filter back to All.",
  clearFilters: "Clear filters",
  entrySingle: "entry",
  entryPlural: "entries",
  customCategories: "Categories",
  categoriesSubtitle: "Organize income and expenses with reusable labels.",
  categoryNamePlaceholder: "Category name (e.g. Coffee)",
  iconLabel: "Icon",
  addCategory: "Add Category",
  updateCategory: "Save Changes",
  emptyCategoriesTitle: "No custom categories yet",
  emptyCategoriesBody:
    "Create a few categories like Food, Transit, or Salary for one-tap logging.",
  daily: "Daily",
  monthly: "Monthly",
  yearly: "Yearly",
  selectDate: "Select Date",
  dailyTransactionsTitle: "Transactions on this day",
  savingsRate: "Saved",
  spentRate: "Spent",
  byCategory: "Spending & Income by Category",
  monthlyComparison: "Monthly Income vs Expense",
  emptyReport: "No transactions recorded for this period yet.",
  settingsTitle: "Settings",
  settingsSubtitle:
    "Customize appearance, language, currency, and billing cycle.",
  appearanceSection: "Appearance",
  themeSystem: "System",
  themeLight: "Light",
  themeDark: "Dark",
  languageSection: "Language",
  langEnglish: "English",
  langThai: "ไทย",
  currencySection: "Currency",
  billingCycleSection: "First Day of Month",
  billingCycleHint:
    "Shifts your monthly ledger and reports to match your payday (1–28).",
  pickBillingDay: "Choose Start Day",
  dayPrefix: "Day",
  accountSection: "Account",
  signOut: "Sign Out",
  signIn: "Sign In",
  createAccount: "Create Account",
  emailLabel: "Email",
  emailPlaceholder: "you@example.com",
  passwordLabel: "Password",
  passwordPlaceholder: "At least 6 characters",
  pleaseWait: "Please wait...",
  needAccount: "New here? Create an account",
  haveAccount: "Already have an account? Sign in",
  supabaseNotConfigured:
    "Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env to enable sign in.",
  authErrEmailRequired: "Please enter a valid email address.",
  authErrPasswordLength: "Password must be at least 6 characters.",
  billingRangeTo: "to",
  searchTitle: "Global Search",
  searchSubtitle:
    "Search all transactions across dates, categories, and amounts.",
  searchInputPlaceholder: "Search notes or category (EN / ไทย)...",
  searchFromLabel: "From Date",
  searchToLabel: "To Date",
  searchMinAmount: "Min",
  searchMaxAmount: "Max",
  searchResultsCount: "results",
  loadMore: "Load More",
  searchEmptyTitle: "No matching transactions",
  searchEmptyBody: "Try another keyword or clear one of your filters.",
  txCurrencyLabel: "Currency",
  exchangeRateLabel: "Exchange Rate",
  fetchingRate: "Fetching rate...",
  rateFetchFailed: "Could not fetch rate — enter manually.",
  convertedPreviewLabel: "Converted",
  originalAmountLabel: "Original",
  salaryPresetTitle: "Monthly Salary Preset",
  salaryPresetBody: "One tap to auto-log your monthly salary on payday.",
  salaryPresetCta: "Add Salary Rule",
  salaryPresetExists: "Salary rule already active",
  salaryPresetCreated: "Monthly salary rule created",
  salaryAmountPlaceholder: "Monthly salary amount",
  salaryPaydayLabel: "Payday",
  syncOffline: "Offline",
  syncPending: "pending",
  syncSyncing: "Syncing...",
  syncLastSynced: "Synced",
  syncRetry: "Retry",
  syncDroppedToast: "Dropped invalid offline change",
  colorLabel: "Color",
  customColor: "Custom color",
  insightSavedPrefix: "Saved",
  insightSavedSuffix: "of income this cycle",
  insightOverspentPrefix: "Over income by",
  insightSpentSummary: "Active cycle spending overview",
  budgetTotalTitle: "Monthly Budget Used",
  budgetOfTotal: "of",
  statusOnTrack: "On track",
  statusNearLimit: "Near limit",
  statusOverBudget: "Over budget",
  spendingShareTitle: "Where your money went",
  cashflowTrendTitle: "Cashflow Trend",
  customCategoryToggle: "+ Custom category",
  upcomingStripTitle: "Upcoming (7 days)",
  upcomingExcludedHint: "Projected — excluded from totals",
  next30Days: "Next 30 days",
  noUpcoming30Days: "No occurrences in next 30 days",
  pendingRecurringTitle: "pending recurring entries",
  pendingRecurringAction: "Review",
  pendingSheetTitle: "Pending Recurring Entries",
  confirmAll: "Confirm all",
  skipAll: "Skip all",
  confirmBtn: "Confirm",
  skipBtn: "Skip",
  snoozeBtn: "Snooze",
  snoozedBadge: "Snoozed",
  comparisonTitle: "Period Comparison",
  compareMoM: "MoM",
  compareYoY: "YoY",
  compareVs: "vs",
  categoryChangesTitle: "Top Category Changes",
  noPreviousData: "New",
  tripsTitle: "Shared Trips",
  tripsSubtitle: "Track group travel expenses together",
  createTrip: "Create trip",
  editTrip: "Edit trip",
  deleteTrip: "Delete trip",
  tripNameLabel: "Trip name",
  tripNamePlaceholder: "e.g. Tokyo Autumn 2026",
  tripBaseCurrency: "Trip base currency",
  tripBudget: "Trip budget",
  noTripsTitle: "No trips yet",
  noTripsBody:
    "Create a shared trip to track expenses with friends in any currency.",
  inviteMember: "Invite member",
  inviteEmailPlaceholder: "friend@example.com",
  sendInvite: "Send invite",
  resendInvite: "Resend",
  revokeInvite: "Revoke",
  pendingInvites: "Pending invites",
  pendingInvitesBanner: "pending trip invites",
  acceptedMembers: "Accepted members",
  acceptBtn: "Accept",
  declineBtn: "Decline",
  paidByLabel: "Paid by",
  recordedByLabel: "Recorded by",
  displayCurrencyLabel: "Display currency",
  partOfTrip: "Part of trip",
  editInTrip: "Edit in the trip",
  leaveTrip: "Leave trip",
  removeMember: "Remove member",
  spentLabel: "Spent",
  remainingLabel: "Remaining",
  membersTab: "Members",
  settingsTab: "Settings",
  tripBaseHint: "Trip base",
  ownerBadge: "Owner",
  pendingBadge: "Pending",
  memberCountLabel: "members",
  realtimeLive: "Live",
  realtimePolling: "Polling",
  realtimeOffline: "Offline",
  aboutSection: "About",
  appVersionLabel: "Version",
  tripsLimitationsTitle: "Shared Trips Limitations",
  tripsLimitationsBody:
    "Owners must transfer ownership before leaving when other accepted members remain. Email invites, split/settle-up, and recurring trip rules are out of scope.",
  newTripTransaction: "New Trip Transaction",
  editTripTransaction: "Edit Trip Transaction",
  tripFormContextNote:
    "Shared trip entry · Automatically synced to your ledger",
  tripEndedBadge: "Ended",
  endTrip: "End trip",
  transferOwnership: "Transfer ownership",
  transferOwnershipFirst: "Transfer ownership first",
  tripEndedNoNewTxn: "This trip has ended — no new transactions",
  personalDateInEndedTripNote:
    "Trips ended — this will be a personal transaction",
  newOwnerLabel: "New owner",
  confirmTransfer: "Confirm transfer",
  confirmEndTrip: "Confirm end trip",
  confirmLeave: "Confirm leave",
  leftSectionLabel: "Left",
  settleUpTab: "Settle-up",
  spentOfTotalBudgeted: "Spent of Total Budgeted",
  paidLabel: "Paid",
  shareLabel: "Share",
  balanceLabel: "Balance",
  owedToYou: "Owed to you",
  youOwe: "You owe",
  transferLabel: "Transfer",
  nothingToSettle: "Nothing to settle",
  addTripBudget: "Add trip budget",
  editTripBudget: "Edit trip budget",
  overallLabel: "Overall",
  perCategoryLabel: "Per category",
  tripCategoryTradeoffHint: "Uses trip owner's categories as canonical in v1",
  realtimeLiveOtherTab: "Live (other tab)",
  tripActiveBadge: "Active",
  appLocked: "App locked",
  enterPin: "Enter PIN",
  useFaceId: "Use Face ID",
  useFingerprint: "Use fingerprint",
  forgotPin: "Forgot PIN?",
  wrongPin: "Wrong PIN",
  tooManyAttemptsTemplate: "Too many attempts. Try again in {seconds}s",
  securitySection: "Security",
  lockModeLabel: "Lock mode",
  lockOff: "Off",
  lockPin: "PIN",
  lockBiometric: "Biometric",
  lockPinOrBiometric: "PIN or biometric",
  lockAfterLabel: "Lock after",
  lockImmediately: "Immediately",
  lockMinutesTemplate: "{n} minutes",
  changePinLabel: "Change PIN",
  lockNowLabel: "Lock now",
  setPinLabel: "Set PIN",
  confirmPinLabel: "Confirm PIN",
  currentPinLabel: "Current PIN",
  newPinLabel: "New PIN",
  disableLockLabel: "Disable lock",
  pinsDoNotMatch: "PINs do not match",
  enableBiometricUnlock: "Enable biometric unlock",
  biometricNotAvailable: "Biometric not available on this device",
  signOutToResetPin: "Sign out to reset PIN?",
  signOutResetPinBody:
    "Your data is on the server — signing out will clear the local lock only.",
  exportTrip: "Export trip",
  exportAsCsv: "Export as CSV",
  exportAsJson: "Export as JSON",
  dateRange: "Date range",
  allDates: "All dates",
  exporting: "Exporting…",
  exportReady: "Export ready",
  exportFailed: "Export failed",
  tripNotFound: "Trip not found",
  notTripMember: "You are not a member of this trip",
  accounts: "Accounts",
  addAccount: "Add account",
  editAccount: "Edit account",
  accountName: "Account name",
  accountKind: "Kind",
  accountKindCash: "Cash",
  accountKindBank: "Bank",
  accountKindCreditCard: "Credit card",
  accountKindEwallet: "E-wallet",
  accountKindOther: "Other",
  openingBalance: "Opening balance",
  defaultBadge: "Default",
  setAsDefault: "Set as default",
  archiveAction: "Archive",
  archivedBadge: "Archived",
  allAccounts: "All accounts",
  requiresAnotherDefaultAccount: "Requires another default account",
  uncategorized: "Uncategorized",
  accountLabel: "Account",
  showArchived: "Show archived",
  confirmArchiveAccount: "Archive this account?",
  emptyAccountsTitle: "No accounts yet",
  emptyAccountsBody: "Create a wallet to track balances across accounts.",
  archivedSection: "Archived",
  backfilledDefaultAccountToast:
    "We created a default account 'Main' for you. You can rename it in Accounts.",
  accountCurrencyMismatch:
    "Target account currency does not match this transaction's base currency.",
  manageSectionTitle: "Manage",
  manageSectionSubtitle: "Recurring rules, accounts, budgets, and categories.",
  close: "Close",
  tripBadge: "Trip",
  tripMemberFallback: "Member",
  recurringShort: "Recurring",
  daysShort: "d",
  languageSwitchShort: "EN / ไทย",
  deletedBadge: "Deleted",
  editRecurringRuleTitle: "Edit recurring rule",
  scopeThisOnly: "This occurrence only",
  scopeThisAndFuture: "This and future",
  scopeRuleOnly: "Rule only",
  scopeThisDesc:
    "Updates only the selected date as a single transaction without changing the rule.",
  scopeThisAndFutureDesc:
    "Ends the current rule before this date and creates a split rule from here onward.",
  scopeRuleDesc: "Updates the rule across its entire active schedule.",
  splitWarningTemplate:
    "Occurrences on or after {date} will change; past transactions stay",
  selectOccurrenceDate: "Select occurrence date",
  nextOccurrence: "Next occurrence",
  noProjectedOccurrencesInRange: "No projected occurrences in range",
  applyToThisOccurrence: "Apply to this occurrence",
  applyToThisAndFuture: "Apply to this and future",
  appliedSuccess: "Applied",
  splitRuleCreated: "Split rule created",
  balanceInTemplate: "Balance in {currency}",
  showInBaseTemplate: "Show in {base}",
  totalsInTemplate: "Totals in {currency}",
  accountCurrencyNoticeTemplate:
    "Transactions in this account are recorded in {currency} and converted to {base} for totals",
  changeAccountNewTxHint: "Change the account on a new transaction instead",
  rateFallbackLabel: "rate fallback",
  currencyLockedToAccount: "Currency locked to account",
  accountCurrencyLabel: "Currency",
  accountNameRequiredErr: "Account name is required",
  importLabel: "Import",
  importTransactions: "Import transactions",
  importTripTransactions: "Import trip transactions",
  chooseFile: "Choose file",
  previewLabel: "Preview",
  importAction: "Import",
  dryRunLabel: "Dry run",
  totalRowsLabel: "Total rows",
  validRowsLabel: "Valid rows",
  duplicatesLabel: "Duplicates",
  invalidRowsLabel: "Invalid rows",
  rowTemplate: "Row {n}",
  createdLabel: "Created",
  skippedDuplicatesLabel: "Skipped (duplicates)",
  failedLabel: "Failed",
  autoCreateMissingCategories: "Auto-create missing categories",
  downloadCSVTemplate: "Download CSV template",
  downloadJSONTemplate: "Download JSON template",
  importRequiresConnection: "Import requires a connection",
  nothingToImport: "Nothing to import",
  importComplete: "Import complete",
  importFailed: "Import failed",
  someRowsFailedExpand: "Some rows failed — expand for details",
  importingLabel: "Importing…",
  importFormatLabel: "Format",
  importTargetAccount: "Target account",
  showDetails: "Show details",
  hideDetails: "Hide details",
  formatCsv: "CSV",
  formatJson: "JSON",
  authWelcomeTitle: "Welcome back",
  authWelcomeSubtitle: "Sign in to view your ledger, budgets, and trips.",
  authCreateTitle: "Create your account",
  authCreateSubtitle:
    "Start tracking personal finances and shared trips in seconds.",
  confirmPasswordLabel: "Confirm password",
  confirmPasswordPlaceholder: "Re-enter your password",
  authErrPasswordMismatch: "Passwords do not match.",
  showPassword: "Show password",
  hidePassword: "Hide password",
  authHighlightLedger: "Instant ledger & monthly cashflow",
  authHighlightWallets: "Multi-currency wallets & shared trips",
  authHighlightPrivate: "Private, offline-ready & exportable",
  authLandingHeadline: "Simple ledger for daily life and shared trips.",
  backLabel: "Back",
  authPreviewCycleLabel: "This billing cycle",
  authPreviewTripLabel: "Shared trip · 3 members",
  authPreviewSyncLabel: "Offline queue & instant export",
  quickFx: "Quick FX",
  convertCurrency: "Convert currency",
  fxFrom: "From",
  fxTo: "To",
  fxSwap: "Swap",
  useMyBaseCurrency: "Use my base currency",
  fxReverse: "Reverse",
  fxConverted: "Converted",
  fxRate: "Rate",
  rateDatedTemplate: "rate dated {date}",
  sourceTemplate: "Source: {source}",
  cachedOutdatedLabel: "Cached — may be outdated",
  copyResult: "Copy result",
  copiedLabel: "Copied",
  currencyNotSupported: "Currency not supported",
  rateUnavailableRetry: "Rate unavailable — try again",
  rateEquationTemplate: "1 {from} = {rate} {to}",
  approxConvertedTemplate: "≈ {converted}",
  fxAmountLabel: "Amount",
  enterAnAmount: "Enter an amount",
  searchCurrenciesPlaceholder: "Search currencies...",
  scanSlip: "Scan slip",
  takePhoto: "Take photo",
  chooseFromGallery: "Choose from gallery",
  chooseSlipImage: "Choose slip image",
  analyzeLabel: "Analyze",
  analyzingLabel: "Analyzing…",
  enterManually: "Enter manually",
  slipConsentTitle: "Enable Slip AI?",
  slipConsentAccept: "I understand — enable slip AI",
  slipConsentDecline: "Enter manually instead",
  learnMore: "Learn more",
  slipAi: "Slip AI",
  slipStatusOn: "On",
  slipStatusOff: "Off",
  slipStatusNotSet: "Not set",
  slipOffManualNote: "Slip AI is off — enter manually",
  enableSlipAi: "Enable slip AI",
  checkThis: "Check this",
  useTheseDetails: "Use these details",
  editManually: "Edit manually",
  retryAnalysis: "Retry analysis",
  slipUnavailableManual: "Slip analysis unavailable — enter manually",
  slipRateLimited:
    "Too many slip analyses this hour — try again later or enter manually",
  slipNeedsConnection: "Slip analysis needs a connection",
  slipPrivacyInlineNotice:
    "Slips & receipts are sent to Google Gemini under its Free Tier — see notice",
  slipPersonalOnlyNote: "Slip AI is personal-only for now",
  createCategoryTemplate: "Create '{name}' category",
  noAmountDetected: "No amount detected — please check",
  slipPrivacyTitle: "Slip AI Privacy Notice",
  slipPreviewTitle: "Review scanned document",
  slipConsentPoint1:
    "Your captured bank slip or receipt image (personal or shared trip) will be sent to Google Gemini (Free Tier) to extract transaction details.",
  slipConsentPoint2:
    "Under Google's Free Tier, submitted images may be used to improve Google services and may be reviewed by human reviewers.",
  slipConsentPoint3:
    "CoinCollector strips EXIF metadata before upload, never stores your slip or receipt image, and processes both personal and trip requests statelessly.",
  slipConsentPoint4:
    "You can always enter transactions manually without using AI.",
  slipPrivacySettingsHint:
    "You can turn slip AI off anytime in Settings → Slip AI.",
  slipGoogleTermsLabel: "Google Generative AI Terms",
  slipManageAction: "Manage",
  slipWarningsTitle: "Notes from analysis",
  slipMerchantNoteLabel: "Merchant / Note",
  slipAnalyzedByTemplate: "Analyzed by Google Gemini (Free Tier) · {model}",
  slipCachedTag: "cached",
  slipSettingsPoweredBy:
    "Powered by Google Gemini · Free Tier — images may be used to improve Google services",
  slipRetryCountdownTemplate: "Try again in {time}",
  slipNeedsCheckA11y: "needs check",
  slipPrivacyNoticeLink: "Privacy notice",
  emailVerifiedSignedInNotice: "Email verified! Welcome to CoinCollector.",
  emailVerifiedReadyToSignIn: "Email verified! You can sign in now.",
  emailVerifyLinkFailed:
    "Verification link expired or invalid. Sign in or request a new link below.",
  resendVerificationEmail: "Resend verification email",
  verificationEmailResent:
    "Verification email sent. Check your inbox and spam folder.",
  scanSlipTrip: "Scan slip (trip)",
  suggestedPayerLabel: "Suggested payer",
  tripCategoryLabel: "Trip category",
  slipAvailableInTrips: "Slip AI is available in trips too",
  docTypeAuto: "Auto",
  docTypeSlip: "Slip",
  docTypeReceipt: "Receipt",
  scanSlipOrReceipt: "Scan slip or receipt",
  subtotalLabel: "Subtotal",
  taxLabel: "Tax",
  taxIncludedBadge: "Tax included",
  lineItemsLabel: "Line items",
  lineItemsCountTemplate: "{n} items",
  includeItemsInNote: "Include items in note",
  receiptNumberLabel: "Receipt number",
  merchantAddressLabel: "Merchant address",
  documentTypeLabel: "Document type",
  detectedAsReceipt: "Detected as receipt",
  detectedAsBankSlip: "Detected as bank slip",
  docTypeAppScreenshot: "App screenshot",
  scanSlipReceiptOrScreenshot: "Scan slip, receipt, or screenshot",
  scanSlipReceiptOrAppScreenshot: "Scan slip, receipt, or app screenshot",
  screenshotPreviewTitle: "Review extracted transactions",
  detectedAsAppTemplate: "Detected as {app}",
  screenshotSummaryTemplate: "{n} transactions · total {amount}",
  selectAll: "Select all",
  deselectAll: "Deselect all",
  importSelectedTemplate: "Import selected ({n})",
  importingProgressTemplate: "Importing {done}/{total}…",
  importedStatus: "Imported",
  alreadyImportedStatus: "Already imported",
  failedStatus: "Failed",
  queuedOfflineStatus: "Queued offline",
  onePerMerchantHint: "Each merchant is saved as its own transaction",
  sameScreenshotGroupHint: "Same screenshot group",
  tipTag: "Tip",
  groupOrderTag: "Group order",
  fromScreenshotGroup: "From screenshot group",
  sourceAppTemplate: "Source: {app}",
  noTransactionsDetected:
    "No transactions detected — try again or enter manually",
  partlyCutOffVerify: "Partly cut off — verify",
  importSummaryToastTemplate:
    "{imported} imported · {duplicates} already imported · {failed} failed",
  importSummaryWithQueuedTemplate:
    "{imported} imported · {queued} queued offline · {duplicates} already imported · {failed} failed",
  totalsInAppTemplate: "Totals in {app}",
  groupReconciled: "Reconciled",
  groupMismatch: "Mismatch",
  groupMismatchHint: "Group total no longer matches the screenshot — verify",
  groupTotalLabel: "Group total",
  screenshotGroupsTitle: "Screenshot groups",
  screenshotGroupsEmpty: "No screenshot groups imported yet",
  deleteGroupAction: "Delete group",
  deleteGroupConfirmTitle: "Delete screenshot group?",
  deleteGroupConfirmBody:
    "Deletes all personal transactions in this group. Trip-mirrored rows cannot be deleted here.",
  groupTripMirrorBlocked: "Part of a trip — delete from the trip",
  groupDeletedToast: "Deleted {n} transactions from group",
  bySourceAppTitle: "By source app",
  partialImportSummaryTemplate:
    "Imported {imported} · Skipped {skipped} · Failed {failed}",
  retryFailedTemplate: "Retry failed ({n})",
  rateLimitPauseHint: "Rate limited — remaining imports paused",
};

const TH: Translations = {
  appName: "CoinCollector",
  tagline: "บันทึกรายรับ-รายจ่ายส่วนตัว",
  navLedger: "รายการ",
  navSearch: "ค้นหา",
  navCategories: "หมวดหมู่",
  navReports: "สรุปผล",
  navSettings: "ตั้งค่า",
  navTrips: "ทริป",
  addTransaction: "เพิ่มรายการ",
  quickAdd: "เพิ่ม",
  prev: "ก่อนหน้า",
  next: "ถัดไป",
  all: "ทั้งหมด",
  income: "รายรับ",
  expense: "รายจ่าย",
  netBalance: "คงเหลือสุทธิ",
  moneyIn: "รายรับรวม",
  moneyOut: "รายจ่ายรวม",
  transactions: "รายการธุรกรรม",
  searchPlaceholder: "ค้นหาหมวดหมู่หรือบันทึก...",
  exportCSV: "ส่งออก CSV",
  exportJSON: "ส่งออก JSON",
  edit: "แก้ไข",
  delete: "ลบ",
  cancel: "ยกเลิก",
  save: "บันทึก",
  saving: "กำลังบันทึก...",
  confirmDelete: "ลบรายการนี้?",
  newTransaction: "เพิ่มรายการใหม่",
  editTransaction: "แก้ไขรายการ",
  amountLabel: "จำนวนเงิน",
  amountPlaceholder: "0.00",
  categoryLabel: "หมวดหมู่",
  categoryPlaceholder: "เช่น อาหาร, เงินเดือน",
  dateLabel: "วันที่",
  today: "วันนี้",
  yesterday: "เมื่อวาน",
  noteLabel: "บันทึกเพิ่มเติม (ไม่บังคับ)",
  notePlaceholder: "รายละเอียดสั้นๆ...",
  errAmountPositive: "กรุณาระบุจำนวนเงินมากกว่า 0",
  errCategoryRequired: "กรุณาเลือกหรือพิมพ์ชื่อหมวดหมู่",
  errInvalidDate: "กรุณาใช้วันที่ที่ถูกต้องในรูปแบบ YYYY-MM-DD",
  errFutureDate: "ไม่อนุญาตให้เลือกวันที่ในอนาคตสำหรับรายการธุรกรรม",
  done: "เสร็จสิ้น",
  transactionDetail: "รายละเอียดรายการ",
  createdAtLabel: "สร้างเมื่อ",
  updatedAtLabel: "แก้ไขล่าสุด",
  deleteConfirmBody: "การลบรายการนี้ไม่สามารถย้อนกลับได้",
  navBudgets: "งบประมาณ",
  budgetsTitle: "งบประมาณ",
  budgetsSubtitle: "ติดตามวงเงินใช้จ่ายในรอบเดือนและรายปีปัจจุบัน",
  addBudget: "เพิ่มงบประมาณ",
  editBudget: "แก้ไขงบประมาณ",
  overallBudget: "ภาพรวม (รายจ่ายทั้งหมด)",
  budgetAmountLabel: "วงเงินงบประมาณ",
  budgetPeriodLabel: "รอบระยะเวลา",
  budgetSpent: "ใช้ไปแล้ว",
  budgetRemaining: "คงเหลือ",
  budgetOver: "เกินงบ",
  budgetsSummaryTitle: "สถานะงบประมาณ",
  emptyBudgetsTitle: "ยังไม่ได้ตั้งงบประมาณ",
  emptyBudgetsBody: "ตั้งวงเงินรายเดือนหรือรายปีเพื่อคุมรายจ่ายตามหมวดหมู่",
  recurringTitle: "รายการประจำ",
  recurringSubtitle: "สร้างรายการรายรับ-รายจ่ายที่เกิดซ้ำอัตโนมัติเมื่อเปิดแอป",
  recurringManage: "จัดการรายการประจำ",
  addRecurring: "เพิ่มรายการประจำ",
  editRecurring: "แก้ไขรายการประจำ",
  frequencyLabel: "ความถี่",
  freqDaily: "รายวัน",
  freqWeekly: "รายสัปดาห์",
  freqMonthly: "รายเดือน",
  freqYearly: "รายปี",
  intervalLabel: "ทุกๆ (รอบ)",
  dayOfMonthLabel: "วันที่ของเดือน (1–31)",
  startDateLabel: "วันเริ่มต้น",
  endDateLabel: "วันสิ้นสุด (ไม่บังคับ)",
  nextRunLabel: "รอบถัดไป",
  emptyRecurringTitle: "ยังไม่มีรายการประจำ",
  emptyRecurringBody:
    "เพิ่มค่าเช่า เงินเดือน หรือค่าบริการรายเดือนเพื่อให้ระบบบันทึกให้อัตโนมัติ",
  noNote: "ไม่มีบันทึก",
  emptyTransactionsTitle: "ยังไม่มีรายการในรอบนี้",
  emptyTransactionsBody:
    "เริ่มบันทึกรายรับหรือรายจ่ายรายการแรกของรอบบิลนี้ได้เลย",
  emptyFilteredTitle: "ไม่พบรายการที่ตรงเงื่อนไข",
  emptyFilteredBody: 'ลองล้างคำค้นหาหรือเปลี่ยนตัวกรองกลับเป็น "ทั้งหมด"',
  clearFilters: "ล้างตัวกรอง",
  entrySingle: "รายการ",
  entryPlural: "รายการ",
  customCategories: "หมวดหมู่",
  categoriesSubtitle:
    "สร้างหมวดหมู่รายรับ-รายจ่ายที่ใช้บ่อยเพื่อกดเลือกได้ทันที",
  categoryNamePlaceholder: "ชื่อหมวดหมู่ (เช่น กาแฟ, เดินทาง)",
  iconLabel: "ไอคอน",
  addCategory: "เพิ่มหมวดหมู่",
  updateCategory: "บันทึกการแก้ไข",
  emptyCategoriesTitle: "ยังไม่มีหมวดหมู่ที่สร้างเอง",
  emptyCategoriesBody:
    "เพิ่มหมวดหมู่ที่ใช้บ่อย เช่น อาหาร เดินทาง หรือเงินเดือน เพื่อให้บันทึกได้เร็วขึ้น",
  daily: "รายวัน",
  monthly: "รายเดือน",
  yearly: "รายปี",
  selectDate: "เลือกวันที่",
  dailyTransactionsTitle: "รายการในวันนี้",
  savingsRate: "ออมได้",
  spentRate: "ใช้ไป",
  byCategory: "สรุปตามหมวดหมู่",
  monthlyComparison: "เทียบรายรับ-รายจ่ายรายเดือน",
  emptyReport: "ยังไม่มีข้อมูลธุรกรรมในช่วงเวลานี้",
  settingsTitle: "ตั้งค่า",
  settingsSubtitle: "ปรับธีม ภาษา สกุลเงิน และวันเริ่มต้นรอบเดือน",
  appearanceSection: "ธีมการแสดงผล",
  themeSystem: "ตามระบบ",
  themeLight: "สว่าง",
  themeDark: "มืด",
  languageSection: "ภาษา",
  langEnglish: "English",
  langThai: "ไทย",
  currencySection: "สกุลเงิน",
  billingCycleSection: "วันเริ่มต้นรอบเดือน",
  billingCycleHint:
    "ปรับช่วงวันที่ของหน้ารายการและรายงานให้ตรงกับวันเงินเดือนออก (1–28)",
  pickBillingDay: "เลือกวันเริ่มต้นรอบเดือน",
  dayPrefix: "วันที่",
  accountSection: "บัญชีผู้ใช้",
  signOut: "ออกจากระบบ",
  signIn: "เข้าสู่ระบบ",
  createAccount: "สมัครสมาชิก",
  emailLabel: "อีเมล",
  emailPlaceholder: "you@example.com",
  passwordLabel: "รหัสผ่าน",
  passwordPlaceholder: "อย่างน้อย 6 ตัวอักษร",
  pleaseWait: "กรุณารอสักครู่...",
  needAccount: "ยังไม่มีบัญชี? สมัครสมาชิก",
  haveAccount: "มีบัญชีแล้ว? เข้าสู่ระบบ",
  supabaseNotConfigured:
    "กรุณาตั้งค่า EXPO_PUBLIC_SUPABASE_URL และ EXPO_PUBLIC_SUPABASE_ANON_KEY ในไฟล์ .env",
  authErrEmailRequired: "กรุณากรอกอีเมลให้ถูกต้อง",
  authErrPasswordLength: "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร",
  billingRangeTo: "ถึง",
  searchTitle: "ค้นหารายการทั้งหมด",
  searchSubtitle:
    "ค้นหาธุรกรรมข้ามทุกเดือนตามคำค้น วันที่ หมวดหมู่ และช่วงจำนวนเงิน",
  searchInputPlaceholder: "ค้นหาบันทึกหรือหมวดหมู่ (EN / ไทย)...",
  searchFromLabel: "ตั้งแต่วันที่",
  searchToLabel: "ถึงวันที่",
  searchMinAmount: "ต่ำสุด",
  searchMaxAmount: "สูงสุด",
  searchResultsCount: "รายการ",
  loadMore: "โหลดเพิ่มเติม",
  searchEmptyTitle: "ไม่พบรายการที่ตรงกัน",
  searchEmptyBody: "ลองเปลี่ยนคำค้นหาหรือล้างตัวกรองบางรายการ",
  txCurrencyLabel: "สกุลเงิน",
  exchangeRateLabel: "อัตราแลกเปลี่ยน",
  fetchingRate: "กำลังดึงอัตราแลกเปลี่ยน...",
  rateFetchFailed: "ดึงอัตราไม่สำเร็จ — กรอกเองได้เลย",
  convertedPreviewLabel: "แปลงเป็นสกุลหลัก",
  originalAmountLabel: "ยอดต้นทาง",
  salaryPresetTitle: "ตั้งค่าเงินเดือนรายเดือน",
  salaryPresetBody:
    "แตะครั้งเดียวเพื่อบันทึกรายรับเงินเดือนอัตโนมัติทุกวันเงินเดือนออก",
  salaryPresetCta: "สร้างรายการเงินเดือน",
  salaryPresetExists: "มีรายการประจำเงินเดือนอยู่แล้ว",
  salaryPresetCreated: "สร้างรายการประจำเงินเดือนแล้ว",
  salaryAmountPlaceholder: "จำนวนเงินเดือนต่อเดือน",
  salaryPaydayLabel: "วันเงินเดือนออก",
  syncOffline: "ออฟไลน์",
  syncPending: "รอซิงก์",
  syncSyncing: "กำลังซิงก์...",
  syncLastSynced: "ซิงก์ล่าสุด",
  syncRetry: "ลองใหม่",
  syncDroppedToast: "ลบรายการออฟไลน์ที่ไม่ถูกต้องออกแล้ว",
  colorLabel: "สีหมวดหมู่",
  customColor: "เลือกสีเอง",
  insightSavedPrefix: "ออมได้",
  insightSavedSuffix: "ของรายรับในรอบนี้",
  insightOverspentPrefix: "ใช้จ่ายเกินรายรับ",
  insightSpentSummary: "สรุปยอดใช้จ่ายในรอบนี้",
  budgetTotalTitle: "ใช้งบประมาณรวม",
  budgetOfTotal: "จาก",
  statusOnTrack: "ปกติ",
  statusNearLimit: "ใกล้เต็มงบ",
  statusOverBudget: "เกินงบ",
  spendingShareTitle: "สัดส่วนการใช้จ่าย",
  cashflowTrendTitle: "แนวโน้มรายรับ-รายจ่าย",
  customCategoryToggle: "+ พิมพ์หมวดหมู่เอง",
  upcomingStripTitle: "รายการที่กำลังจะมาถึง (7 วัน)",
  upcomingExcludedHint: "คาดการณ์ — ไม่รวมในยอดรวม",
  next30Days: "30 วันข้างหน้า",
  noUpcoming30Days: "ไม่มีรอบใน 30 วันข้างหน้า",
  pendingRecurringTitle: "รายการเกิดซ้ำรอดำเนินการ",
  pendingRecurringAction: "ตรวจสอบ",
  pendingSheetTitle: "รายการเกิดซ้ำรอดำเนินการ",
  confirmAll: "ยืนยันทั้งหมด",
  skipAll: "ข้ามทั้งหมด",
  confirmBtn: "ยืนยัน",
  skipBtn: "ข้าม",
  snoozeBtn: "เลื่อน",
  snoozedBadge: "เลื่อนแล้ว",
  comparisonTitle: "เปรียบเทียบช่วงเวลา",
  compareMoM: "เทียบเดือนก่อน",
  compareYoY: "เทียบปีก่อน",
  compareVs: "เทียบ",
  categoryChangesTitle: "หมวดหมู่ที่เปลี่ยนแปลงมากสุด",
  noPreviousData: "ใหม่",
  tripsTitle: "ทริปร่วมกัน",
  tripsSubtitle: "บันทึกรายจ่ายท่องเที่ยวร่วมกับเพื่อน",
  createTrip: "สร้างทริป",
  editTrip: "แก้ไขทริป",
  deleteTrip: "ลบทริป",
  tripNameLabel: "ชื่อทริป",
  tripNamePlaceholder: "เช่น โตเกียว 2026",
  tripBaseCurrency: "สกุลเงินหลักของทริป",
  tripBudget: "งบประมาณทริป",
  noTripsTitle: "ยังไม่มีทริป",
  noTripsBody: "สร้างทริปร่วมกันเพื่อจดรายจ่ายกับเพื่อนได้ทุกสกุลเงิน",
  inviteMember: "เชิญสมาชิก",
  inviteEmailPlaceholder: "friend@example.com",
  sendInvite: "ส่งคำเชิญ",
  resendInvite: "ส่งซ้ำ",
  revokeInvite: "ยกเลิกคำเชิญ",
  pendingInvites: "คำเชิญที่รอตอบรับ",
  pendingInvitesBanner: "คำเชิญทริปที่รอตอบรับ",
  acceptedMembers: "สมาชิกที่เข้าร่วม",
  acceptBtn: "ตอบรับ",
  declineBtn: "ปฏิเสธ",
  paidByLabel: "จ่ายโดย",
  recordedByLabel: "บันทึกโดย",
  displayCurrencyLabel: "สกุลเงินที่แสดง",
  partOfTrip: "ส่วนหนึ่งของทริป",
  editInTrip: "แก้ไขในหน้าทริป",
  leaveTrip: "ออกจากทริป",
  removeMember: "ลบสมาชิก",
  spentLabel: "ใช้ไปแล้ว",
  remainingLabel: "คงเหลือ",
  membersTab: "สมาชิก",
  settingsTab: "ตั้งค่า",
  tripBaseHint: "ฐานทริป",
  ownerBadge: "เจ้าของ",
  pendingBadge: "รอตอบรับ",
  memberCountLabel: "สมาชิก",
  realtimeLive: "เรียลไทม์",
  realtimePolling: "อัปเดตอัตโนมัติ",
  realtimeOffline: "ออฟไลน์",
  aboutSection: "เกี่ยวกับ",
  appVersionLabel: "เวอร์ชัน",
  tripsLimitationsTitle: "ข้อจำกัดของทริปร่วมกัน",
  tripsLimitationsBody:
    "เจ้าของทริปต้องโอนสิทธิ์ก่อนออกหากยังมีสมาชิกอื่นอยู่ ยังไม่รองรับการส่งอีเมล การหารบิล/เคลียร์ยอด และรายการเกิดซ้ำในทริป",
  newTripTransaction: "เพิ่มรายการในทริป",
  editTripTransaction: "แก้ไขรายการในทริป",
  tripFormContextNote:
    "บันทึกในทริปร่วมกัน · ซิงก์เข้าบัญชีส่วนตัวของคุณอัตโนมัติ",
  tripEndedBadge: "สิ้นสุดแล้ว",
  endTrip: "สิ้นสุดทริป",
  transferOwnership: "โอนสิทธิ์เจ้าของ",
  transferOwnershipFirst: "ต้องโอนสิทธิ์เจ้าของทริปก่อน",
  tripEndedNoNewTxn: "ทริปนี้สิ้นสุดแล้ว — ไม่สามารถเพิ่มรายการใหม่ได้",
  personalDateInEndedTripNote: "ทริปสิ้นสุดแล้ว — รายการนี้จะเป็นรายการส่วนตัว",
  newOwnerLabel: "เจ้าของใหม่",
  confirmTransfer: "ยืนยันการโอนสิทธิ์",
  confirmEndTrip: "ยืนยันสิ้นสุดทริป",
  confirmLeave: "ยืนยันออกจากทริป",
  leftSectionLabel: "ออกแล้ว",
  settleUpTab: "เคลียร์ยอด",
  spentOfTotalBudgeted: "ใช้ไปจากงบรวมที่ตั้งไว้",
  paidLabel: "จ่ายไป",
  shareLabel: "ส่วนแบ่ง",
  balanceLabel: "ยอดสุทธิ",
  owedToYou: "ต้องได้รับคืน",
  youOwe: "ต้องจ่ายคืน",
  transferLabel: "โอนเงิน",
  nothingToSettle: "ไม่มียอดค้างเคลียร์",
  addTripBudget: "เพิ่มงบทริป",
  editTripBudget: "แก้ไขงบทริป",
  overallLabel: "ภาพรวม",
  perCategoryLabel: "แยกตามหมวดหมู่",
  tripCategoryTradeoffHint: "ใช้หมวดหมู่ของเจ้าของทริปเป็นหลัก (v1)",
  realtimeLiveOtherTab: "เรียลไทม์ (แท็บอื่น)",
  tripActiveBadge: "กำลังใช้งาน",
  appLocked: "แอปถูกล็อก",
  enterPin: "กรอกรหัส PIN",
  useFaceId: "ใช้ Face ID",
  useFingerprint: "ใช้ลายนิ้วมือ",
  forgotPin: "ลืมรหัส PIN?",
  wrongPin: "รหัส PIN ไม่ถูกต้อง",
  tooManyAttemptsTemplate:
    "ลองผิดหลายครั้งเกินไป กรุณาลองใหม่ในอีก {seconds} วินาที",
  securitySection: "ความปลอดภัย",
  lockModeLabel: "โหมดล็อก",
  lockOff: "ปิด",
  lockPin: "PIN",
  lockBiometric: "ไบโอเมตริกซ์",
  lockPinOrBiometric: "PIN หรือไบโอเมตริกซ์",
  lockAfterLabel: "ล็อกอัตโนมัติหลังจาก",
  lockImmediately: "ทันที",
  lockMinutesTemplate: "{n} นาที",
  changePinLabel: "เปลี่ยนรหัส PIN",
  lockNowLabel: "ล็อกทันที",
  setPinLabel: "ตั้งรหัส PIN",
  confirmPinLabel: "ยืนยันรหัส PIN",
  currentPinLabel: "รหัส PIN ปัจจุบัน",
  newPinLabel: "รหัส PIN ใหม่",
  disableLockLabel: "ปิดการล็อก",
  pinsDoNotMatch: "รหัส PIN ไม่ตรงกัน",
  enableBiometricUnlock: "เปิดใช้การปลดล็อกด้วยไบโอเมตริกซ์",
  biometricNotAvailable: "อุปกรณ์นี้ไม่รองรับการยืนยันตัวตนด้วยไบโอเมตริกซ์",
  signOutToResetPin: "ออกจากระบบเพื่อรีเซ็ตรหัส PIN?",
  signOutResetPinBody:
    "ข้อมูลของคุณอยู่บนเซิร์ฟเวอร์ — การออกจากระบบจะล้างเฉพาะการล็อกบนเครื่องนี้เท่านั้น",
  exportTrip: "ส่งออกข้อมูลทริป",
  exportAsCsv: "ส่งออกเป็น CSV",
  exportAsJson: "ส่งออกเป็น JSON",
  dateRange: "ช่วงวันที่",
  allDates: "ทุกวันที่",
  exporting: "กำลังส่งออก…",
  exportReady: "ส่งออกสำเร็จ",
  exportFailed: "ส่งออกไม่สำเร็จ",
  tripNotFound: "ไม่พบทริปนี้",
  notTripMember: "คุณไม่ได้เป็นสมาชิกของทริปนี้",
  accounts: "บัญชี",
  addAccount: "เพิ่มบัญชี",
  editAccount: "แก้ไขบัญชี",
  accountName: "ชื่อบัญชี",
  accountKind: "ประเภท",
  accountKindCash: "เงินสด",
  accountKindBank: "ธนาคาร",
  accountKindCreditCard: "บัตรเครดิต",
  accountKindEwallet: "อีวอลเล็ต",
  accountKindOther: "อื่นๆ",
  openingBalance: "ยอดยกมา",
  defaultBadge: "หลัก",
  setAsDefault: "ตั้งเป็นบัญชีหลัก",
  archiveAction: "เก็บถาวร",
  archivedBadge: "เก็บถาวรแล้ว",
  allAccounts: "ทุกบัญชี",
  requiresAnotherDefaultAccount: "ต้องตั้งบัญชีอื่นเป็นบัญชีหลักก่อน",
  uncategorized: "ไม่มีหมวดหมู่",
  accountLabel: "บัญชี",
  showArchived: "แสดงที่เก็บถาวร",
  confirmArchiveAccount: "เก็บบัญชีนี้เข้าคลัง?",
  emptyAccountsTitle: "ยังไม่มีบัญชี",
  emptyAccountsBody: "สร้างกระเป๋าเงินเพื่อติดตามยอดคงเหลือแยกตามบัญชี",
  archivedSection: "ที่เก็บถาวร",
  backfilledDefaultAccountToast:
    "ระบบได้สร้างบัญชีหลัก 'Main' ให้คุณแล้ว คุณสามารถเปลี่ยนชื่อได้ที่หน้าบัญชี",
  accountCurrencyMismatch:
    "สกุลเงินของบัญชีปลายทางไม่ตรงกับสกุลเงินหลักของรายการนี้",
  manageSectionTitle: "จัดการข้อมูล",
  manageSectionSubtitle: "รายการประจำ บัญชี งบประมาณ และหมวดหมู่",
  close: "ปิด",
  tripBadge: "ทริป",
  tripMemberFallback: "สมาชิก",
  recurringShort: "รายการประจำ",
  daysShort: "ว.",
  languageSwitchShort: "ไทย / EN",
  deletedBadge: "ลบแล้ว",
  editRecurringRuleTitle: "แก้ไขรายการประจำ",
  scopeThisOnly: "เฉพาะครั้งนี้",
  scopeThisAndFuture: "ครั้งนี้และถัดไป",
  scopeRuleOnly: "แก้ไขกฎทั้งหมด",
  scopeThisDesc: "อัปเดตเฉพาะวันที่เลือกเป็นรายการเดียวโดยไม่แก้ไขกฎหลัก",
  scopeThisAndFutureDesc:
    "สิ้นสุดกฎเดิมก่อนวันที่นี้ และสร้างกฎที่แยกใหม่ตั้งแต่ครั้งนี้เป็นต้นไป",
  scopeRuleDesc: "อัปเดตข้อมูลของกฎนี้ตลอดช่วงที่ใช้งานอยู่",
  splitWarningTemplate:
    "รายการตั้งแต่วันที่ {date} เป็นต้นไปจะเปลี่ยน ส่วนรายการที่เกิดขึ้นแล้วยังคงเดิม",
  selectOccurrenceDate: "เลือกวันที่ของรายการ",
  nextOccurrence: "ครั้งถัดไป",
  noProjectedOccurrencesInRange: "ไม่มีรายการคาดการณ์ในช่วงที่เลือก",
  applyToThisOccurrence: "ใช้กับครั้งนี้",
  applyToThisAndFuture: "ใช้กับครั้งนี้และถัดไป",
  appliedSuccess: "บันทึกการเปลี่ยนแปลงแล้ว",
  splitRuleCreated: "สร้างกฎที่แยกใหม่แล้ว",
  balanceInTemplate: "ยอดคงเหลือ ({currency})",
  showInBaseTemplate: "แสดงเป็น {base}",
  totalsInTemplate: "ยอดรวม ({currency})",
  accountCurrencyNoticeTemplate:
    "รายการในบัญชีนี้บันทึกเป็น {currency} และแปลงเป็น {base} ในยอดรวม",
  changeAccountNewTxHint: "กรุณาเปลี่ยนบัญชีโดยสร้างรายการใหม่แทน",
  rateFallbackLabel: "ใช้อัตราแลกเปลี่ยนสำรอง",
  currencyLockedToAccount: "ล็อกสกุลเงินตามบัญชี",
  accountCurrencyLabel: "สกุลเงิน",
  accountNameRequiredErr: "กรุณาระบุชื่อบัญชี",
  importLabel: "นำเข้า",
  importTransactions: "นำเข้ารายการธุรกรรม",
  importTripTransactions: "นำเข้ารายการทริป",
  chooseFile: "เลือกไฟล์",
  previewLabel: "ตรวจสอบตัวอย่าง",
  importAction: "นำเข้าข้อมูล",
  dryRunLabel: "จำลองผลลัพธ์",
  totalRowsLabel: "แถวทั้งหมด",
  validRowsLabel: "แถวที่ถูกต้อง",
  duplicatesLabel: "รายการซ้ำ",
  invalidRowsLabel: "แถวที่ไม่ถูกต้อง",
  rowTemplate: "แถวที่ {n}",
  createdLabel: "สร้างแล้ว",
  skippedDuplicatesLabel: "ข้าม (รายการซ้ำ)",
  failedLabel: "ไม่สำเร็จ",
  autoCreateMissingCategories: "สร้างหมวดหมู่ที่ยังไม่มีอัตโนมัติ",
  downloadCSVTemplate: "ดาวน์โหลดเทมเพลต CSV",
  downloadJSONTemplate: "ดาวน์โหลดเทมเพลต JSON",
  importRequiresConnection: "การนำเข้าข้อมูลต้องเชื่อมต่ออินเทอร์เน็ต",
  nothingToImport: "ไม่มีรายการสำหรับนำเข้า",
  importComplete: "นำเข้าข้อมูลเสร็จสิ้น",
  importFailed: "นำเข้าข้อมูลไม่สำเร็จ",
  someRowsFailedExpand: "มีบางแถวไม่สำเร็จ — กดเพื่อดูรายละเอียด",
  importingLabel: "กำลังนำเข้า…",
  importFormatLabel: "รูปแบบไฟล์",
  importTargetAccount: "บัญชีปลายทาง",
  showDetails: "แสดงรายละเอียด",
  hideDetails: "ซ่อนรายละเอียด",
  formatCsv: "CSV",
  formatJson: "JSON",
  authWelcomeTitle: "ยินดีต้อนรับกลับ",
  authWelcomeSubtitle: "เข้าสู่ระบบเพื่อดูรายการ งบประมาณ และทริปของคุณ",
  authCreateTitle: "สร้างบัญชีของคุณ",
  authCreateSubtitle:
    "เริ่มบันทึกรายรับ-รายจ่ายและทริปร่วมกันได้ในไม่กี่วินาที",
  confirmPasswordLabel: "ยืนยันรหัสผ่าน",
  confirmPasswordPlaceholder: "กรอกรหัสผ่านอีกครั้ง",
  authErrPasswordMismatch: "รหัสผ่านทั้งสองช่องไม่ตรงกัน",
  showPassword: "แสดงรหัสผ่าน",
  hidePassword: "ซ่อนรหัสผ่าน",
  authHighlightLedger: "บันทึกรายรับ-รายจ่ายและสรุปรายเดือนทันที",
  authHighlightWallets: "กระเป๋าเงินหลายสกุลและทริปหารค่าใช้จ่าย",
  authHighlightPrivate: "ส่วนตัว ใช้งานออฟไลน์และส่งออกข้อมูลได้",
  authLandingHeadline: "บันทึกรายรับ-รายจ่ายและทริปร่วมกันอย่างง่ายดาย",
  backLabel: "กลับ",
  authPreviewCycleLabel: "รอบเดือนปัจจุบัน",
  authPreviewTripLabel: "ทริปร่วมกัน · 3 คน",
  authPreviewSyncLabel: "คิวออฟไลน์และส่งออกข้อมูลทันที",
  quickFx: "แปลงสกุลเงินด่วน",
  convertCurrency: "แปลงสกุลเงิน",
  fxFrom: "จาก",
  fxTo: "เป็น",
  fxSwap: "สลับ",
  useMyBaseCurrency: "ใช้สกุลเงินหลักของฉัน",
  fxReverse: "สลับกลับ",
  fxConverted: "ยอดที่แปลงแล้ว",
  fxRate: "อัตราแลกเปลี่ยน",
  rateDatedTemplate: "อัตรา ณ วันที่ {date}",
  sourceTemplate: "แหล่งข้อมูล: {source}",
  cachedOutdatedLabel: "ข้อมูลแคช — อาจไม่อัปเดต",
  copyResult: "คัดลอกผลลัพธ์",
  copiedLabel: "คัดลอกแล้ว",
  currencyNotSupported: "ไม่รองรับสกุลเงินนี้",
  rateUnavailableRetry: "ไม่สามารถดึงอัตราแลกเปลี่ยนได้ — ลองใหม่",
  rateEquationTemplate: "1 {from} = {rate} {to}",
  approxConvertedTemplate: "≈ {converted}",
  fxAmountLabel: "จำนวนเงิน",
  enterAnAmount: "กรอกจำนวนเงิน",
  searchCurrenciesPlaceholder: "ค้นหาสกุลเงิน...",
  scanSlip: "สแกนสลิป",
  takePhoto: "ถ่ายรูป",
  chooseFromGallery: "เลือกจากแกลเลอรี",
  chooseSlipImage: "เลือกรูปสลิป",
  analyzeLabel: "วิเคราะห์สลิป",
  analyzingLabel: "กำลังวิเคราะห์…",
  enterManually: "กรอกเอง",
  slipConsentTitle: "เปิดใช้งาน AI สแกนสลิป?",
  slipConsentAccept: "เข้าใจแล้ว — เปิดใช้งาน AI สแกนสลิป",
  slipConsentDecline: "กรอกเองแทน",
  learnMore: "ดูรายละเอียดเพิ่มเติม",
  slipAi: "AI สแกนสลิป",
  slipStatusOn: "เปิด",
  slipStatusOff: "ปิด",
  slipStatusNotSet: "ยังไม่ตั้งค่า",
  slipOffManualNote: "AI สแกนสลิปปิดอยู่ — กรอกเอง",
  enableSlipAi: "เปิดใช้งาน AI สแกนสลิป",
  checkThis: "ตรวจสอบค่านี้",
  useTheseDetails: "ใช้ข้อมูลนี้",
  editManually: "แก้ไขเอง",
  retryAnalysis: "วิเคราะห์อีกครั้ง",
  slipUnavailableManual: "ไม่สามารถวิเคราะห์สลิปได้ — กรอกเอง",
  slipRateLimited:
    "วิเคราะห์สลิปครบโควตาชั่วโมงนี้แล้ว — ลองใหม่ภายหลังหรือกรอกเอง",
  slipNeedsConnection: "การวิเคราะห์สลิปต้องเชื่อมต่ออินเทอร์เน็ต",
  slipPrivacyInlineNotice:
    "รูปสลิปและใบเสร็จจะถูกส่งไปยัง Google Gemini (แพ็กเกจฟรี) — ดูประกาศความเป็นส่วนตัว",
  slipPersonalOnlyNote: "AI สแกนสลิปใช้ได้เฉพาะรายการส่วนตัวในขณะนี้",
  createCategoryTemplate: "สร้างหมวดหมู่ '{name}'",
  noAmountDetected: "ไม่พบจำนวนเงิน — กรุณาตรวจสอบ",
  slipPrivacyTitle: "ประกาศความเป็นส่วนตัว AI สแกนสลิป",
  slipPreviewTitle: "ตรวจสอบข้อมูลที่สแกน",
  slipConsentPoint1:
    "รูปสลิปโอนเงินหรือใบเสร็จที่คุณเลือก (ทั้งรายการส่วนตัวและทริป) จะถูกส่งไปยัง Google Gemini (แพ็กเกจฟรี) เพื่อดึงข้อมูลรายการ",
  slipConsentPoint2:
    "ภายใต้แพ็กเกจฟรีของ Google รูปภาพที่ส่งอาจถูกนำไปใช้พัฒนาบริการของ Google และอาจถูกตรวจสอบโดยเจ้าหน้าที่",
  slipConsentPoint3:
    "CoinCollector จะลบข้อมูล EXIF ก่อนส่ง ไม่จัดเก็บรูปสลิปหรือใบเสร็จ และประมวลผลทั้งรายการส่วนตัวและทริปแบบไม่เก็บสถานะ",
  slipConsentPoint4: "คุณสามารถกรอกรายการด้วยตนเองได้ตลอดเวลาโดยไม่ใช้ AI",
  slipPrivacySettingsHint:
    "คุณสามารถปิด AI สแกนสลิปได้ทุกเมื่อที่ ตั้งค่า → AI สแกนสลิป",
  slipGoogleTermsLabel: "ข้อกำหนด Google Generative AI",
  slipManageAction: "จัดการ",
  slipWarningsTitle: "หมายเหตุจากการวิเคราะห์",
  slipMerchantNoteLabel: "ร้านค้า / บันทึก",
  slipAnalyzedByTemplate: "วิเคราะห์โดย Google Gemini (แพ็กเกจฟรี) · {model}",
  slipCachedTag: "แคช",
  slipSettingsPoweredBy:
    "ขับเคลื่อนโดย Google Gemini · แพ็กเกจฟรี — รูปภาพอาจถูกนำไปใช้พัฒนาบริการของ Google",
  slipRetryCountdownTemplate: "ลองใหม่อีกครั้งใน {time}",
  slipNeedsCheckA11y: "ต้องตรวจสอบ",
  slipPrivacyNoticeLink: "ประกาศความเป็นส่วนตัว",
  emailVerifiedSignedInNotice:
    "ยืนยันอีเมลสำเร็จ! ยินดีต้อนรับสู่ CoinCollector",
  emailVerifiedReadyToSignIn: "ยืนยันอีเมลสำเร็จแล้ว! สามารถเข้าสู่ระบบได้เลย",
  emailVerifyLinkFailed:
    "ลิงก์ยืนยันอีเมลหมดอายุหรือไม่ถูกต้อง กรุณาเข้าสู่ระบบหรือส่งลิงก์ใหม่",
  resendVerificationEmail: "ส่งอีเมลยืนยันอีกครั้ง",
  verificationEmailResent:
    "ส่งอีเมลยืนยันใหม่แล้ว กรุณาตรวจสอบกล่องข้อความหรือสแปม",
  scanSlipTrip: "สแกนสลิป (ทริป)",
  suggestedPayerLabel: "ผู้จ่ายที่แนะนำ",
  tripCategoryLabel: "หมวดหมู่ทริป",
  slipAvailableInTrips: "AI สแกนสลิปใช้งานในทริปได้แล้ว",
  docTypeAuto: "อัตโนมัติ",
  docTypeSlip: "สลิป",
  docTypeReceipt: "ใบเสร็จ",
  scanSlipOrReceipt: "สแกนสลิปหรือใบเสร็จ",
  subtotalLabel: "ยอดก่อนภาษี",
  taxLabel: "ภาษี",
  taxIncludedBadge: "รวมภาษีแล้ว",
  lineItemsLabel: "รายการสินค้า",
  lineItemsCountTemplate: "{n} รายการ",
  includeItemsInNote: "แนบรายการในบันทึก",
  receiptNumberLabel: "เลขที่ใบเสร็จ",
  merchantAddressLabel: "ที่อยู่ร้านค้า",
  documentTypeLabel: "ประเภทเอกสาร",
  detectedAsReceipt: "ตรวจพบเป็นใบเสร็จ",
  detectedAsBankSlip: "ตรวจพบเป็นสลิปโอนเงิน",
  docTypeAppScreenshot: "ภาพหน้าจอแอป",
  scanSlipReceiptOrScreenshot: "สแกนสลิป ใบเสร็จ หรือภาพหน้าจอ",
  scanSlipReceiptOrAppScreenshot: "สแกนสลิป ใบเสร็จ หรือภาพหน้าจอแอป",
  screenshotPreviewTitle: "ตรวจสอบรายการที่ดึงได้",
  detectedAsAppTemplate: "ตรวจพบจาก {app}",
  screenshotSummaryTemplate: "{n} รายการ · รวม {amount}",
  selectAll: "เลือกทั้งหมด",
  deselectAll: "ยกเลิกทั้งหมด",
  importSelectedTemplate: "นำเข้าที่เลือก ({n})",
  importingProgressTemplate: "กำลังนำเข้า {done}/{total}…",
  importedStatus: "นำเข้าแล้ว",
  alreadyImportedStatus: "นำเข้าแล้วก่อนหน้านี้",
  failedStatus: "ไม่สำเร็จ",
  queuedOfflineStatus: "รอซิงก์ออฟไลน์",
  onePerMerchantHint: "แต่ละร้านค้าจะถูกบันทึกเป็นคนละรายการ",
  sameScreenshotGroupHint: "กลุ่มภาพหน้าจอเดียวกัน",
  tipTag: "ทิป",
  groupOrderTag: "สั่งแบบกลุ่ม",
  fromScreenshotGroup: "จากกลุ่มภาพหน้าจอ",
  sourceAppTemplate: "แหล่งที่มา: {app}",
  noTransactionsDetected: "ไม่พบรายการ — ลองใหม่หรือกรอกด้วยตนเอง",
  partlyCutOffVerify: "ข้อมูลอาจขาดบางส่วน — โปรดตรวจสอบ",
  importSummaryToastTemplate:
    "นำเข้า {imported} · ซ้ำ {duplicates} · ไม่สำเร็จ {failed}",
  importSummaryWithQueuedTemplate:
    "นำเข้า {imported} · รอซิงก์ {queued} · ซ้ำ {duplicates} · ไม่สำเร็จ {failed}",
  totalsInAppTemplate: "ยอดรวมใน {app}",
  groupReconciled: "ยอดตรงกัน",
  groupMismatch: "ยอดไม่ตรง",
  groupMismatchHint: "ยอดรวมกลุ่มไม่ตรงกับภาพหน้าจอแล้ว — โปรดตรวจสอบ",
  groupTotalLabel: "ยอดรวมกลุ่ม",
  screenshotGroupsTitle: "กลุ่มภาพหน้าจอ",
  screenshotGroupsEmpty: "ยังไม่มีกลุ่มภาพหน้าจอที่นำเข้า",
  deleteGroupAction: "ลบกลุ่ม",
  deleteGroupConfirmTitle: "ลบกลุ่มภาพหน้าจอหรือไม่?",
  deleteGroupConfirmBody:
    "ลบรายการส่วนตัวทั้งหมดในกลุ่มนี้ รายการที่เชื่อมกับทริปไม่สามารถลบจากที่นี่ได้",
  groupTripMirrorBlocked: "เป็นส่วนหนึ่งของทริป — ลบได้จากหน้าทริป",
  groupDeletedToast: "ลบ {n} รายการออกจากกลุ่มแล้ว",
  bySourceAppTitle: "แยกตามแอป",
  partialImportSummaryTemplate:
    "นำเข้า {imported} · ข้าม {skipped} · ไม่สำเร็จ {failed}",
  retryFailedTemplate: "ลองใหม่ที่พลาด ({n})",
  rateLimitPauseHint: "เกินจำนวนครั้งที่กำหนด — หยุดรายการที่เหลือชั่วคราว",
};

export function getTranslations(lang: AppLanguage): Translations {
  return lang === "th" ? TH : EN;
}

export function formatMonthDisplay(
  monthKey: string,
  lang: AppLanguage,
): string {
  const [yStr, mStr] = monthKey.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return monthKey;
  const date = new Date(Date.UTC(y, m - 1, 1));
  try {
    return new Intl.DateTimeFormat(lang === "th" ? "th-TH" : "en-US", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  } catch {
    return monthKey;
  }
}

export function formatShortDate(isoDate: string, lang: AppLanguage): string {
  const [yStr, mStr, dStr] = isoDate.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d));
  try {
    return new Intl.DateTimeFormat(lang === "th" ? "th-TH" : "en-US", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(date);
  } catch {
    return isoDate;
  }
}
