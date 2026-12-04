export const performanceColors = {
  positive: "var(--finance-positive, #047857)",
  negative: "var(--finance-negative, #be123c)",
  neutral: "var(--finance-neutral, #64748b)",
} as const;

export function performanceTone(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value) || value === 0) return "neutral";
  return value > 0 ? "positive" : "negative";
}

export function observedChange(first: number | undefined, last: number | undefined, count: number) {
  if (count < 2 || first == null || last == null || first <= 0 || !Number.isFinite(last)) return null;
  return (last / first - 1) * 100;
}
