import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useTripOwnership } from "../useTripOwnership";
import { tripService } from "../../services/tripService";
import type { Trip } from "../../types/trip";

jest.mock("../../services/tripService", () => ({
  tripService: {
    transferOwnership: jest.fn(),
    leaveTrip: jest.fn(),
    endTrip: jest.fn(),
  },
}));

const mockedTripSvc = tripService as jest.Mocked<typeof tripService>;

function mountHook<T>(useHook: () => T): {
  current: () => T;
  unmount: () => void;
} {
  let latest: T;
  const container = document.createElement("div");
  document.body.appendChild(container);
  let root: Root;

  function Harness() {
    latest = useHook();
    return null;
  }

  act(() => {
    root = createRoot(container);
    root.render(React.createElement(Harness));
  });

  return {
    current: () => latest,
    unmount: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
}

const baseTrip: Trip = {
  id: "trip-1",
  owner_user_id: "u1",
  name: "Kyoto",
  start_date: "2026-04-01",
  end_date: "2026-04-10",
  base_currency: "JPY",
  budget_amount: null,
  is_active: true,
};

describe("useTripOwnership", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("transfers ownership and invokes onMutated on success", async () => {
    const updated: Trip = {
      ...baseTrip,
      owner_user_id: "u2",
      transferred_from_user_id: "u1",
    };
    mockedTripSvc.transferOwnership.mockResolvedValue(updated);
    const onMutated = jest.fn();
    const harness = mountHook(() => useTripOwnership("trip-1", onMutated));

    let res: Trip | null = null;
    await act(async () => {
      res = await harness.current().transferOwnership("u2");
    });

    expect(mockedTripSvc.transferOwnership).toHaveBeenCalledWith("trip-1", "u2");
    expect(res).toEqual(updated);
    expect(onMutated).toHaveBeenCalledTimes(1);
    expect(harness.current().error).toBeNull();
    expect(harness.current().confirming).toBeNull();
    harness.unmount();
  });

  it("leaves trip and ends trip on happy paths", async () => {
    mockedTripSvc.leaveTrip.mockResolvedValue(undefined);
    const ended: Trip = {
      ...baseTrip,
      ended_at: "2026-04-05T00:00:00Z",
      is_ended: true,
      can_add_transactions: false,
    };
    mockedTripSvc.endTrip.mockResolvedValue(ended);
    const onMutated = jest.fn();
    const harness = mountHook(() => useTripOwnership("trip-1", onMutated));

    let left = false;
    await act(async () => {
      left = await harness.current().leaveTrip();
    });
    expect(left).toBe(true);
    expect(mockedTripSvc.leaveTrip).toHaveBeenCalledWith("trip-1");

    let endedRes: Trip | null = null;
    await act(async () => {
      endedRes = await harness.current().endTrip();
    });
    expect(endedRes).toEqual(ended);
    expect(mockedTripSvc.endTrip).toHaveBeenCalledWith("trip-1");
    expect(onMutated).toHaveBeenCalledTimes(2);
    harness.unmount();
  });

  it("captures 403 and 409 API errors and clears error state", async () => {
    mockedTripSvc.transferOwnership.mockRejectedValue(
      new Error("HTTP 403: forbidden"),
    );
    mockedTripSvc.leaveTrip.mockRejectedValue(
      new Error("HTTP 409: transfer ownership first"),
    );
    mockedTripSvc.endTrip.mockRejectedValue(
      new Error("HTTP 403: only trip owner can end"),
    );
    const onMutated = jest.fn();
    const harness = mountHook(() => useTripOwnership("trip-1", onMutated));

    await act(async () => {
      const res = await harness.current().transferOwnership("u2");
      expect(res).toBeNull();
    });
    expect(harness.current().error).toContain("403");
    expect(harness.current().busy).toBe(false);

    act(() => harness.current().clearError());
    expect(harness.current().error).toBeNull();

    await act(async () => {
      const ok = await harness.current().leaveTrip();
      expect(ok).toBe(false);
    });
    expect(harness.current().error).toContain("transfer ownership first");

    await act(async () => {
      const res = await harness.current().endTrip();
      expect(res).toBeNull();
    });
    expect(harness.current().error).toContain("403");
    expect(onMutated).not.toHaveBeenCalled();
    harness.unmount();
  });
});
