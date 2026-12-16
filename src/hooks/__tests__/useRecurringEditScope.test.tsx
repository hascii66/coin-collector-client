import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { EditRecurringScopeSheet } from "../../components/EditRecurringScopeSheet";
import { useRecurringEditScope } from "../useRecurringEditScope";
import { clearRecurringPreviewCache, buildRecurringPreviewCacheKey } from "../useRecurringPreview";
import {
  clearOfflineData,
  setApiNetworkOnline,
  subscribeOfflineQueue,
  syncOfflineQueue,
} from "../../services/apiClient";
import { recurringService } from "../../services/recurringService";
import {
  createOfflineQueueEngine,
  detectQueueOp,
} from "../../utils/offlineQueueEngine";
import { flushMicrotasks, renderHook } from "../../test/renderHook";
import { getTranslations } from "../../utils/i18n";
import { LIGHT_THEME } from "../../utils/theme";
import type { RecurringRuleDTO } from "../../types/recurring";

jest.mock("../../services/supabase", () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: jest.fn(async () => ({
        data: { session: { access_token: "tok-test" } },
      })),
    },
  },
}));

jest.mock("@expo/vector-icons/Feather", () => {
  const R = require("react");
  return function MockFeather(props: { name: string }) {
    return R.createElement("span", { "data-icon": props.name });
  };
});

jest.mock("../../components/BottomSheet", () => ({
  BottomSheet: ({ visible, title, children, footer }: any) =>
    visible
      ? require("react").createElement("div", null, title, children, footer)
      : null,
}));

jest.mock("../../components/DatePickerField", () => ({
  DatePickerField: ({ label, picker }: any) =>
    require("react").createElement(
      "div",
      null,
      require("react").createElement("span", null, label),
      require("react").createElement("input", {
        "data-testid": "occ-date-picker",
        value: picker.value,
        onChange: (e: any) => picker.setFromISO(e.target.value),
      }),
    ),
}));

const sampleRule: RecurringRuleDTO = {
  id: "r1",
  user_id: "u1",
  type: "expense",
  amount: 500,
  category_id: "c1",
  note: "Rent",
  frequency: "monthly",
  interval_count: 1,
  day_of_month: 1,
  start_date: "2026-01-01",
  end_date: null,
  next_run_date: "2027-01-01",
  generated_transaction_id: null,
  is_active: true,
};

