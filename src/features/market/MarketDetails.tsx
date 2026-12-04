import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { MarketMetricCharts } from "./MarketMetricCharts";
import type { HistoricalPoint } from "./history-axis";
import { api } from "../../lib/api";
import { getApiErrorMessage } from "../../lib/api-error";
import { assetName, formatTime, formatValue, formatVolume, quoteDate, type Quote } from "./market-data";

const labels: Record<number, string> = {
  1: "24 horas", 7: "7 dias", 30: "30 dias", 90: "90 dias",
  365: "1 ano", 730: "2 anos", 1825: "5 anos", 3650: "10 anos",
};
type HistoryWindow = {
  days: number;
  granularity?: string | null;
  points: HistoricalPoint[];
  observationCount: number;
  firstObservedAt: string;
  lastObservedAt: string;
  low: number;
  high: number;
};

type Series = {
  points: HistoricalPoint[];
  observationCount: number;
  firstObservedAt: string | null;
  lastObservedAt: string | null;
  requestedFrom: string | null;
  low: number | null;
  high: number | null;
  origin?: "provider" | "tracking";
  granularity?: string | null;
  fetchedAt?: string | null;
  unit?: string | null;
  providerHistoryUnavailable?: boolean;
  coverageLimited?: boolean;
  windows?: HistoryWindow[];
  canExtendHistory?: boolean;
  historicalFallback?: boolean;
};

export function MarketDetails({ quote, onClose, providerId }: { quote: Omit<Quote, "value"> & { value: number | null }; onClose: () => void; providerId?: string }) {
  const [days, setDays] = useState<number | null>(null);
  const series = useQuery({
    queryKey: ["market-series", quote.source, quote.symbol, "coverage", ...(providerId ? [providerId] : [])],
    queryFn: async ({ signal }) => (await api.get<Series>("/market/series", {
      signal,
      params: { source: quote.source, symbol: quote.symbol, includeWindows: true, providerId },
    })).data,
    staleTime: 5 * 60_000,
    refetchInterval: (query) => query.state.data?.canExtendHistory ? 120_000 : false,
  });
  const data = series.data;
  const window = data?.windows?.find((option) => option.days === days);
  const displayed = window ?? data;
  const granularity = window?.granularity ?? data?.granularity;
  const options = [...(data?.windows ?? []).map((option) => ({
    days: option.days as number | null, label: labels[option.days] ?? `${option.days} dias`,
  })), { days: null, label: "Máximo histórico" }];
  const unit = data?.unit ?? quote.unit;
  const coverageFrom = displayed?.firstObservedAt;
  const latestPrice = providerId ? data?.points.at(-1)?.value ?? quote.value : quote.value;
  const coverageTo = displayed?.lastObservedAt;
  const dateLabel = (value: number | string) => quote.category === "indicator"
    ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "UTC" }).format(new Date(value))
    : formatTime(value);
  return <section aria-labelledby="market-detail-title" className="scroll-mt-4 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-sm text-slate-600">{quote.symbol} · {quote.source}</p>
        <h2 id="market-detail-title" className="text-2xl font-semibold">{assetName(quote)}</h2>
      </div>
      <button type="button" onClick={onClose} className="rounded-md border border-slate-300 px-3 py-2 text-sm">Voltar às cotações</button>
    </div>
    <div>
      <p className="text-sm text-slate-600">{quote.stale || quote.providerUnavailable ? "Último valor conhecido" : "Última cotação"}</p>
      <p className="text-3xl font-semibold tabular-nums">{formatValue(latestPrice, unit)}</p>
      {!providerId && <p className="mt-1 text-sm">Referência {quoteDate(quote)} · Consulta {formatTime(quote.fetchedAt)}</p>}
      {quote.providerUnavailable && <p className="text-sm text-amber-800">O provedor falhou na última atualização.</p>}
    </div>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Período do gráfico">
      {options.map((range) => <button type="button" key={range.label} aria-pressed={(window?.days ?? null) === range.days}
        onClick={() => setDays(range.days)} className={`rounded-full border px-3 py-1.5 text-sm ${(window?.days ?? null) === range.days ? "border-emerald-800 bg-emerald-800 text-white" : "border-slate-200"}`}>
        {range.label}
      </button>)}
    </div>
    {series.isPending && <p role="status">Carregando histórico…</p>}
    {series.error && <p role="alert">{getApiErrorMessage(series.error, "Não foi possível carregar o histórico.")}</p>}
    {displayed && <MarketMetricCharts quote={{ ...quote, unit }} observations={displayed.points}
      granularity={granularity} dateLabel={dateLabel} />}
    {data && coverageFrom && coverageTo && <p className="text-sm text-slate-600">
      {data?.origin === "provider" ? `Histórico de mercado · ${quote.source}` : "Histórico de acompanhamento · FinTrack"}. {displayed?.observationCount} observações disponíveis entre {dateLabel(coverageFrom)} e {dateLabel(coverageTo)}.
    </p>}
    {providerId && <p className="text-xs text-slate-600">Referência do último ponto {data?.lastObservedAt ? dateLabel(data.lastObservedAt) : "Indisponível"}</p>}
    {data?.fetchedAt && <p className="text-xs text-slate-600">Série consultada em {formatTime(data.fetchedAt)}{granularity ? ` · Intervalo ${{ m15: "15 minutos", "15m": "15 minutos", h1: "1 hora", "1h": "1 hora", d1: "diário", "1d": "diário", monthly: "mensal" }[granularity] ?? granularity}` : ""}</p>}
    {data?.historicalFallback && <p className="text-sm text-amber-800">Sem dados na janela recente. Exibindo o último período armazenado.</p>}
    {data?.coverageLimited && <p className="text-sm text-slate-600">A cobertura está parcial. Confira as datas disponíveis acima.</p>}
    {data?.providerHistoryUnavailable && <p className="text-sm text-slate-600">{data.origin === "provider" ? "Exibindo a última série externa armazenada." : "O provedor não retornou histórico para esta seleção. Quando disponível, o FinTrack exibe o histórico de acompanhamento."}</p>}
    <dl className="grid grid-cols-2 gap-4 border-t border-slate-200 pt-4 text-sm sm:grid-cols-4">
      {[
        ["Mínima observada", formatValue(displayed?.low, unit)],
        ["Máxima observada", formatValue(displayed?.high, unit)],
        [quote.source === "CoinCap" ? "Volume em 24h" : "Volume informado", formatVolume(quote)],
        ["Capitalização de mercado", formatValue(quote.marketCap, quote.unit)],
      ].map(([label, value]) => <div key={label}><dt className="text-slate-600">{label}</dt><dd className="font-semibold">{value}</dd></div>)}
    </dl>
  </section>;
}
