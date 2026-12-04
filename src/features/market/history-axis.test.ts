import { expect, it } from "vitest";
import { historyAxis, historyTimeline } from "./history-axis";

it("labels intraday observations by hour even when the requested range contains only one day of data", () => {
  const times = ["2026-12-03T12:00:00Z", "2026-12-03T13:00:00Z", "2026-12-03T14:00:00Z"].map(Date.parse);
  const axis = historyAxis(times, false);
  expect(axis.ticks.map(axis.axisTime)).toHaveLength(3);
  expect(new Set(axis.ticks.map(axis.axisTime)).size).toBe(3);
  expect(axis.axisTime(times[0])).toContain("09:00");
});

it("marks sizeable gaps without inventing prices and keeps normal intervals connected", () => {
  const points = ["2026-12-01T12:00:00Z", "2026-12-01T13:00:00Z", "2026-12-02T12:00:00Z"]
    .map((observedAt, index) => ({ observedAt, value: index + 1 }));
  expect(historyTimeline(points, "h1").map((point) => point.value)).toEqual([1, 2, null, 3]);
});
