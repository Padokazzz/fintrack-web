import { expect, it } from "vitest";
import { commonDateReturns, comparisonWindow } from "./comparison";
import { observedChange, performanceTone } from "../../lib/performance";

const point = (day: number, value: number, hour = 12) => ({
  observedAt: `2026-12-0${day}T${hour}:00:00Z`, value,
});

it("starts at a shared UTC date, uses the last point of each day and skips missing dates", () => {
  const first = [point(1, 8), point(2, 9, 10), point(2, 10), point(3, 11), point(4, 12)];
  const second = [point(2, 1000), point(4, 900)];
  const result = commonDateReturns([first, second]);
  expect(result.map(({ date }) => date)).toEqual(["2026-12-02", "2026-12-04"]);
  expect(result[0].returns).toEqual([0, 0]);
  expect(result[1].returns[0]).toBeCloseTo(20);
  expect(result[1].returns[1]).toBeCloseTo(-10);
});

it("refuses to fill gaps or normalize an invalid base", () => {
  expect(commonDateReturns([[point(1, 10), point(3, 11)], [point(2, 12), point(3, 0)]])).toEqual([]);
  expect(observedChange(0, 10, 2)).toBeNull();
  expect(observedChange(10, 10, 1)).toBeNull();
});

it("separates positive, negative, flat and unavailable changes", () => {
  expect(performanceTone(2)).toBe("positive");
  expect(performanceTone(-2)).toBe("negative");
  expect(performanceTone(0)).toBe("neutral");
  expect(performanceTone(null)).toBe("neutral");
});


it("uses the latest overlapping historical dates when the current window is empty", () => {
  const histories = [[point(1, 10), point(4, 15)], [point(1, 20), point(4, 10)]];
  const result = comparisonWindow(histories, 1, Date.parse("2026-12-05T00:00:00Z"));
  expect(result.historical).toBe(true);
  expect(result.points.map(({ date }) => date)).toEqual(["2026-12-01", "2026-12-04"]);
  expect(result.points[0].returns).toEqual([0, 0]);
  expect(result.points[1].returns).toEqual([50, -50]);
});
