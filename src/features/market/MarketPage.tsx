import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Search, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../../lib/api";
import { getApiErrorMessage } from "../../lib/api-error";
import { InvestmentNavigation } from "./InvestmentNavigation";
import { PerformanceValue } from "../../components/ui/PerformanceValue";
import { MarketComparison } from "./MarketComparison";
import { MarketCatalog } from "./MarketCatalog";
import { MarketDetails } from "./MarketDetails";
import { MarketOverview } from "./MarketOverview";
import {
  assetName, categories, formatTime, formatValue, formatVolume,
  marketPeriods, movement, orderQuotes, quoteDate, quoteKey, type MarketPeriod, type MarketSort, type Quote,
} from "./market-data";

const modes = [
  { id: "all", label: "Todos" }, { id: "rising", label: "Em alta" },
  { id: "falling", label: "Em queda" }, { id: "favorite", label: "Acompanhados" },
] as const;

const sorts: { id: MarketSort; label: string }[] = [
  { id: "rising", label: "Maior valorização" }, { id: "falling", label: "Maior desvalorização" },
  { id: "volume", label: "Maior volume por fonte" }, { id: "name", label: "Nome" },
  { id: "price", label: "Maior preço por moeda" },
];

const refreshOptions = { refetchInterval: 60_000, staleTime: 30_000 };

function QuoteLogo({ quote }: { quote: Quote }) {
  const [failedUrl, setFailedUrl] = useState<string>();
  return <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700" aria-hidden="true">
    {quote.logoUrl && failedUrl !== quote.logoUrl
      ? <img src={quote.logoUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailedUrl(quote.logoUrl ?? undefined)} className="size-7 rounded object-contain" />
      : quote.symbol.slice(0, 3)}
  </div>;
}

