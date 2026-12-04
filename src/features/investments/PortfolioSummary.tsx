import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, Cell, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PerformanceValue } from "../../components/ui/PerformanceValue";
import { observedChange, performanceColors, performanceTone } from "../../lib/performance";
import { api } from "../../lib/api";
import { getApiErrorMessage } from "../../lib/api-error";
import { assetClasses } from "./asset-classes";

type Holding = {
  asset: { id: string; symbol: string };
  quote: { source: string; observedAt: string; stale: boolean; providerUnavailable: boolean } | null;
  currentValue: number | null;
  unrealizedResult: number | null;
  returnOnRemainingCostPercent: number | null;
};
type CurrencyTotal = {
  currency: string;
  remainingCost: number;
  invested: number;
  withdrawn: number;
  realizedResult: number;
  currentValue: number | null;
  unrealizedResult: number | null;
  unpricedPositions: number;
  returnOnRemainingCostPercent: number | null;
  classes: { class: number; remainingCost: number; currentValue: number | null }[];
  holdings: Holding[];
};

type HistoryPoint = { date: string; currency: string; remainingCost: number; currentValue: number | null;
  contributions?: number; redemptions?: number };
const axisNumber = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });
const shortDay = (date: string) => date.slice(5).split("-").reverse().join("/");

