import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "../../lib/api";
import { getApiErrorMessage } from "../../lib/api-error";
import { MarketDetails } from "./MarketDetails";
import { categories, formatTime, formatValue } from "./market-data";

type CatalogItem = {
  source: string; providerId: string; symbol: string; name: string | null; category: string | null;
  value: number | null; unit: string; observedAt: string | null; syncedAt: string;
};
type Page = { items: CatalogItem[]; total: number; page: number };

const size = 30;
const control = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50";

export function MarketCatalog() {
  const [selected, setSelected] = useState<CatalogItem | null>(null);
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("");
  const [page, setPage] = useState(1);
  const catalog = useQuery({
    queryKey: ["market-catalog", source, search, page],
    queryFn: async () => (await api.get<Page>("/market/catalog", {
      params: { source: source || undefined, search: search || undefined, page, size },
    })).data,
    refetchInterval: 30_000,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(text.trim());
    setPage(1);
  }

  if (selected) return <MarketDetails providerId={selected.providerId} onClose={() => setSelected(null)}
    quote={{ ...selected, observedAt: selected.observedAt ?? selected.syncedAt, fetchedAt: selected.syncedAt,
      stale: true, providerUnavailable: false, volume: null, change24HoursPercent: null,
      change7DaysPercent: null, change30DaysPercent: null }} />;

  return <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
    <h2 className="text-xl font-semibold">Catálogo dos provedores</h2>
    <p className="text-sm text-slate-600">Preços do catálogo são referências da última sincronização. Cotações acompanhadas ficam na lista Mercado.</p>
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
      <label className="min-w-0 flex-1 text-sm">Nome ou símbolo
        <input className={`${control} mt-1 block w-full`} maxLength={80} value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <label className="text-sm">Provedor<select className={`${control} mt-1 block`} value={source} onChange={(event) => {
        setSource(event.target.value);
        setPage(1);
      }}>
        <option value="">Todos</option>
        <option value="CoinCap">CoinCap</option>
        <option value="brapi">brapi</option>
      </select></label>
      <button className={control}>Pesquisar catálogo</button>
    </form>
    {catalog.isPending && <p role="status">Carregando catálogo…</p>}
    {catalog.error && <p role="alert">{getApiErrorMessage(catalog.error, "Não foi possível consultar o catálogo.")}</p>}
    {catalog.data && <>
      <p className="text-sm text-slate-600">{catalog.data.total.toLocaleString("pt-BR")} ativos sincronizados para esta busca.</p>
      {catalog.data.items.length === 0 && <p>Nenhum ativo disponível para esta busca.</p>}
      <ul className="divide-y divide-slate-200">
        {catalog.data.items.map((item) => <li key={`${item.source}/${item.providerId}`} className="flex flex-wrap items-center justify-between gap-2 py-3">
          <div className="min-w-0 break-words">
            <button type="button" className="min-h-10 font-semibold hover:underline"
              aria-label={`Ver detalhes de ${item.symbol} · ${item.name || item.source}`}
              onClick={() => setSelected(item)}>{item.name || item.symbol}</button>
            <p className="text-sm text-slate-600">{item.symbol} · {item.source} · {categories[item.category ?? ""] ?? (item.category === "bdr" ? "BDRs" : "Outros")}</p>
          </div>
          <div>
            <p className="text-sm font-semibold">{item.value == null ? "Sem cotação neste catálogo" : formatValue(item.value, item.unit)}</p>
            {item.value != null && <p className="text-xs text-slate-600">{item.observedAt
              ? `Referência ${formatTime(item.observedAt)}`
              : "Referência sem horário de cotação informado"}</p>}
          </div>
        </li>)}
      </ul>
      {catalog.data.total > size && <nav aria-label="Páginas do catálogo" className="flex flex-wrap items-center gap-3">
        <button type="button" className={control} disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
        <span className="text-sm">Página {page} de {Math.ceil(catalog.data.total / size)}</span>
        <button type="button" className={control} disabled={page * size >= catalog.data.total} onClick={() => setPage(page + 1)}>Próxima</button>
      </nav>}
    </>}
  </section>;
}
