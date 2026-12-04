import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { performanceColors, performanceTone } from "../../../lib/performance";
import { formatCurrency } from "../../../lib/formatters";
import { useLanguage } from "../../../lib/i18n/useLanguage";

type MonthlyOverviewChartProps = {
  totalIncome: number;
  totalExpense: number;
  finalBalance: number;
};

export function MonthlyOverviewChart({
  totalIncome,
  totalExpense,
  finalBalance,
}: MonthlyOverviewChartProps) {
  const { currency, locale, t } = useLanguage();

  const data = [
    {
      name: t.common.income,
      amount: totalIncome,
      fill: performanceColors.positive,
    },
    {
      name: t.common.expenses,
      amount: totalExpense,
      fill: performanceColors.negative,
    },
    {
      name: t.common.balance,
      amount: finalBalance,
      fill: performanceColors[performanceTone(finalBalance)],
    },
  ];

  return (
    <section className="min-w-0 rounded-lg border border-slate-200 bg-white p-3 sm:p-5">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-slate-950">
          {t.summaries.monthlyOverview}
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          {t.summaries.monthlyOverviewDescription}
        </p>
      </div>

      {data.every(({ amount }) => amount === 0) ? <p className="text-sm text-slate-600">
        {locale.startsWith("pt") ? "Não há movimentações neste período." : "There are no entries for this period."}
      </p> : <div className="h-56 min-w-0 sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} accessibilityLayer>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
            />

            <XAxis
              dataKey="name"
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />

            <YAxis
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) =>
                formatCurrency(Number(value), locale, currency)
              }
              width={62}
            />

            <Tooltip
              formatter={(value) =>
                formatCurrency(Number(value), locale, currency)
              }
              cursor={{ fill: "#f1f5f9" }}
            />

            <Bar
              dataKey="amount"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>}
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {data.map(({ name, amount }) => <li key={name}>{name} {formatCurrency(amount, locale, currency)}</li>)}
      </ul>
    </section>
  );
}
