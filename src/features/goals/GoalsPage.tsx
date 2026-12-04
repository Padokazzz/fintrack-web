import { formField as field, primaryAction as button } from "../../components/ui/form-styles";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { progressKey } from "../gamification/mission-overview";
import { api } from "../../lib/api";
import { getApiErrorMessage } from "../../lib/api-error";

type Goal = {
  id: string;
  name: string;
  description: string;
  category: string;
  target: number;
  currentAmount: number;
  progressPercent: number;
  dueDate: string | null;
  priority: number;
  status: string;
  transactionIds: string[];
};

type Income = { id: string; description: string; amount: number };
const goalKey = ["goals"];
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function goalData(form: HTMLFormElement) {
  const fields = new FormData(form);
  return {
    name: fields.get("name"),
    description: fields.get("description"),
    category: fields.get("category"),
    target: Number(fields.get("target")),
    dueDate: fields.get("dueDate") || null,
    priority: Number(fields.get("priority")),
    archived: fields.get("archived") === "on",
  };
}

function GoalFields({ goal }: { goal?: Goal }) {
  return <>
    <label>Nome<input className={field} name="name" defaultValue={goal?.name} maxLength={120} required /></label>
    <label>Categoria<input className={field} name="category" defaultValue={goal?.category} maxLength={80} required /></label>
    <label>Valor desejado (R$)<input className={field} name="target" type="number" min=".01" step=".01" defaultValue={goal?.target} required /></label>
    <label>Prazo<input className={field} name="dueDate" type="date" defaultValue={goal?.dueDate ?? ""} /></label>
    <label>Prioridade<select className={field} name="priority" defaultValue={goal?.priority ?? 2}>
      <option value="1">Baixa</option><option value="2">Média</option><option value="3">Alta</option>
    </select></label>
    <label>Descrição<textarea className={field} name="description" maxLength={1000} defaultValue={goal?.description} /></label>
  </>;
}

function GoalCard({ goal, choices, incomes }: { goal: Goal; choices: Income[]; incomes: Income[] }) {
  const client = useQueryClient();
  const base = `/goals/${goal.id}`;
  const change = useMutation({
    mutationFn: async ({ method, path, body }: { method: "delete" | "post" | "put"; path: string; body?: object }) =>
      api.request({ method, url: base + path, data: body }),
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: goalKey }),
      client.invalidateQueries({ queryKey: progressKey }),
    ]),
  });

  return <article className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
    <h2 className="text-lg font-semibold">{goal.name}</h2>
    <p>{goal.category} · {goal.status === "Completed" ? "Concluída" : goal.status === "Archived" ? "Arquivada" : "Ativa"}</p>
    {goal.description && <p className="whitespace-pre-wrap break-words text-sm">{goal.description}</p>}
    {goal.dueDate && <p>Prazo {goal.dueDate.split("-").reverse().join("/")}</p>}
    <p>{money.format(goal.currentAmount)} de {money.format(goal.target)} · {goal.progressPercent}%</p>
    <p className="text-sm text-slate-600">Faltam {money.format(Math.max(0, goal.target - goal.currentAmount))} para o objetivo.</p>
    <Link to={`/projections?goal=${encodeURIComponent(goal.id)}`} className="text-sm font-medium text-emerald-700 underline">Simular esta meta</Link>
    <progress className="w-full accent-emerald-700" value={goal.progressPercent} max={100} aria-label={`Progresso de ${goal.name}`} />
    <details>
      <summary className="cursor-pointer">Editar meta</summary>
      <form className="mt-2 grid gap-3 sm:grid-cols-2" onSubmit={(event) => {
        event.preventDefault();
        change.mutate({ method: "put", path: "", body: goalData(event.currentTarget) });
      }}>
        <GoalFields goal={goal} />
        <label className="flex items-center gap-2"><input name="archived" type="checkbox" defaultChecked={goal.status === "Archived"} />Arquivada</label>
        <button className={button} disabled={change.isPending}>Salvar meta</button>
      </form>
    </details>
    {goal.status !== "Archived" && choices.length > 0 && <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
      event.preventDefault();
      change.mutate({ method: "post", path: "/allocations", body: { transactionId: new FormData(event.currentTarget).get("transactionId") } });
    }}>
      <label>Receita para esta meta<select className={field} name="transactionId" required>
        <option value="">Selecione uma receita</option>
        {choices.map((income) => <option key={income.id} value={income.id}>{income.description} · {money.format(income.amount)}</option>)}
      </select></label>
      <button className={button} disabled={change.isPending}>Vincular receita</button>
    </form>}
    {goal.status !== "Archived" && choices.length === 0 && <p className="text-sm text-slate-600">
      Nenhuma receita disponível para vincular. <Link to="/transactions?new=income" className="underline">Registrar receita</Link>
    </p>}
    {change.isSuccess && <p role="status">Meta atualizada.</p>}
    {goal.transactionIds.length > 0 && <ul className="space-y-2">
      {goal.transactionIds.map((id) => <li className="flex flex-wrap items-center justify-between gap-2" key={id}>
        <span>{incomes.find((income) => income.id === id)?.description ?? "Lançamento vinculado"}</span>
        <button className="text-sm text-red-700 underline" type="button" disabled={change.isPending}
          onClick={() => change.mutate({ method: "delete", path: `/allocations/${id}` })}>Remover vínculo</button>
      </li>)}
    </ul>}
    {change.error && <p role="alert">{getApiErrorMessage(change.error, "Não foi possível atualizar a meta.")}</p>}
  </article>;
}