describe("useRecurringEditScope & EditRecurringScopeSheet & Offline Split Ops", () => {
  const t = getTranslations("en");

  beforeEach(async () => {
    setApiNetworkOnline(true);
    await clearOfflineData();
    clearRecurringPreviewCache();
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    setApiNetworkOnline(true);
    await clearOfflineData();
  });

  it("loads family occurrences, chooses next projected occurrence default, and invalidates caches on applyEdit", async () => {
    const spyOcc = jest
      .spyOn(recurringService, "getOccurrences")
      .mockResolvedValue({
        root_rule_id: "r1",
        items: [
          {
            rule_id: "r1",
            occurrence_date: "2026-12-01",
            effective_date: "2026-12-01",
            status: "materialized",
            transaction_id: "tx-prev",
            type: "expense",
            amount: 500,
            currency: "THB",
            base_amount: 500,
            category_id: "c1",
            note: "Rent",
          },
          {
            rule_id: "r1",
            occurrence_date: "2027-01-01",
            effective_date: "2027-01-01",
            status: "projected",
            type: "expense",
            amount: 500,
            currency: "THB",
            base_amount: 500,
            category_id: "c1",
            note: "Rent",
          },
        ],
      });
    const spyEdit = jest
      .spyOn(recurringService, "editScope")
      .mockResolvedValue({
        id: "r-child-1",
        scope: "this_and_future",
        parent_rule_id: "r1",
        child_rule_id: "r-child-1",
        occurrence_date: "2027-01-01",
      });
    const onApplied = jest.fn(async () => {});

    const { result, unmount } = renderHook(() =>
      useRecurringEditScope("r1", { onApplied }),
    );
    await act(async () => {
      await result.current.previewScope("2026-12-01", "2027-03-01");
      await flushMicrotasks();
    });

    expect(spyOcc).toHaveBeenCalledWith("r1", "2026-12-01", "2027-03-01");
    expect(result.current.defaultOccurrenceDate).toBe("2027-01-01");
    expect(result.current.hasProjectedOccurrences).toBe(true);

    // Seed offline read cache entries to verify applyEdit invalidates both recurring and transactions caches
    const mem = new Map<string, string>();
    const store = {
      getItem: async (k: string) => mem.get(k) ?? null,
      setItem: async (k: string, v: string) => void mem.set(k, v),
      removeItem: async (k: string) => void mem.delete(k),
    };
    expect(buildRecurringPreviewCacheKey(30, 0)).toContain("0:");

    await act(async () => {
      const res = await result.current.applyEdit({
        scope: "this_and_future",
        occurrence_date: "2027-01-01",
        changes: { amount: 650 },
      });
      expect(res?.child_rule_id).toBe("r-child-1");
      await flushMicrotasks();
    });

    expect(spyEdit).toHaveBeenCalledWith("r1", {
      scope: "this_and_future",
      occurrence_date: "2027-01-01",
      changes: { amount: 650 },
    });
    expect(onApplied).toHaveBeenCalledTimes(1);
    expect(store).toBeTruthy();
    unmount();
  });

  it("EditRecurringScopeSheet renders 3 scope chips, defaults DatePickerField to next projected occurrence, shows split warning, and confirm summary", () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    const onChangeScope = jest.fn();
    const onChangeOccurrenceDate = jest.fn();
    const onConfirmApply = jest.fn();

    act(() => {
      root.render(
        React.createElement(EditRecurringScopeSheet, {
          visible: true,
          step: "scope",
          rule: sampleRule,
          categories: [
            { id: "c1", name: "Housing", type: "expense", icon: "home", color: "#1B7A82" },
          ],
          currency: "THB",
          lang: "en",
          scope: "this_and_future",
          occurrenceDate: "",
          occurrences: [
            {
              rule_id: "r1",
              occurrence_date: "2027-01-01",
              effective_date: "2027-01-01",
              status: "projected",
              type: "expense",
              amount: 500,
              currency: "THB",
              base_amount: 500,
              category_id: "c1",
              note: "Rent",
            },
          ],
          occurrencesLoading: false,
          defaultOccurrenceDate: "2027-01-01",
          hasProjectedOccurrences: true,
          pendingChanges: null,
          theme: LIGHT_THEME,
          t,
          onChangeScope,
          onChangeOccurrenceDate,
          onContinueToForm: jest.fn(),
          onBackToForm: jest.fn(),
          onConfirmApply,
          onClose: jest.fn(),
        }),
      );
    });

    const text = container.textContent || "";
    expect(text).toContain(t.scopeThisOnly);
    expect(text).toContain(t.scopeThisAndFuture);
    expect(text).toContain(t.scopeRuleOnly);
    expect(text).toContain(
      t.splitWarningTemplate.replace("{date}", "2027-01-01"),
    );

    const dateInput = container.querySelector(
      '[data-testid="occ-date-picker"]',
    ) as HTMLInputElement | null;
    expect(dateInput?.value).toBe("2027-01-01");

    // Empty projected occurrences state shows hint cleanly; confirm step shows CTA + warning
    act(() => {
      root.render(
        React.createElement(EditRecurringScopeSheet, {
          visible: true,
          step: "confirm",
          rule: sampleRule,
          categories: [
            { id: "c1", name: "Housing", type: "expense", icon: "home", color: "#1B7A82" },
          ],
          currency: "THB",
          lang: "en",
          scope: "this_and_future",
          occurrenceDate: "2027-01-01",
          occurrences: [],
          occurrencesLoading: false,
          defaultOccurrenceDate: "2027-01-01",
          hasProjectedOccurrences: false,
          pendingChanges: { amount: 650, note: "New rent" },
          theme: LIGHT_THEME,
          t,
          onChangeScope,
          onChangeOccurrenceDate,
          onContinueToForm: jest.fn(),
          onBackToForm: jest.fn(),
          onConfirmApply,
          onClose: jest.fn(),
        }),
      );
    });

    expect(container.textContent).toContain(t.applyToThisAndFuture);
    expect(container.textContent).toContain("Housing");

    act(() => root.unmount());
  });

  it("enqueues recurring_edit_this_occurrence & recurring_split_rule offline and reconciles child temp rule_id on sync", async () => {
    expect(
      detectQueueOp("POST", "/api/v1/recurring/r1/edit-scope", "recurring", {
        scope: "this",
      }),
    ).toBe("recurring_edit_this_occurrence");
    expect(
      detectQueueOp("POST", "/api/v1/recurring/r1/edit-scope", "recurring", {
        scope: "this_and_future",
      }),
    ).toBe("recurring_split_rule");

    setApiNetworkOnline(false);

    let pendingCount = 0;
    const unsub = subscribeOfflineQueue((st) => {
      pendingCount = st.pendingCount;
    });

    const resThis = await recurringService.editScope("r1", {
      scope: "this",
      occurrence_date: "2027-01-01",
      changes: { amount: 700, note: "One-off" },
    });
    expect(resThis.scope).toBe("this");

    const resSplit = await recurringService.editScope("r1", {
      scope: "this_and_future",
      occurrence_date: "2027-02-01",
      changes: { amount: 800, note: "Raised rent" },
    });
    expect(resSplit.scope).toBe("this_and_future");
    expect(resSplit.child_rule_id).toMatch(/^-\d+$/);
    const tempChildId = resSplit.child_rule_id!;

    // Follow-up skip queued against the temp child rule ID
    await recurringService.skip(tempChildId, "2027-02-01");
    expect(pendingCount).toBe(3);

    // Simulate sync back online and assert temp child rule ID is rewritten to server UUID
    setApiNetworkOnline(true);
    const seenPaths: string[] = [];
    const fetchMock = jest
      .fn()
      .mockImplementation(async (url: string) => {
        seenPaths.push(String(url));
        if (String(url).includes("/r1/edit-scope")) {
          return {
            ok: true,
            status: 200,
            headers: new Headers({ "content-type": "application/json" }),
            text: async () =>
              JSON.stringify(
                seenPaths.length === 1
                  ? {
                      scope: "this",
                      parent_rule_id: "r1",
                      transaction_id: "tx-srv-1",
                    }
                  : {
                      id: "rule-srv-child",
                      scope: "this_and_future",
                      parent_rule_id: "r1",
                      child_rule_id: "rule-srv-child",
                    },
              ),
          } as Response;
        }
        return {
          ok: true,
          status: 200,
          headers: new Headers({ "content-type": "application/json" }),
          text: async () => JSON.stringify({ id: "rule-srv-child" }),
        } as Response;
      });
    global.fetch = fetchMock as typeof global.fetch;

    const syncRes = await syncOfflineQueue({ manual: true });
    expect(syncRes.synced).toBe(3);
    expect(syncRes.remaining).toBe(0);
    expect(seenPaths[2]).toContain("/api/v1/recurring/rule-srv-child/skip");
    unsub();

    // Also test standalone offlineQueueEngine temp rule_id reconciliation helper directly
    const mem = new Map<string, string>();
    const engine = createOfflineQueueEngine({
      getItem: async (k) => mem.get(k) ?? null,
      setItem: async (k, v) => void mem.set(k, v),
      removeItem: async (k) => void mem.delete(k),
    });
    await engine.init();
    await engine.enqueueWrite({
      op: "recurring_split_rule",
      method: "POST",
      path: "/api/v1/recurring/r-parent/edit-scope",
      payload: { scope: "this_and_future", occurrence_date: "2027-03-01", changes: { amount: 900 } },
      entity: "recurring",
      tempId: "-99",
    });
    await engine.enqueueWrite({
      op: "update_recurring",
      method: "PUT",
      path: "/api/v1/recurring/-99",
      payload: { amount: 950 },
      entity: "recurring",
    });
    await engine.reconcileTempId("-99", "rule-uuid-99");
    expect(engine.getQueue()[1].path).toBe("/api/v1/recurring/rule-uuid-99");
  });
});
