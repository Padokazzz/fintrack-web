import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Bar, BarChart, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PerformanceValue } from "../../components/ui/PerformanceValue";
import { performanceColors } from "../../lib/performance";
import { api } from "../../lib/api";
import { getApiErrorMessage } from "../../lib/api-error";
import { Link } from "react-router-dom";

type MonthlySummary = { totalIncome: number; totalExpense: number; finalBalance: number };
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function monthInput(offset: number) {
  const now = new Date();
  const month = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  return `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
}

async function getSummary(period: string) {
  const [year, month] = period.split("-").map(Number);
  const response = await api.get<MonthlySummary>("/summaries/monthly", { params: { month, year } });
  return { period, ...response.data };
}

export function InsightsPage() {
  const [firstPeriod, setFirstPeriod] = useState(monthInput(-1));
  const [secondPeriod, setSecondPeriod] = useState(monthInput(0));
  const [initialPeriods] = useState([firstPeriod, secondPeriod]);
  const explicitComparison = useMutation({
    mutationFn: async ({ first, second }: { first: string; second: string }) => {
      const response = await api.post<MonthlySummary[]>("/gamification/monthly-comparison", {
        first: `${first}-01`, second: `${second}-01`,
      });
      return response.data.map((month, index) => ({ period: index === 0 ? first : second, ...month }));
    },
  });
  const disabled = !firstPeriod || !secondPeriod || firstPeriod === secondPeriod;
  const comparison = useQuery({
    queryKey: ["period-comparison", ...initialPeriods],
    queryFn: () => Promise.all(initialPeriods.map(getSummary)),
  });
  const result = explicitComparison.data ?? comparison.data;
  const resultMatches = result?.[0]?.period === firstPeriod && result?.[1]?.period === secondPeriod;
  const hasMovement = result?.some((month) => month.totalIncome !== 0 || month.totalExpense !== 0);

  return <section className="space-y-5">
    <h1 className="text-2xl font-semibold">Análises financeiras</h1>
    <p className="text-sm text-slate-600">Compare meses de receitas e despesas. Para exportar um período, abra <Link className="underline" to="/reports/monthly-summary">Relatórios</Link>.</p>
    <article className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="font-semibold">Comparar receitas e despesas</h2>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
        event.preventDefault();
        if (!disabled) explicitComparison.mutate({ first: firstPeriod, second: secondPeriod });
      }}>
        <label>Primeiro mês<input type="month" className="block rounded border border-slate-300 p-2"
          value={firstPeriod} onChange={(event) => setFirstPeriod(event.target.value)} required /></label>
        <label>Segundo mês<input type="month" className="block rounded border border-slate-300 p-2"
          value={secondPeriod} onChange={(event) => setSecondPeriod(event.target.value)} required /></label>
        <button type="submit" disabled={disabled || explicitComparison.isPending} className="rounded-md bg-emerald-700 px-4 py-2 text-white disabled:opacity-50">Comparar</button>
      </form>
      {(comparison.isPending || explicitComparison.isPending) && <p role="status">Carregando resumos…</p>}
      {(comparison.error || explicitComparison.error) && <p role="alert">{getApiErrorMessage(explicitComparison.error ?? comparison.error, "Não foi possível comparar os períodos.")}</p>}
      {result && !resultMatches && <p role="status" className="text-sm text-slate-600">Os resultados abaixo são dos meses anteriores. Selecione Comparar para atualizar.</p>}
      {result && !hasMovement && <p>Não há movimentações nesses períodos.</p>}
      {hasMovement && <>
        <div className="h-64" aria-label="Comparação de receitas e despesas">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={result} accessibilityLayer>
              <XAxis dataKey="period" /><YAxis width={88} tickFormatter={(value) => currency.format(Number(value))} /><Tooltip formatter={(value) => currency.format(Number(value))} /><Legend />
              <Bar name="Receitas" dataKey="totalIncome" fill={performanceColors.positive} />
              <Bar name="Despesas" dataKey="totalExpense" fill={performanceColors.negative} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <ul>{result?.map((month) => <li key={month.period}>{month.period} · Receitas {currency.format(month.totalIncome)} · Despesas {currency.format(month.totalExpense)} · Resultado <PerformanceValue value={month.finalBalance} currency="BRL" /></li>)}</ul>
      </>}
    </article>
    <Link to="/investments" className="text-sm font-medium text-emerald-700 underline">Consultar resultados da minha carteira</Link>
  </section>;
}
