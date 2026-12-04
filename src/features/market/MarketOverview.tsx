import { ArrowDownRight, ArrowUpRight, ChevronRight, Minus } from "lucide-react";
import { assetName, formatValue, marketBreadth, marketPeriods, quoteDate, quoteKey, type MarketPeriod, type Quote } from "./market-data";

const number = new Intl.NumberFormat("pt-BR");

export function MarketOverview({ quotes, period, onPeriod, onIndicator, onMovement }: {
  quotes: Quote[];
  period: MarketPeriod;
  onPeriod: (period: MarketPeriod) => void;
  onIndicator: (quote: Quote) => void;
  onMovement: (direction: "rising" | "falling") => void;
}) {
  const indicators = quotes.filter((quote) => quote.category === "indicator");
  const breadth = marketBreadth(quotes, period);
  const comparable = breadth.rising + breadth.falling + breadth.flat;
  const total = comparable + breadth.unavailable;
  const segments = [
    { id: "rising", label: "Em alta", count: breadth.rising, fill: "bg-emerald-600", icon: ArrowUpRight, text: "text-emerald-800" },
    { id: "falling", label: "Em queda", count: breadth.falling, fill: "bg-rose-600", icon: ArrowDownRight, text: "text-rose-800" },
    { id: "flat", label: "Estáveis", count: breadth.flat, fill: "bg-slate-500", icon: Minus, text: "text-slate-700" },
  ] as const;

  return <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <section aria-labelledby="economy-title" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <h2 id="economy-title" className="text-lg font-semibold">Indicadores econômicos</h2>
      {indicators.length === 0 && <p className="text-sm text-slate-600">Aguardando a sincronização do Banco Central.</p>}
      <ul className="divide-y divide-slate-200">
        {indicators.map((quote) => <li key={quoteKey(quote)}>
          <button type="button" onClick={() => onIndicator(quote)}
            className="flex w-full items-center justify-between gap-3 rounded-md py-2.5 text-left hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-700">
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{assetName(quote)}</span>
              <span className="block text-xs text-slate-600">
                {quote.stale || quote.providerUnavailable ? "Último dado conhecido · " : ""}
                {quoteDate(quote)}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="text-base font-semibold tabular-nums">{formatValue(quote.value, quote.unit)}</span>
              <ChevronRight size={16} className="text-slate-500" aria-hidden="true" />
            </span>
          </button>
        </li>)}
      </ul>
      {indicators.length > 0 && <p className="text-xs text-slate-600">Fonte Banco Central do Brasil · SGS</p>}
    </section>
    <section aria-labelledby="market-breadth-title" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="market-breadth-title" className="text-lg font-semibold">Movimento dos ativos</h2>
        <div role="group" aria-label="Período dos indicadores" className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
          {marketPeriods.map(({ id, label }) => <button key={id} type="button" aria-pressed={id === period}
            onClick={() => onPeriod(id)} className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-slate-700 aria-pressed:bg-emerald-800 aria-pressed:text-white">
            {label}
          </button>)}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {segments.map(({ id, label, count, icon: Icon, text }) => {
          const body = <><Icon size={16} aria-hidden="true" /><span className="text-lg font-semibold tabular-nums">{number.format(count)}</span><span className="text-xs">{label}</span></>;
          const style = `flex min-w-0 flex-col items-start rounded-lg bg-slate-50 p-2 sm:p-3 ${text}`;
          return id === "flat" ? <div className={style} key={id}>{body}</div> :
            <button key={id} type="button" disabled={!count} aria-label={`Ver ${number.format(count)} ativos ${label.toLocaleLowerCase("pt-BR")}`}
              onClick={() => onMovement(id)} className={`${style} text-left enabled:hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-700`}>{body}</button>;
        })}
      </div>
      {comparable > 0 && <div className="flex h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
        {segments.filter(({ count }) => count > 0).map(({ id, count, fill }) => <div key={id} className={fill}
          style={{ width: `${count / comparable * 100}%` }} />)}
      </div>}
      <p className="text-sm text-slate-600">
        {total === 0 ? "Nenhuma cotação sincronizada." : comparable === 0
          ? `Ainda sem variações comparáveis entre os ${number.format(total)} ativos com cotação no cache.`
          : `${number.format(comparable)} de ${number.format(total)} ativos cotados têm variação comparável neste período.`}
      </p>
      {comparable > 0 && breadth.unavailable > 0 && <p className="text-xs text-slate-600">
        {number.format(breadth.unavailable)} com histórico insuficiente ou cotação desatualizada.
      </p>}
    </section>
  </div>;
}
