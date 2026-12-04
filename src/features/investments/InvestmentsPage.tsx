import { formField as field, primaryAction as button } from "../../components/ui/form-styles";
import { PerformanceValue } from "../../components/ui/PerformanceValue";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, type FormEvent } from "react";
import { api } from "../../lib/api";
import { getApiErrorMessage } from "../../lib/api-error";
import { assetClasses } from "./asset-classes";

type Asset = {
  id: string;
  name: string;
  symbol: string;
  class: number;
  currency: string;
  position: {
    quantity: number;
    averageCost: number;
    remainingCost: number;
    invested: number;
    withdrawn: number;
    realizedResult: number;
  };
};

type Movement = {
  id: string;
  kind: number;
  date: string;
  quantity: number;
  unitPrice: number;
  fees: number;
  reversedAt: string | null;
};

const kinds = ["Compra", "Aporte", "Venda", "Resgate"];
const panel = "space-y-3 rounded-xl border border-slate-200 bg-white p-4";
const investmentsKey = ["investments"];

function ErrorMessage({ error }: { error: unknown }) {
  return error ? <p role="alert" className="text-sm text-red-700">
    {getApiErrorMessage(error, "Não foi possível concluir a operação.")}
  </p> : null;
}

function AssetDetails({ asset }: { asset: Asset }) {
  const client = useQueryClient();
  const historyKey = [...investmentsKey, asset.id, "movements"];
  const request = useRef<{ id: string; payload: string } | null>(null);
  const history = useQuery({
    queryKey: historyKey,
    queryFn: async () => (await api.get<Movement[]>(`/investments/${asset.id}/movements`)).data,
  });
  const change = useMutation({
    mutationFn: async ({ path, data, method }: {
      path: string; data?: object; method: "post" | "put";
    }) => api[method](`/investments/${asset.id}${path}`, data),
    onSuccess: () => client.invalidateQueries({ queryKey: investmentsKey }),
  });
  const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: asset.currency, maximumFractionDigits: 10 });

  function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const data = {
      kind: Number(fields.get("kind")),
      date: fields.get("date"),
      quantity: fields.get("quantity"),
      unitPrice: fields.get("unitPrice"),
      fees: fields.get("fees"),
    };
    const payload = JSON.stringify(data);
    if (request.current?.payload !== payload) {
      request.current = { id: crypto.randomUUID(), payload };
    }
    change.mutate({ path: "/movements", method: "post", data: { ...data, requestId: request.current.id } }, {
      onSuccess: () => { form.reset(); request.current = null; },
    });
  }

  return (
    <article className={panel}>
      <h2 className="text-lg font-semibold">{asset.symbol} · {asset.name}</h2>
      <p className="text-sm text-slate-600">{assetClasses[asset.class - 1]} · {asset.currency}</p>
      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        {([
          ["Quantidade", asset.position.quantity.toLocaleString("pt-BR", { maximumFractionDigits: 10 })],
          ["Custo médio", money.format(asset.position.averageCost)],
          ["Custo da posição", money.format(asset.position.remainingCost)],
          ["Total aportado", money.format(asset.position.invested)],
          ["Total resgatado", money.format(asset.position.withdrawn)],
          ["Resultado realizado", <PerformanceValue value={asset.position.realizedResult} currency={asset.currency} />],
        ] as const).map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="font-semibold">{value}</dd></div>)}
      </dl>
      <details>
        <summary className="cursor-pointer font-medium">Editar nome</summary>
        <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          change.mutate({ path: "", method: "put", data: { name: new FormData(event.currentTarget).get("name") } });
        }}>
          <label>Nome<input name="name" className={field} defaultValue={asset.name} required maxLength={120} /></label>
          <button className={button} disabled={change.isPending}>Salvar nome</button>
        </form>
      </details>
      <details>
        <summary className="cursor-pointer font-medium">Registrar avaliação manual</summary>
        <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const values = new FormData(form);
          change.mutate({ path: "/manual-prices", method: "post",
            data: { asOf: values.get("asOf"), unitPrice: values.get("manualPrice") } },
          { onSuccess: () => form.reset() });
        }}>
          <label>Data de referência<input name="asOf" className={field} type="date" required /></label>
          <label>Valor por unidade em {asset.currency}
            <input name="manualPrice" className={field} type="number" min="0.0000000001" step="0.0000000001" required />
          </label>
          <button className={button} disabled={change.isPending}>Salvar avaliação</button>
        </form>
      </details>
      <form onSubmit={record} className="grid gap-2 sm:grid-cols-3">
        <label>Operação<select className={field} name="kind">
          {kinds.map((kind, index) => <option key={kind} value={index + 1}>{kind}</option>)}
        </select></label>
        <label>Data<input className={field} name="date" type="date" required /></label>
        <label>Quantidade<input className={field} name="quantity" type="number" min="0.0000000001" step="0.0000000001" required /></label>
        <label>Preço unitário<input className={field} name="unitPrice" type="number" min="0.0000000001" step="0.0000000001" required /></label>
        <label>Taxas<input className={field} name="fees" type="number" min="0" step="0.0000000001" defaultValue="0" required /></label>
        <button className={`${button} self-end`} disabled={change.isPending}>Registrar operação</button>
      </form>
      <ErrorMessage error={change.error} />
      {change.isSuccess && <p role="status">Carteira atualizada. Confira a posição e o histórico abaixo.</p>}
      <h3 className="font-medium">Histórico</h3>
      {history.isPending && <p role="status">Carregando histórico…</p>}
      <ErrorMessage error={history.error} />
      {history.data?.length === 0 && <p>Nenhuma operação registrada.</p>}
      <ul className="divide-y divide-slate-200">
        {history.data?.map((entry) => <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
          <span>{entry.date.split("-").reverse().join("/")} · {kinds[entry.kind - 1]} · {entry.quantity} × {money.format(entry.unitPrice)}
            {" · Taxas "}{money.format(entry.fees)}</span>
          {entry.reversedAt ? <span>Estornada</span> : <button type="button" className="text-red-700 underline"
            disabled={change.isPending} onClick={() => {
              if (window.confirm("Estornar esta operação?")) {
                change.mutate({ path: `/movements/${entry.id}/reversal`, method: "post" });
              }
            }}>Estornar operação</button>}
        </li>)}
      </ul>
    </article>
  );
}