export function GoalsPage() {
  const client = useQueryClient();
  const goals = useQuery({ queryKey: goalKey, queryFn: async () => (await api.get<Goal[]>("/goals")).data });
  const incomes = useQuery({
    queryKey: ["goal-incomes"],
    queryFn: async () => (await api.get<Income[]>("/transactions", { params: { type: 1 } })).data,
  });
  const create = useMutation({
    mutationFn: (body: object) => api.post("/goals", body),
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: goalKey }),
      client.invalidateQueries({ queryKey: progressKey }),
    ]),
  });
  const allocated = new Set(goals.data?.flatMap((goal) => goal.transactionIds));
  const choices = incomes.data?.filter((income) => !allocated.has(income.id)) ?? [];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    create.mutate(goalData(form), { onSuccess: () => form.reset() });
  }

  return <section className="space-y-5">
    <h1 className="text-2xl font-semibold">Metas financeiras</h1>
    <p className="text-sm text-slate-600">Vincule receitas registradas para acompanhar o progresso. O vínculo não movimenta dinheiro.</p>
    {create.isSuccess && <p role="status">Meta criada. Você já pode vincular receitas ou simular o prazo.</p>}
    <form className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2" onSubmit={submit}>
      <h2 className="font-semibold sm:col-span-2">Criar meta</h2>
      <GoalFields />
      <button disabled={create.isPending} className={`${button} justify-self-start`}>Criar meta</button>
      {create.error && <p role="alert">{getApiErrorMessage(create.error, "Não foi possível criar a meta.")}</p>}
    </form>
    {goals.isPending && <p role="status">Carregando metas…</p>}
    {goals.error && <p role="alert">{getApiErrorMessage(goals.error, "Não foi possível carregar as metas.")}</p>}
    {incomes.error && <p role="alert">{getApiErrorMessage(incomes.error, "Não foi possível carregar as receitas.")}</p>}
    {goals.data?.length === 0 && <p>Crie sua primeira meta para acompanhar quanto falta para chegar ao objetivo.</p>}
    {goals.data?.map((goal) => <GoalCard key={goal.id} goal={goal} choices={choices} incomes={incomes.data ?? []} />)}
  </section>;
}
