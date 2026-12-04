import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { PendingTripInviteBanner } from "../PendingTripInviteBanner";
import { TransactionFormModal } from "../TransactionFormModal";
import { SyncStatusBar } from "../SyncStatusBar";
import { LIGHT_THEME } from "../../utils/theme";
import { getTranslations } from "../../utils/i18n";

jest.mock("@expo/vector-icons/Feather", () => {
  const React = require("react");
  return function MockFeather(props: { name: string }) {
    return React.createElement("span", { "data-icon": props.name });
  };
});

jest.mock("../CategoryIcon", () => ({
  CategoryIcon: () => null,
}));

jest.mock("../DatePickerField", () => ({
  DatePickerField: ({ value, onChangeText }: any) =>
    require("react").createElement("input", {
      "data-testid": "date-input",
      value,
      onChange: (e: any) => onChangeText(e.target.value),
    }),
}));

jest.mock("../BottomSheet", () => ({
  BottomSheet: ({ visible, children, footer }: any) =>
    visible
      ? require("react").createElement("div", null, children, footer)
      : null,
}));

describe("Phase 4 Trip UI Polish & Validation Matrix", () => {
  const t = getTranslations("en");

  it("PendingTripInviteBanner hides at count 0 and aggregates count > 0 with onPress", () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    const onPress = jest.fn();

    act(() => {
      root.render(
        React.createElement(PendingTripInviteBanner, {
          count: 0,
          theme: LIGHT_THEME,
          t,
          onPress,
        }),
      );
    });
    expect(container.textContent).toBe("");

    act(() => {
      root.render(
        React.createElement(PendingTripInviteBanner, {
          count: 3,
          theme: LIGHT_THEME,
          t,
          onPress,
        }),
      );
    });
    expect(container.textContent).toContain("3");
    const btn = container.querySelector("button");
    act(() => {
      btn?.click();
    });
    expect(onPress).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
  });

  it("TransactionFormModal in tripMode validates amount & submits valid trip payload with recorder paid_by default", async () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    const onSubmitTrip = jest.fn(async () => true);
    const onClose = jest.fn();

    act(() => {
      root.render(
        React.createElement(TransactionFormModal, {
          visible: true,
          editing: null,
          categories: [
            {
              id: "c1",
              name: "Food",
              type: "expense",
              icon: "utensils",
              color: "#FF0000",
            },
          ],
          baseCurrency: "THB",
          theme: LIGHT_THEME,
          t,
          onClose,
          tripMode: true,
          tripName: "Tokyo 2026",
          tripBaseCurrency: "THB",
          recorderUserId: "u1",
          tripMembers: [
            {
              id: "m1",
              trip_id: "trip-1",
              user_id: "u1",
              role: "owner",
              status: "accepted",
              invited_by_user_id: null,
              invited_email: "alice@test.com",
              display_name: "Alice",
              joined_at: null,
            },
            {
              id: "m2",
              trip_id: "trip-1",
              user_id: "u2",
              role: "member",
              status: "accepted",
              invited_by_user_id: "u1",
              invited_email: "bob@test.com",
              display_name: "Bob",
              joined_at: null,
            },
          ],
          onSubmitTrip,
        }),
      );
    });

    expect(container.textContent).toContain("Tokyo 2026");
    expect(container.textContent).toContain(t.tripFormContextNote);

    const findSaveBtn = () =>
      Array.from(container.querySelectorAll("button")).find(
        (b) => (b.textContent || "").trim() === t.save,
      );

    // 1. Empty amount -> shows validation error, does not submit
    await act(async () => {
      findSaveBtn()?.click();
      await Promise.resolve();
    });
    expect(container.textContent).toContain(t.errAmountPositive);
    expect(onSubmitTrip).not.toHaveBeenCalled();

    // 2. Enter valid amount and submit -> calls onSubmitTrip with paid_by_user_id = recorder ('u1')
    const amountInput = container.querySelector("input") as HTMLInputElement;
    act(() => {
      const nativeSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value",
      )?.set;
      nativeSetter?.call(amountInput, "250");
      amountInput.dispatchEvent(new Event("input", { bubbles: true }));
    });

    await act(async () => {
      findSaveBtn()?.click();
      await Promise.resolve();
    });

    expect(onSubmitTrip).toHaveBeenCalledWith(
      expect.objectContaining({
        paid_by_user_id: "u1",
        type: "expense",
        currency: "THB",
        original_amount: 250,
        exchange_rate: 1,
        base_amount: 250,
      }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
  });

  it("SyncStatusBar displays dropped trip op failure toast and allows dismissing it", () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    const dismissToast = jest.fn();

    act(() => {
      root.render(
        React.createElement(SyncStatusBar, {
          vm: {
            isOnline: true,
            pendingCount: 0,
            failedCount: 0,
            syncing: false,
            lastSyncedAt: null,
            toastMessage: "create_trip_transaction: forbidden",
            retrySync: jest.fn(async () => {}),
            dismissToast,
          },
          theme: LIGHT_THEME,
          t,
        }),
      );
    });

    expect(container.textContent).toContain(
      "create_trip_transaction: forbidden",
    );
    const dismissBtn = container.querySelector("button");
    act(() => {
      dismissBtn?.click();
    });
    expect(dismissToast).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
  });
});
