import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { performanceTone } from "../../lib/performance";
import { useLanguage } from "../../lib/i18n/useLanguage";

const classes = {
  positive: "text-emerald-700",
  negative: "text-rose-700",
  neutral: "text-slate-600",
};

export function PerformanceValue({ value, currency }: { value: number | null | undefined; currency?: string }) {
  const { locale } = useLanguage();
  const pt = locale.startsWith("pt");
  if (value == null || !Number.isFinite(value)) return <span className={classes.neutral}>{pt ? "Indisponível" : "Unavailable"}</span>;

  const tone = performanceTone(value);
  const Icon = tone === "positive" ? ArrowUpRight : tone === "negative" ? ArrowDownRight : null;
  const formatter = new Intl.NumberFormat(locale, currency
    ? { style: "currency", currency, signDisplay: "exceptZero" }
    : { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: "exceptZero" });
  return <span className={`inline-flex items-center gap-0.5 tabular-nums ${classes[tone]}`}>
    {Icon && <Icon size={14} aria-hidden="true" className="shrink-0" />}
    <span className="sr-only">{tone === "positive" ? (pt ? "Positivo " : "Positive ") :
      tone === "negative" ? (pt ? "Negativo " : "Negative ") : ""}</span>
    {formatter.format(currency ? value : value / 100)}
  </span>;
}
