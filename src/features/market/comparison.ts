import type { HistoricalPoint } from "./history-axis";
import { observedChange } from "../../lib/performance";

export function commonDateReturns(histories: readonly (readonly HistoricalPoint[])[]) {
  if (histories.length < 2) return [];
  const dates = histories.map((history) => {
    const close = new Map<string, HistoricalPoint>();
    for (const point of history) {
      const time = Date.parse(point.observedAt);
      if (!Number.isFinite(time) || !Number.isFinite(point.value) || point.value <= 0) continue;
      const day = new Date(time).toISOString().slice(0, 10);
      const previous = close.get(day);
      if (!previous || time > Date.parse(previous.observedAt)) close.set(day, point);
    }
    return close;
  });
  const common = [...dates[0].keys()].filter((day) => dates.every((series) => series.has(day))).sort();
  if (common.length < 2) return [];

  return common.map((day) => ({
    date: day,
    returns: dates.map((series) => observedChange(series.get(common[0])?.value, series.get(day)?.value, common.length)),
  }));
}

export function comparisonWindow(histories: readonly (readonly HistoricalPoint[])[], days: number, now = Date.now()) {
  const dayMs = 86_400_000;
  const recent = histories.map((history) => history.filter((point) => Date.parse(point.observedAt) >= now - days * dayMs));
  const points = commonDateReturns(recent);
  if (points.length > 0) return { points, historical: false };

  const common = commonDateReturns(histories);
  const last = common.at(-1);
  if (!last) return { points: [], historical: false };

  const windowStart = Date.parse(last.date) - days * dayMs;
  const previous = Date.parse(common[common.length - 2].date);
  const cutoff = Math.min(windowStart, previous);
  const historical = histories.map((history) => history.filter((point) => Date.parse(point.observedAt) >= cutoff));
  return { points: commonDateReturns(historical), historical: true };
}
