import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../../lib/api";
import { performanceColors, performanceTone } from "../../lib/performance";
import { PerformanceValue } from "../../components/ui/PerformanceValue";
import { comparisonWindow } from "./comparison";
import { formatChange, type Quote } from "./market-data";
import { historyAxis, type HistoricalPoint } from "./history-axis";

type ComparisonAsset = Pick<Quote, "source" | "symbol" | "unit"> & { providerId?: string; name?: string | null };
const assetKey = (asset: ComparisonAsset) => [asset.source, asset.symbol, asset.providerId].join("/");
const historyKey = ["market-comparison-history"];
const patterns = [undefined, "8 4", "2 4"];

export function MarketComparison({ quotes }: { quotes: Quote[] }) {
  const client = useQueryClient();
  const [chosen, setSelection] = useState<ComparisonAsset[]>();
  const [open, setOpen] = useState(false);
  const [window, setWindow] = useState(30);
  const [search, setSearch] = useState("");
  const id = useId();
  const tracked: ComparisonAsset[] = quotes.filter(quote => quote.category !== "indicator" && (quote.source === "brapi" || quote.source === "CoinCap"));
  const preferred = ["BTC", "ETH"].flatMap(symbol => tracked.filter(quote => quote.source === "CoinCap" && quote.symbol === symbol).slice(0, 1));
  const selected = chosen ?? (preferred.length === 2 ? preferred : tracked.slice(0, 2));
  const catalog = useQuery({
    queryKey: ["market-comparison-catalog", search],
    enabled: open && search.length > 0,
    queryFn: async ({ signal }) => (await api.get<{ items: ComparisonAsset[] }>("/market/catalog", {
      params: { search, size: 10 }, signal,
    })).data.items,
  });
  const options = Array.from(new Map([...selected, ...(search ? catalog.data ?? [] : tracked)]
    .filter(asset => asset.source === "brapi" || asset.source === "CoinCap")
    .map(asset => [assetKey(asset), asset])).values());
  const queries = useQueries({
    queries: selected.map(asset => ({
      queryKey: [...historyKey, assetKey(asset)],
      enabled: open && selected.length >= 2,
      staleTime: 5 * 60_000,
      queryFn: async ({ signal }) => (await api.get<HistoricalPoint[]>("/market/comparison-history", {
        params: { source: asset.source, symbol: asset.symbol, providerId: asset.providerId }, signal,
      })).data,
    })),
  });
  const refresh = useMutation({
    mutationFn: async () => {
      const results = await Promise.allSettled(selected.map(asset => api.get<{ origin?: string; observationCount: number; providerHistoryUnavailable?: boolean }>("/market/series", {
        params: { source: asset.source, symbol: asset.symbol, providerId: asset.providerId, days: window },
      })));
      await client.invalidateQueries({ queryKey: historyKey });
      return results.filter(result => result.status === "fulfilled"
        && result.value.data.origin === "provider" && result.value.data.observationCount > 0
        && !result.value.data.providerHistoryUnavailable).length;
    },
  });
  const histories = queries.every((query) => query.isSuccess) ? queries.map((query) => query.data ?? []) : undefined;
  const comparison = histories && comparisonWindow(histories, window);
  const result = comparison?.points;
  const last = result?.at(-1);
  const chart = result?.map((point) => ({ ...point, time: Date.parse(point.date) })) ?? [];
  const axis = historyAxis(chart.map((point) => point.time), true);
  function toggle(asset: ComparisonAsset) {
    refresh.reset();
    const key = assetKey(asset);
    setSelection(selected.some(item => assetKey(item) === key)
      ? selected.filter(item => assetKey(item) !== key)
      : [...selected, asset]);
  }

  return <details onToggle={(event) => setOpen(event.currentTarget.open)} className="rounded-xl border border-slate-200 bg-white p-4">
    <summary className="min-h-10 cursor-pointer py-2 font-semibold">Comparar ativos</summary>
    <div className="space-y-4 pt-2">
      <p className="text-sm text-slate-600">Escolha dois ou três ativos. O comparativo usa o histórico público, disponível também em contas recém-criadas. A comparação começa em 0% na primeira data UTC com registros de todos. Cada retorno usa a moeda da própria cotação.</p>
      <label className="block text-sm font-medium" htmlFor={id}>Período da comparação</label>
      <select id={id} value={window} onChange={(event) => { refresh.reset(); setWindow(Number(event.target.value)); }} className="min-h-10 rounded-md border border-slate-300 bg-white px-3">
        <option value={7}>7 dias</option><option value={30}>30 dias</option><option value={90}>90 dias</option><option value={365}>1 ano</option>
      </select>
      <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
        event.preventDefault();
        setSearch(String(new FormData(event.currentTarget).get("search") ?? "").trim());
      }}>
        <label className="grid gap-1 text-sm font-medium">Buscar ativo no catálogo
          <input name="search" type="search" maxLength={80} className="min-h-10 rounded-md border border-slate-300 bg-white px-3" />
        </label>
        <button className="min-h-10 rounded-md border border-slate-300 px-3 text-sm">Buscar</button>
        {search && <button type="button" className="min-h-10 px-3 text-sm underline" onClick={() => setSearch("")}>Ver acompanhados</button>}
      </form>
      {catalog.isFetching && <p role="status" className="text-sm">Buscando ativos…</p>}
      {catalog.isError && <p role="alert" className="text-sm">Não foi possível consultar o catálogo.</p>}
      {search && !catalog.isFetching && catalog.data?.length === 0 && <p className="text-sm">Nenhum ativo encontrado.</p>}
      {options.length ? <fieldset className="flex flex-wrap gap-2"><legend className="sr-only">Ativos da comparação</legend>
        {options.map(asset => {
          const key = assetKey(asset);
          const checked = selected.some(item => assetKey(item) === key);
          return <label key={key} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm">
            <input type="checkbox" checked={checked} disabled={selected.length >= 3 && !checked} onChange={() => toggle(asset)} />
            {asset.symbol} · {asset.unit}{asset.providerId && asset.name ? ` · ${asset.name}` : ""}
          </label>;
        })}
      </fieldset> : <p className="text-sm text-slate-600">Aguardando cotações de ativos.</p>}
      {selected.length >= 2 && <button type="button" disabled={refresh.isPending}
        className="min-h-10 rounded-md border border-slate-300 px-3 text-sm disabled:opacity-60"
        onClick={() => refresh.mutate()}>{refresh.isPending ? "Consultando provedores…" : "Buscar histórico nas fontes"}</button>}
      {refresh.isSuccess && <p role="status" className="text-sm">
        {refresh.data === 0 ? "Nenhuma série do provedor estava disponível para esta janela. O histórico armazenado continua disponível."
          : `Histórico consultado para ${refresh.data} de ${selected.length} ativos. Confira a cobertura abaixo.`}
      </p>}
      {selected.length >= 2 && queries.some((query) => query.isPending) && <p role="status">Carregando séries para comparação…</p>}
      {queries.some((query) => query.isError) && <p role="alert" className="text-rose-700">Não foi possível carregar todas as séries.</p>}
      {result?.length === 0 && <p className="text-sm text-slate-600">O histórico público armazenado ainda não tem duas datas em comum para esses ativos. Experimente outra seleção.</p>}
      {!!result?.length && <div>
        <p className="text-sm text-slate-600">Base comum em <time dateTime={result[0].date}>{result[0].date.split("-").reverse().join("/")}</time> até {last?.date.split("-").reverse().join("/")} · {result.length} datas em comum</p>
        {comparison?.historical && <p className="text-sm text-amber-800">A janela recente tem poucos dados em comum. Exibindo as datas históricas em comum mais recentes.</p>}
        <div className="h-64 min-w-0 max-w-full overflow-x-clip" role="group" aria-label="Evolução percentual em datas comuns">
          <ResponsiveContainer>
            <LineChart data={chart} accessibilityLayer>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis type="number" scale="time" dataKey="time" domain={["dataMin", "dataMax"]} ticks={axis.ticks} tickFormatter={axis.axisTime} minTickGap={24} />
              <YAxis width={62} tickFormatter={formatChange} />
              <Tooltip formatter={(value) => formatChange(Number(value))} labelFormatter={(date) => new Date(Number(date)).toLocaleDateString("pt-BR", { timeZone: "UTC" })} />
              <Legend />
              {selected.map((quote, index) => <Line key={assetKey(quote)} dataKey={`returns[${index}]`} name={`${quote.symbol} · ${quote.unit}`}
                stroke={performanceColors[performanceTone(last?.returns[index])]} strokeDasharray={patterns[index]} strokeWidth={2}
                dot={result.length <= 8} connectNulls={false} isAnimationActive={false} />)}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {selected.map((quote, index) => <li key={assetKey(quote)}>{quote.symbol} <PerformanceValue value={last?.returns[index]} /></li>)}
        </ul>
      </div>}
    </div>
  </details>;
}