export function InvestmentsPage() {
  const client = useQueryClient();
  const assets = useQuery({
    queryKey: investmentsKey,
    queryFn: async () => (await api.get<Asset[]>("/investments")).data,
  });
  const create = useMutation({
    mutationFn: async (data: object) => api.post("/investments", data),
    onSuccess: () => client.invalidateQueries({ queryKey: investmentsKey }),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    create.mutate({
      name: fields.get("name"),
      symbol: fields.get("symbol"),
      class: Number(fields.get("class")),
      currency: fields.get("currency"),
    }, { onSuccess: () => form.reset() });
  }

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold">Minha carteira</h1>
      <form onSubmit={submit} className={panel}>
        <h2 className="font-semibold">Cadastrar ativo</h2>
        <p className="text-sm text-slate-600">Cadastre o ativo e depois registre a primeira compra ou aplicação para abrir a posição.</p>
        {create.isSuccess && <p role="status">Ativo cadastrado. Registre uma operação na ficha dele abaixo.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Nome<input className={field} name="name" required maxLength={120} /></label>
          <label>Símbolo<input className={field} name="symbol" required pattern={String.raw`[A-Za-z0-9.\^\-]{1,24}`} /></label>
          <label>Classe<select className={field} name="class">
            {assetClasses.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
          </select></label>
          <label>Moeda<input className={field} name="currency" required pattern="[A-Za-z]{3}" defaultValue="BRL" /></label>
        </div>
        <button className={button} disabled={create.isPending}>Cadastrar ativo</button>
        <ErrorMessage error={create.error} />
      </form>
      {assets.isPending && <p role="status">Carregando investimentos…</p>}
      <ErrorMessage error={assets.error} />
      {assets.data?.length === 0 && <p>Nenhum ativo cadastrado.</p>}
      {assets.data?.map((asset) => <AssetDetails key={asset.id} asset={asset} />)}
    </section>
  );
}