export function MarketPage() {
  const client = useQueryClient();
  const details = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLElement>(null);
  const [params, setParams] = useSearchParams();
  const catalogOpen = params.get("visao") === "catalogo";
  const search = params.get("busca") ?? "";
  const category = params.get("classe") ?? "";
  const mode = modes.find((item) => item.id === params.get("lista"))?.id ?? "all";
  const period = marketPeriods.find((item) => item.id === params.get("periodo"))?.id ?? "24h";
  const sort = sorts.find((item) => item.id === params.get("ordem"))?.id ?? "name";
  const returnedFromDetails = useRef(false);

  function updateFilters(changes: Record<string, string>) {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      return next;
    }, { replace: true });
  }
  const setSearch = (value: string) => updateFilters({ busca: value });
  const setCategory = (value: string) => updateFilters({ classe: value });
  const setPeriod = (value: MarketPeriod) => updateFilters({ periodo: value });
  const setSort = (value: MarketSort) => updateFilters({ ordem: value });
  const setCatalogOpen = (value: boolean) => updateFilters({ visao: value ? "catalogo" : "", ativo: "", fonte: "" });

  const quotes = useQuery({
    queryKey: ["market"],
    queryFn: async () => (await api.get<Quote[]>("/market")).data,
    ...refreshOptions,
  });
  const variations = useQuery({
    queryKey: ["market-variations", period],
    queryFn: async () => (await api.get<Quote[]>("/market", { params: { days: { "24h": 1, "7d": 7, "30d": 30, "90d": 90, "1y": 365 }[period] } })).data,
    enabled: Boolean(quotes.data?.length) && !catalogOpen,
    ...refreshOptions,
  });
  const favorites = useQuery({
    queryKey: ["market-favorites"],
    queryFn: async () => (await api.get<Pick<Quote, "source" | "symbol">[]>("/market/favorites")).data,
  });
  const updateFavorite = useMutation({
    mutationFn: ({ quote, remove }: { quote: Quote; remove: boolean }) => api.request({
      method: remove ? "delete" : "put", url: "/market/favorites",
      params: { source: quote.source, symbol: quote.symbol },
    }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["market-favorites"] }),
  });

  const byQuote = new Map(variations.data?.map((quote) => [quoteKey(quote), quote]));
  const all = (quotes.data ?? []).map((quote) => {
    const enriched = byQuote.get(quoteKey(quote));
    return enriched?.observedAt === quote.observedAt && !quote.stale && !quote.providerUnavailable ? enriched : quote;
  });
  const followed = new Set(favorites.data?.map(quoteKey));
  const nameSearch = search.trim().toLocaleLowerCase("pt-BR");
  const matches = all.filter((quote) => (!category || quote.category === category)
    && [quote.symbol, assetName(quote)].some((value) => value.toLocaleLowerCase("pt-BR").includes(nameSearch)));
  const rising = matches.filter((quote) => (movement(quote, period) ?? 0) > 0);
  const falling = matches.filter((quote) => (movement(quote, period) ?? 0) < 0);
  const selected = all.find((quote) => quote.source === params.get("fonte") && quote.symbol === params.get("ativo"));
  const latest = all.reduce<number | null>((result, quote) => Math.max(result ?? 0, Date.parse(quote.fetchedAt)), null);
  const crypto = orderQuotes(all.filter((quote) => quote.category === "crypto"), "rising", period)
    .sort((first, second) => Number(first.stale || first.providerUnavailable) - Number(second.stale || second.providerUnavailable))
    .slice(0, 3);
  const visible = orderQuotes(mode === "rising" ? rising : mode === "falling" ? falling :
    mode === "favorite" ? matches.filter((quote) => followed.has(quoteKey(quote))) : matches, sort, period);
  const periodLabel = marketPeriods.find((item) => item.id === period)?.label;

  const selectedKey = selected ? quoteKey(selected) : null;
  useEffect(() => {
    if (selectedKey) {
      returnedFromDetails.current = true;
      details.current?.focus();
    } else if (returnedFromDetails.current) {
      returnedFromDetails.current = false;
      list.current?.focus();
    }
  }, [selectedKey]);

  function openDetails(quote: Quote) {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set("fonte", quote.source);
      next.set("ativo", quote.symbol);
      return next;
    });
  }

  function selectMode(value: typeof mode) {
    updateFilters({ lista: value, ...(value === "rising" || value === "falling" ? { ordem: value } : {}) });
  }

  function openMovement(direction: "rising" | "falling") {
    updateFilters({ busca: "", classe: "", lista: direction, ordem: direction });
    list.current?.focus();
  }

  return <section className="space-y-6">
    <InvestmentNavigation />
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Mercado</h1>
        <p className="mt-1 text-sm text-slate-600">{latest == null ? "Acompanhe ativos e indicadores." : `Última consulta registrada ${formatTime(latest)}`}</p>
      </div>
      <button type="button" disabled={quotes.isFetching} onClick={() => void quotes.refetch()} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold disabled:opacity-60">
        {quotes.isFetching ? "Consultando cache…" : "Atualizar dados exibidos"}
      </button>
    </header>
    <div className="flex gap-2" role="group" aria-label="Visão de mercado">
      <button type="button" aria-pressed={!catalogOpen} onClick={() => setCatalogOpen(false)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold aria-pressed:bg-emerald-100">Cotações</button>
      <button type="button" aria-pressed={catalogOpen} onClick={() => setCatalogOpen(true)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold aria-pressed:bg-emerald-100">Catálogo</button>
    </div>
    {catalogOpen ? <MarketCatalog /> : <>
    {quotes.error && <p role="alert">{getApiErrorMessage(quotes.error, "Não foi possível carregar o mercado.")}</p>}
    {quotes.isPending && <p role="status">Carregando dados de mercado…</p>}
    <div ref={details} tabIndex={-1} className="scroll-mt-4 outline-none">
      {selected && <MarketDetails key={quoteKey(selected)} quote={selected} onClose={() => updateFilters({ ativo: "", fonte: "" })} />}
      {!selected && params.has("ativo") && quotes.isSuccess && <p role="status">Ativo indisponível no cache local.</p>}
    </div>
    <div hidden={!!selected} className="space-y-5">
    {quotes.data && <MarketOverview quotes={all} period={period} onPeriod={setPeriod}
      onIndicator={openDetails} onMovement={openMovement} />}
    {quotes.data && <section aria-label="Destaques do período" className="grid gap-3 sm:grid-cols-2">
      {([{ title: "Maiores altas", direction: "rising" }, { title: "Maiores quedas", direction: "falling" }] as const).map(({ title, direction }) => {
        const movers = orderQuotes(all.filter((quote) => direction === "rising" ?
          (movement(quote, period) ?? 0) > 0 : (movement(quote, period) ?? 0) < 0), direction, period).slice(0, 3);
        return <article key={direction} className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="font-semibold">{title} · {periodLabel}</h2>
          {movers.length === 0 ? <p className="mt-2 text-sm text-slate-600">Sem variações comparáveis para esta lista.</p> :
            <ul className="divide-y divide-slate-200">{movers.map((quote) => <li key={quoteKey(quote)}>
              <button type="button" onClick={() => openDetails(quote)} className="flex min-h-12 w-full items-center gap-2 text-left">
                <QuoteLogo quote={quote} /><span className="min-w-0 flex-1 truncate text-sm font-medium">{assetName(quote)} · {quote.symbol}</span>
                <span className="shrink-0 text-right text-sm"><PerformanceValue value={movement(quote, period)} />
                  <span className="block text-xs text-slate-600">{formatValue(quote.value, quote.unit)}</span></span>
              </button>
            </li>)}</ul>}
        </article>;
      })}
    </section>}
    {crypto.length > 0 && <section className="space-y-3">
      <h2 className="text-lg font-semibold">Criptomoedas em destaque</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {crypto.map((quote) => <li key={quoteKey(quote)}>
          <button type="button" onClick={() => openDetails(quote)} className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-emerald-600">
            <QuoteLogo quote={quote} />
            <span><span className="block font-semibold">{assetName(quote)}</span>
              <span className="block text-xs text-slate-600">{formatValue(quote.value, quote.unit)} · {periodLabel}</span>
              {quote.stale || quote.providerUnavailable
                ? <span className="block text-xs text-amber-800">Último valor · {quoteDate(quote)}</span>
                : <span className="text-sm font-semibold"><PerformanceValue value={movement(quote, period)} /></span>}
            </span>
          </button>
        </li>)}
      </ul>
    </section>}
    {quotes.data && <MarketComparison quotes={all} />}
    <section ref={list} tabIndex={-1} aria-labelledby="market-list-title" className="scroll-mt-4 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <h2 id="market-list-title" className="text-xl font-semibold">Ativos e indicadores</h2>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Lista de mercado">
        {modes.map(({ id, label }) => <button key={id} type="button" aria-pressed={mode === id} onClick={() => selectMode(id)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold ${mode === id ? "bg-emerald-800 text-white" : "bg-slate-100 text-slate-700"}`}>
          {id === "rising" && <ArrowUp size={15} aria-hidden="true" />}
          {id === "falling" && <ArrowDown size={15} aria-hidden="true" />}
          {label}
          {id === "rising" && ` (${rising.length})`}{id === "falling" && ` (${falling.length})`}
        </button>)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm font-medium">Pesquisar
          <span className="relative block"><Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-3 text-slate-500" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} maxLength={80} placeholder="Nome ou símbolo"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3" /></span>
        </label>
        <label className="text-sm font-medium">Classe
          <select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-2">
            <option value="">Todas as classes</option>
            {Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Período da listagem
          <select value={period} onChange={(event) => setPeriod(event.target.value as MarketPeriod)}
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-2">
            {marketPeriods.map(({ id, label }) => <option key={id} value={id}>{id === "24h" ? "24 horas" : label}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Ordenação
          <select value={sort} onChange={(event) => setSort(event.target.value as MarketSort)} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-2">
            {sorts.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
      </div>
      {variations.isFetching && <p className="text-sm text-slate-600" role="status">Atualizando variações do período…</p>}
      {variations.isError && <p className="text-sm text-slate-600" role="status">Não foi possível consultar as variações históricas. As cotações locais continuam disponíveis.</p>}
      {(favorites.error || updateFavorite.error) && <p role="alert">{getApiErrorMessage(favorites.error ?? updateFavorite.error, "Não foi possível atualizar os ativos acompanhados.")}</p>}
      {quotes.isSuccess && visible.length === 0 && <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
        {all.length === 0 ? "Nenhuma cotação ou série foi sincronizada." :
          mode === "rising" || mode === "falling" ? `Nenhum ativo com variação válida de ${periodLabel} para esta seleção.`
          : "Nenhum ativo atende aos filtros."}
      </p>}
      <ul className="divide-y divide-slate-200">
        {visible.map((quote) => {
          const key = quoteKey(quote);
          const current = !quote.stale && !quote.providerUnavailable;
          return <li key={key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 py-4 md:grid-cols-[minmax(0,1fr)_minmax(7rem,25%)_minmax(7rem,22%)_2.75rem] md:items-center">
            <button type="button" onClick={() => openDetails(quote)} className="flex min-w-0 items-center gap-3 text-left hover:text-emerald-800" aria-label={`Ver detalhes de ${quote.symbol}`}>
              <QuoteLogo quote={quote} />
              <span className="min-w-0"><span className="block truncate font-semibold">{assetName(quote)}</span>
                <span className="block text-xs text-slate-600">{quote.symbol} · {categories[quote.category ?? ""] ?? "Classe indisponível"}</span>
              </span>
            </button>
            <div className="text-right tabular-nums md:text-left"><p className="font-semibold">{formatValue(quote.value, quote.unit)}</p>
              <p className={`text-xs ${current ? "text-slate-600" : "text-amber-800"}`}>{current ? quoteDate(quote) : `Último valor · ${quoteDate(quote)}`}</p>
            </div>
            <div className="grid min-w-0 gap-1 tabular-nums">
              <div aria-label={`Variação em ${periodLabel}`} className="text-sm font-semibold">
                <PerformanceValue value={movement(quote, period)} />
              </div>
              <span className="text-xs text-slate-600">Vol. {formatVolume(quote)}</span>
            </div>
            <div className="flex justify-end">
              <button type="button" aria-label={`Acompanhar ${quote.symbol}`} aria-pressed={followed.has(key)}
                disabled={favorites.isPending || updateFavorite.isPending} onClick={() => updateFavorite.mutate({ quote, remove: followed.has(key) })}
                className="grid size-11 shrink-0 place-items-center rounded-md border border-slate-200 text-amber-700 disabled:opacity-50">
                <Star size={17} fill={followed.has(key) ? "currentColor" : "none"} aria-hidden="true" />
              </button>
            </div>
          </li>;
        })}
      </ul>
    </section>
    </div>
    </>}
  </section>;
}
