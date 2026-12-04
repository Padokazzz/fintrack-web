import { describe, expect, it } from "vitest";
import { formatChange, formatValue, marketBreadth, movement, orderQuotes, type Quote } from "./market-data";

function quote(symbol: string, changes: Partial<Quote> = {}): Quote {
  return {
    symbol, source: "brapi", unit: "BRL", value: 20, volume: null,
    observedAt: "2026-12-03T13:00:00Z", fetchedAt: "2026-12-03T13:00:00Z",
    stale: false, providerUnavailable: false,
    change24HoursPercent: null, change7DaysPercent: null, change30DaysPercent: null,
    ...changes,
  };
}

describe("market data", () => {
  it("ranks available changes for the selected period and places stale data last", () => {
    const a = quote("AAA", { change24HoursPercent: 5, change7DaysPercent: -4 });
    const b = quote("BBB", { change24HoursPercent: -1, change7DaysPercent: 2 });
    const stale = quote("ZZZ", { change7DaysPercent: 20, stale: true });
    expect(orderQuotes([a, b, stale], "rising", "7d").map((item) => item.symbol)).toEqual(["BBB", "AAA", "ZZZ"]);
    expect(orderQuotes([a, b, stale], "falling", "24h").map((item) => item.symbol)).toEqual(["BBB", "AAA", "ZZZ"]);
  });

  it("distinguishes zero, unavailable changes and provider failures", () => {
    expect(formatChange(0)).toBe("0%");
    expect(formatChange(null)).toBe("Indisponível");
    expect(movement(quote("AAA", { providerUnavailable: true, change24HoursPercent: 10 }), "24h")).toBeNull();
  });

  it("counts only comparable assets and keeps economic indicators out of the breadth", () => {
    const assets = [
      quote("UP", { change24HoursPercent: 2 }),
      quote("DOWN", { change24HoursPercent: -1 }),
      quote("FLAT", { change24HoursPercent: 0 }),
      quote("STALE", { change24HoursPercent: 4, stale: true }),
      quote("NO_HISTORY"),
      quote("IPCA-MENSAL", { category: "indicator", change24HoursPercent: 6 }),
    ];
    expect(marketBreadth(assets, "24h")).toEqual({ rising: 1, falling: 1, flat: 1, unavailable: 2 });
    expect(marketBreadth(assets, "7d")).toEqual({ rising: 0, falling: 0, flat: 0, unavailable: 5 });
  });

  it("orders by price within each currency and by volume within each source", () => {
    const cheaper = quote("AAA", { value: 15, volume: 100 });
    const expensive = quote("BBB", { value: 20, volume: 20 });
    const usd = quote("BTC", { source: "CoinCap", unit: "USD", value: 90000 });
    expect(orderQuotes([cheaper, expensive, usd], "price", "24h")).toEqual([expensive, cheaper, usd]);
    expect(orderQuotes([expensive, cheaper], "volume", "24h")).toEqual([cheaper, expensive]);
  });
});

it("formats Brazilian currency and percentage indicators with their own units", () => {
  expect(formatValue(53825.2650040893, "USD")).toMatch(/US\$\s53\.825,27/);
  expect(formatValue(0.000000123456, "USD")).toMatch(/US\$\s0,0000001235/);
  expect(movement(quote("AAA", { change90DaysPercent: -5, change365DaysPercent: 20 }), "90d")).toBe(-5);
  expect(formatValue(12.34, "BRL")).toMatch(/R\$\s12,34/);
  expect(formatValue(0.14, "PCT_AM")).toBe("0,14% no mês");
  expect(formatValue(null, "BRL")).toBe("Indisponível");
});
