export type HistoricalPoint = {
  observedAt: string;
  value: number;
  volume?: number | null;
  marketCap?: number | null;
  gapBefore?: boolean;
};
export type TimelineKey = "value" | "volume" | "marketCap";
export type TimelinePoint = Record<TimelineKey, number | null> & { time: number };

export function historyTimeline(observations: HistoricalPoint[], granularity?: string | null) {
  const real = observations.map((point) => ({
    time: Date.parse(point.observedAt), value: point.value, gapBefore: point.gapBefore,
    volume: point.volume ?? null, marketCap: point.marketCap ?? null,
  })).filter((point) => Number.isFinite(point.time)).sort((a, b) => a.time - b.time);
  const intervals: Record<string, number> = { m15: 15, "15m": 15, h1: 60, "1h": 60, d1: 1440, "1d": 1440, monthly: 43200 };
  const minutes = granularity ? intervals[granularity] : undefined;
  const maximumGap = (minutes ? minutes * (minutes === 1440 ? 4 : 3) : 3 * 1440) * 60_000;
  const timings = real.map((point) => point.time);
  const typical = real.length > 300 ? (timings.at(-1)! - timings[0]) / (timings.length - 1) : 0;
  return real.flatMap((point, index): TimelinePoint[] => {
    const previous = real[index - 1];
    return previous && (point.gapBefore ?? point.time - previous.time > Math.max(maximumGap, typical * 2.5))
      ? [{ time: (previous.time + point.time) / 2, value: null, volume: null, marketCap: null }, point]
      : [point];
  });
}

export function historyAxis(times: number[], indicator: boolean) {
  const span = (times.at(-1) ?? 0) - (times[0] ?? 0);
  const intraday = !indicator && span < 2 * 86_400_000;
  const formatter = new Intl.DateTimeFormat("pt-BR", {
    timeZone: indicator ? "UTC" : "America/Sao_Paulo",
    ...(intraday ? { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }
      : span > 365 * 86_400_000 ? { month: "short", year: "numeric" } : { day: "2-digit", month: "2-digit" }),
  });
  const labels = new Set<string>();
  const ticks = times.filter((time) => {
    const label = formatter.format(time);
    if (labels.has(label)) return false;
    labels.add(label);
    return true;
  });
  const stride = Math.max(1, Math.ceil(ticks.length / (intraday ? 4 : 6)));
  return { ticks: ticks.filter((_, index) => index % stride === 0), axisTime: (value: number) => formatter.format(value) };
}