export function PortfolioSummary() {
  const portfolio = useQuery({
    queryKey: ["investments", "portfolio"],
    queryFn: async () => (await api.get<CurrencyTotal[]>("/investments/portfolio")).data,
  });

  const history = useQuery({
    queryKey: ["investments", "portfolio-history"],
    enabled: (portfolio.data?.length ?? 0) > 0,
    queryFn: async () => (await api.get<HistoryPoint[]>("/investments/portfolio/history")).data,
  });

  return <section className="space-y-3">
    <h2 className="text-xl font-semibold">Resumo da carteira</h2>
    <details className="text-sm text-slate-600"><summary className="cursor-pointer">Como ler os resultados</summary>
      <p>O capital na posição é o custo das unidades que você ainda mantém. O resultado realizado vem de vendas ou resgates. O resultado não realizado é a estimativa das posições abertas.</p>
      <p>O retorno sobre o custo da posição compara o resultado não realizado com o custo dessas unidades. A data e a disponibilidade da avaliação podem variar por ativo.</p>
    </details>
    {portfolio.isPending && <p role="status">Carregando carteira…</p>}
    {portfolio.error && <p role="alert">{getApiErrorMessage(portfolio.error, "Não foi possível carregar a carteira.")}</p>}
    {history.error && <p role="alert">{getApiErrorMessage(history.error, "Não foi possível carregar o histórico da carteira.")}</p>}
    {portfolio.data?.length === 0 && <p>Cadastre um ativo para começar.</p>}
    {portfolio.data?.map((total) => {
      const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: total.currency });
      const amount = (value: number | null) => value === null ? "Indisponível" : money.format(value);
      const points = history.data?.filter((point) => point.currency === total.currency);
      const complete = points?.filter((point) => point.currentValue !== null) ?? [];
      const changed = observedChange(complete[0]?.currentValue ?? undefined, complete.at(-1)?.currentValue ?? undefined, complete.length);
      const marked = total.classes.flatMap((group) => group.currentValue != null && group.currentValue > 0
        ? [{ label: assetClasses[group.class - 1], value: group.currentValue }] : []);
      const results = total.holdings.flatMap((holding) => holding.unrealizedResult !== null
        ? [{ label: holding.asset.symbol, result: holding.unrealizedResult }] : []);
      const flows = points?.filter((point) => (point.contributions ?? 0) > 0 || (point.redemptions ?? 0) > 0) ?? [];
      const priced = total.holdings.filter((holding) => (holding.currentValue ?? 0) > 0);
      return <article key={total.currency} className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="font-semibold">{total.currency}</h3>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {([
            ["Capital na posição", total.remainingCost], ["Aportes", total.invested],
            ["Resgates", total.withdrawn], ["Valor atual", total.currentValue],
            ["Resultado realizado", total.realizedResult], ["Resultado não realizado", total.unrealizedResult],
          ] as const).map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="font-semibold">{label.startsWith("Resultado") ? <PerformanceValue value={value} currency={total.currency} /> : amount(value)}</dd></div>)}
        </dl>
        {total.returnOnRemainingCostPercent !== null && <p>Retorno sobre o custo da posição <PerformanceValue value={total.returnOnRemainingCostPercent} /></p>}
        {!!total.unpricedPositions && <p className="text-amber-800">{total.unpricedPositions} posição(ões) sem cotação na moeda do ativo.</p>}
        {total.holdings.some((holding) => holding.quote?.providerUnavailable) &&
          <p className="text-amber-800">Uma fonte está indisponível. A carteira usa a última cotação recebida.</p>}
        {total.holdings.some((holding) => holding.quote?.stale) && <p className="text-amber-800">A carteira contém cotações desatualizadas.</p>}
        {priced.length > 0 && <div className="h-48" aria-label={`Distribuição dos ativos com cotação em ${total.currency}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart accessibilityLayer data={priced.map((holding) => ({ symbol: holding.asset.symbol, value: holding.currentValue }))}>
              <XAxis dataKey="symbol" /><YAxis width={65} tickFormatter={(value) => axisNumber.format(value)} /><Tooltip formatter={(value) => amount(Number(value))} />
              <Bar dataKey="value" name={`Valor em ${total.currency}`} fill={performanceColors.neutral} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>}
        <h4 className="font-medium">Distribuição por classe</h4>
        {marked.length > 0 && <div className="h-48 min-w-0" role="group" aria-label="Gráfico de distribuição por classe">
          <ResponsiveContainer><BarChart accessibilityLayer data={marked}>
            <XAxis dataKey="label" minTickGap={24} /><YAxis width={65} tickFormatter={(value) => axisNumber.format(value)} />
            <Tooltip formatter={(value) => amount(Number(value))} />
            <Bar dataKey="value" name="Valor por classe" fill={performanceColors.neutral} isAnimationActive={false} />
          </BarChart></ResponsiveContainer>
        </div>}
        <ul className="space-y-1 text-sm">
          {total.classes.map((group) => <li key={group.class}>
            {assetClasses[group.class - 1]} · Custo {amount(group.remainingCost)} · Valor {amount(group.currentValue)}
          </li>)}
        </ul>
        <h4 className="font-medium">Posições</h4>
        <ul className="space-y-2">
          {total.holdings.map((holding) => <li key={holding.asset.id} className="text-sm">
            {holding.asset.symbol} · {amount(holding.currentValue)}
            {holding.returnOnRemainingCostPercent !== null && <> · Retorno <PerformanceValue value={holding.returnOnRemainingCostPercent} /></>}
            {holding.unrealizedResult !== null && <> · Resultado não realizado <PerformanceValue value={holding.unrealizedResult} currency={total.currency} /></>}
            {holding.quote && ` · ${holding.quote.source} · ${new Date(holding.quote.observedAt).toLocaleString("pt-BR")}`}
          </li>)}
        </ul>
        {results.length > 0 && <div>
          <h4 className="font-medium">Resultado não realizado por ativo</h4>
          <div className="h-48 min-w-0" role="group" aria-label="Gráfico de resultados por ativo">
            <ResponsiveContainer><BarChart accessibilityLayer data={results}>
              <XAxis dataKey="label" /><YAxis width={65} tickFormatter={(value) => axisNumber.format(value)} />
              <Tooltip formatter={(value) => amount(Number(value))} /><ReferenceLine y={0} stroke={performanceColors.neutral} />
              <Bar name="Resultado" dataKey="result" isAnimationActive={false}>
                {results.map((item, index) => <Cell key={`${item.label}-${index}`} fill={performanceColors[performanceTone(item.result)]} />)}
              </Bar>
            </BarChart></ResponsiveContainer>
          </div>
        </div>}
        {flows.length > 0 && <div>
          <h4 className="font-medium">Aportes e resgates em 30 dias</h4>
          <div className="h-48 min-w-0" role="group" aria-label="Gráfico de aportes e resgates">
            <ResponsiveContainer><BarChart accessibilityLayer data={flows}>
              <XAxis dataKey="date" tickFormatter={shortDay} /><YAxis width={65} tickFormatter={(value) => axisNumber.format(value)} />
              <Tooltip labelFormatter={(date) => shortDay(String(date))} formatter={(value) => amount(Number(value))} /><Legend />
              <Bar dataKey="contributions" name="Aportes" fill="#2563eb" isAnimationActive={false} />
              <Bar dataKey="redemptions" name="Resgates" fill={performanceColors.neutral} isAnimationActive={false} />
            </BarChart></ResponsiveContainer>
          </div>
        </div>}
        {points && flows.length === 0 && <p className="text-sm text-slate-600">Sem aportes ou resgates nos últimos 30 dias.</p>}
        {!!points?.length && <div>
          <h4 className="font-medium">Evolução nos últimos 30 dias</h4>
          {complete.length < 2 && <p className="text-sm text-slate-600">O gráfico exibe o custo da posição. A série de valor ainda tem menos de duas datas com cotação completa.</p>}
          <div className="h-56 min-w-0" role="group" aria-label={`Evolução da carteira em ${total.currency}`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart accessibilityLayer data={points}>
                <XAxis dataKey="date" tickFormatter={(date: string) => date.slice(5).split("-").reverse().join("/")} />
                <YAxis width={65} tickFormatter={(value) => axisNumber.format(value)} /><Tooltip formatter={(value) => amount(Number(value))} /><Legend />
                <Line dataKey="remainingCost" name="Custo da posição" stroke="#475569" dot={false} />
                <Line dataKey="currentValue" name="Valor da posição" stroke={performanceColors[performanceTone(changed)]} dot={complete.length < 8} connectNulls={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>}
      </article>;
    })}
  </section>;
}
