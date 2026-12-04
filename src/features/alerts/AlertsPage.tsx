import { formField as field } from "../../components/ui/form-styles";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "../../lib/api";
import { getApiErrorMessage } from "../../lib/api-error";

const kinds = ["Preço do ativo", "Variação em 24 horas", "Participação na carteira", "Progresso da meta", "Prazo da meta"] as const;
type Kind = 0 | 1 | 2 | 3 | 4;
type Alert = { id: string; symbol: string; source: string; kind: Kind; targetName: string | null; above: boolean; threshold: number; enabled: boolean };
type AlertOverview = {
  alerts: Alert[];
  history: { alertId: string; symbol: string; source: string; kind: Kind; value: number; observedAt: string; triggeredAt: string }[];
};
const key = ["market-alerts"];
const percentage = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

function formatMetric(value: number, kind: Kind, source: string) {
  if (kind === 4) return value === 1 ? "1 dia" : `${value} dias`;
  if (kind !== 0) return `${percentage.format(value)}%`;
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: source === "CoinCap" ? "USD" : "BRL",
    maximumFractionDigits: Math.abs(value) < 0.01 ? 10 : 2 }).format(value);
}

export function AlertsPage() {
  const client = useQueryClient();
  const [kind, setKind] = useState<Kind>(0);
  const marketAlert = kind === 0 || kind === 1;
  const forGoal = kind === 3 || kind === 4;
  const data = useQuery({ queryKey: key, queryFn: async () => (await api.get<AlertOverview>("/market/alerts")).data,
    refetchInterval: 60_000 });
  const market = useQuery({
    enabled: marketAlert, queryKey: ["market", "alert-options"],
    queryFn: async () => (await api.get<{ source: string; symbol: string }[]>("/market/public-quotes")).data,
  });
  const assets = useQuery({
    enabled: kind === 2, queryKey: ["market-alerts", "assets"],
    queryFn: async () => (await api.get<{ id: string; name: string; symbol: string }[]>("/investments")).data,
  });
  const goals = useQuery({
    enabled: forGoal, queryKey: ["market-alerts", "goals"],
    queryFn: async () => (await api.get<{ id: string; name: string; status: string; dueDate?: string | null }[]>("/goals")).data,
  });
  const create = useMutation({
    mutationFn: (body: object) => api.post("/market/alerts", body),
    onSuccess: () => client.invalidateQueries({ queryKey: key, exact: true }),
  });
  const toggle = useMutation({
    mutationFn: (alert: Alert) => api.put(`/market/alerts/${alert.id}`, { enabled: !alert.enabled }),
    onSuccess: () => client.invalidateQueries({ queryKey: key, exact: true }),
  });
  const options = marketAlert
    ? market.data?.filter(({ source }) => source === "brapi" || source === "CoinCap")
      .map(({ source, symbol }) => ({ id: `${source}/${symbol}`, label: `${symbol} · ${source === "CoinCap" ? "USD" : "BRL"}` }))
    : forGoal
      ? goals.data?.filter(goal => goal.status !== "Archived" && (kind !== 4 || !!goal.dueDate))
        .map(goal => ({ id: goal.id, label: goal.name }))
      : assets.data?.map(asset => ({ id: asset.id, label: `${asset.name} · ${asset.symbol}` }));
  const lookup = marketAlert ? market : forGoal ? goals : assets;
  const error = data.error ?? lookup.error ?? create.error ?? toggle.error;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const selected = String(fields.get("target"));
    const [source, symbol] = selected.split("/");
    const above = kind !== 4 && fields.get("direction") !== "below";
    const limit = Number(fields.get("threshold"));
    create.mutate({
      kind, above, threshold: kind === 1 && !above ? -limit : limit,
      ...(marketAlert ? { source, symbol } : forGoal ? { goalId: selected } : { assetId: selected }),
    }, { onSuccess: () => form.reset() });
  }

  return <section className="space-y-5">
    <div>
      <h1 className="text-2xl font-semibold">Alertas</h1>
      <p className="text-sm text-slate-600">Acompanhe preços, posições e metas. Quando uma condição for atingida, ela aparece no histórico desta tela.</p>
    </div>
    {(create.isSuccess || toggle.isSuccess) && <p role="status">{toggle.isSuccess ? "Estado do alerta atualizado." : "Alerta criado."}</p>}
    {error && <p role="alert">{getApiErrorMessage(error, "Não foi possível concluir a operação.")}</p>}
    {data.isPending && <p role="status">Carregando alertas…</p>}
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <label className="block">Tipo de alerta
        <select className={field} value={kind} onChange={event => setKind(Number(event.target.value) as Kind)}>
          {kinds.map((label, index) => <option key={label} value={index}>{label}</option>)}
        </select>
      </label>
      {lookup.isPending && <p role="status">Carregando opções…</p>}
      {options?.length === 0 && <p className="text-sm">
        {marketAlert ? <Link to="/market" className="underline">Consulte as cotações acompanhadas</Link>
          : forGoal ? <Link to="/goals" className="underline">Configure uma meta{kind === 4 ? " com prazo" : ""}</Link>
            : <Link to="/investments" className="underline">Cadastre um ativo na carteira</Link>}
        {" para ativar este tipo de alerta."}
      </p>}
      {!!options?.length && <div className="grid gap-3 sm:grid-cols-3" key={kind}>
        <label>{forGoal ? "Meta" : "Ativo"}<select className={field} name="target" required>
          <option value="">Selecione</option>
          {options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
        </select></label>
        {kind < 3 && <label>Condição<select className={field} name="direction">
          <option value="above">{kind === 1 ? "Subir pelo menos" : "Igual ou acima"}</option>
          <option value="below">{kind === 1 ? "Cair pelo menos" : "Igual ou abaixo"}</option>
        </select></label>}
        <label>{kind === 0 ? "Preço na moeda do ativo" : kind === 4 ? "Dias até o prazo" : "Percentual (%)"}
          <input className={field} name="threshold" type="number" inputMode="decimal"
            min={kind === 4 ? 0 : kind === 0 ? "0.0000000001" : 0.01}
            max={kind === 4 ? 365 : kind >= 2 ? 100 : undefined} step={kind === 4 ? 1 : "any"} required />
        </label>
        <button className="justify-self-start rounded-md bg-emerald-700 px-4 py-2 text-white" disabled={create.isPending}>Criar alerta</button>
      </div>}
      {kind === 1 && <p className="text-sm text-slate-600">Calculado quando houver um preço comparável aproximadamente 24 horas antes.</p>}
      {kind === 2 && <p className="text-sm text-slate-600">Participação no valor total da carteira na mesma moeda, quando todas as posições tiverem avaliação recente.</p>}
    </form>
    {data.data?.alerts.length === 0 && <p>Nenhum alerta configurado.</p>}
    <ul className="space-y-2">{data.data?.alerts.map(alert => <li key={alert.id} className="flex flex-wrap justify-between gap-3 rounded-xl bg-white p-4">
      <span>{alert.targetName || alert.symbol || kinds[alert.kind]} · {kinds[alert.kind]} · {alert.above ? "≥" : "≤"} {formatMetric(alert.threshold, alert.kind, alert.source)} · {alert.enabled ? "Ativo" : "Pausado"}</span>
      <button type="button" className="underline" disabled={toggle.isPending} onClick={() => toggle.mutate(alert)}>
        {alert.enabled ? "Pausar alerta" : "Ativar alerta"}
      </button>
    </li>)}</ul>
    <h2 className="text-lg font-semibold">Disparos registrados</h2>
    {data.data?.history.length === 0 && <p>Nenhum disparo registrado.</p>}
    <ul className="space-y-2">{data.data?.history.map(item => <li key={`${item.alertId}/${item.observedAt}`}>
      {data.data?.alerts.find(alert => alert.id === item.alertId)?.targetName || item.symbol || kinds[item.kind]} · {kinds[item.kind]} · {formatMetric(item.value, item.kind, item.source)}
      {" · Observado em "}{new Date(item.observedAt).toLocaleString("pt-BR")}
      {" · Alerta registrado em "}{new Date(item.triggeredAt).toLocaleString("pt-BR")}
    </li>)}</ul>
  </section>;
}
