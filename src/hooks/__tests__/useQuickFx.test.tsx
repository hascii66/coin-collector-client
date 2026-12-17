import React, { act } from "react";
import { createRoot } from "react-dom/client";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ApiHttpError } from "../../services/apiClient";
import { fxService, STATIC_FX_CURRENCIES } from "../../services/fxService";
import { getTranslations } from "../../utils/i18n";
import {
  QUICK_FX_LAST_PAIR_KEY,
  useQuickFx,
  type QuickFxViewModel,
  type UseQuickFxOptions,
} from "../useQuickFx";

function mountHook(
  baseCurrency = "THB",
  options: UseQuickFxOptions = {},
) {
  const t = getTranslations("en");
  let latest!: QuickFxViewModel;

  function Harness(props: { base: string; opts: UseQuickFxOptions }) {
    latest = useQuickFx(props.base, t, props.opts);
    return null;
  }

  const container = document.createElement("div");
  const root = createRoot(container);
  act(() => {
    root.render(
      React.createElement(Harness, { base: baseCurrency, opts: options }),
    );
  });

  return {
    get: () => latest,
    t,
    rerender: (nextBase = baseCurrency, nextOpts = options) => {
      act(() => {
        root.render(
          React.createElement(Harness, { base: nextBase, opts: nextOpts }),
        );
      });
    },
    unmount: () => act(() => root.unmount()),
  };
}

describe("useQuickFx", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    window.localStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("debounces conversions by 300ms and converts pair cleanly", async () => {
    jest
      .spyOn(fxService, "listCurrencies")
      .mockResolvedValue(STATIC_FX_CURRENCIES);
    const convertSpy = jest.spyOn(fxService, "convert").mockResolvedValue({
      from: "THB",
      to: "USD",
      amount: 2500,
      rate: 0.0285,
      converted: 71.25,
      rate_date: "2026-01-15",
      source: "frankfurter.app",
    });

    const h = mountHook("THB", { online: true, debounceMs: 300 });
    act(() => {
      h.get().open();
      h.get().setAmountText("2000");
      h.get().setAmountText("2500");
    });

    expect(convertSpy).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(300);
      await Promise.resolve();
    });

    expect(convertSpy).toHaveBeenCalledTimes(1);
    expect(convertSpy).toHaveBeenCalledWith("THB", "USD", 2500);
    expect(h.get().result?.converted).toBe(71.25);
    expect(h.get().rateDate).toBe("2026-01-15");
    expect(h.get().source).toBe("frankfurter.app");
    h.unmount();
  });

  it("swaps currencies, persists cc_quick_fx_last_v1, and applies base shortcut", async () => {
    jest
      .spyOn(fxService, "listCurrencies")
      .mockResolvedValue(STATIC_FX_CURRENCIES);
    const setItemSpy = jest.spyOn(AsyncStorage, "setItem");

    const h = mountHook("THB", { online: true });
    act(() => {
      h.get().setFromCurrency("JPY");
      h.get().setToCurrency("USD");
    });
    expect(h.get().fromCurrency).toBe("JPY");
    expect(h.get().toCurrency).toBe("USD");
    expect(setItemSpy).toHaveBeenCalledWith(
      QUICK_FX_LAST_PAIR_KEY,
      JSON.stringify({ from: "JPY", to: "USD" }),
    );

    act(() => {
      h.get().swapCurrencies();
    });
    expect(h.get().fromCurrency).toBe("USD");
    expect(h.get().toCurrency).toBe("JPY");

    act(() => {
      h.get().useBaseCurrency();
    });
    expect(h.get().toCurrency).toBe("THB");
    expect(h.get().fromCurrency).toBe("USD");

    act(() => {
      h.get().setFromCurrency("THB");
      h.get().setToCurrency("EUR");
    });
    act(() => {
      h.get().useBaseCurrency();
    });
    expect(h.get().fromCurrency).toBe("EUR");
    expect(h.get().toCurrency).toBe("THB");
    h.unmount();
  });

  it("uses offline cached conversion with stale flag and surfaces error when uncached", async () => {
    jest
      .spyOn(fxService, "listCurrencies")
      .mockResolvedValue(STATIC_FX_CURRENCIES);
    jest.spyOn(fxService, "getCachedConversion").mockResolvedValue({
      from: "THB",
      to: "USD",
      amount: 1000,
      rate: 0.029,
      converted: 29,
      rate_date: "2026-01-10",
      source: "frankfurter.app",
      stale: true,
    });

    const h = mountHook("THB", { online: false, debounceMs: 50 });
    act(() => {
      h.get().open();
    });
    await act(async () => {
      jest.advanceTimersByTime(60);
      await Promise.resolve();
    });

    expect(h.get().stale).toBe(true);
    expect(h.get().rateDate).toBe("2026-01-10");
    expect(h.get().error).toBeNull();

    jest.spyOn(fxService, "getCachedConversion").mockResolvedValue(null);
    act(() => {
      h.get().setAmountText("500");
    });
    await act(async () => {
      jest.advanceTimersByTime(60);
      await Promise.resolve();
    });

    expect(h.get().result).toBeNull();
    expect(h.get().error).toBe(h.t.rateUnavailableRetry);
    h.unmount();
  });

  it("maps 400 unsupported currency and 503 unavailable errors accurately", async () => {
    jest
      .spyOn(fxService, "listCurrencies")
      .mockResolvedValue(STATIC_FX_CURRENCIES);
    jest
      .spyOn(fxService, "convert")
      .mockRejectedValueOnce(new ApiHttpError(400, "unsupported"))
      .mockRejectedValueOnce(new ApiHttpError(503, "unavailable"));
    jest.spyOn(fxService, "getCachedConversion").mockResolvedValue(null);

    const h = mountHook("THB", { online: true, debounceMs: 50 });
    act(() => {
      h.get().open();
    });
    await act(async () => {
      jest.advanceTimersByTime(60);
      await Promise.resolve();
    });
    expect(h.get().error).toBe(h.t.currencyNotSupported);

    act(() => {
      h.get().setAmountText("2000");
    });
    await act(async () => {
      jest.advanceTimersByTime(60);
      await Promise.resolve();
    });
    expect(h.get().error).toBe(h.t.rateUnavailableRetry);
    h.unmount();
  });

  it("supports openWithPrefill and Cmd/Ctrl+K keyboard shortcut when enabled", () => {
    jest
      .spyOn(fxService, "listCurrencies")
      .mockResolvedValue(STATIC_FX_CURRENCIES);

    const h = mountHook("THB", { online: true, shortcutEnabled: true });
    expect(h.get().visible).toBe(false);

    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "k", ctrlKey: true }),
      );
    });
    expect(h.get().visible).toBe(true);

    act(() => {
      h.get().close();
    });
    expect(h.get().visible).toBe(false);

    act(() => {
      h.get().openWithPrefill("JPY", "THB", 10000);
    });
    expect(h.get().visible).toBe(true);
    expect(h.get().fromCurrency).toBe("JPY");
    expect(h.get().toCurrency).toBe("THB");
    expect(h.get().amountText).toBe("10000");
    h.unmount();
  });
});
