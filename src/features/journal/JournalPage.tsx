import { formField as field } from "../../components/ui/form-styles";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "../../lib/api";
import { getApiErrorMessage } from "../../lib/api-error";

type Option = { id: string; name: string };
type Entry = { id: string; title: string; text: string; assetId: string | null; goalId: string | null; createdAt: string };
const key = ["journal"];

export function JournalPage() {
  const [editing, setEditing] = useState<Entry>();
  const [offset, setOffset] = useState(0);
  const client = useQueryClient();
  const entries = useQuery({
    queryKey: [...key, offset],
    queryFn: async () => (await api.get<Entry[]>("/journal", { params: { offset } })).data,
  });
  const goals = useQuery({ queryKey: ["goals"], queryFn: async () => (await api.get<Option[]>("/goals")).data });
  const assets = useQuery({ queryKey: ["investments"], queryFn: async () => (await api.get<Option[]>("/investments")).data });
  const save = useMutation({
    mutationFn: (data: object) => editing ? api.put(`/journal/${editing.id}`, data) : api.post("/journal", data),
    onSuccess: () => {
      setEditing(undefined);
      void client.invalidateQueries({ queryKey: key });
      void client.invalidateQueries({ queryKey: ["gamification"] });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/journal/${id}`),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    save.mutate({
      title: fields.get("title"), text: fields.get("text"),
      goalId: fields.has("goalId") ? fields.get("goalId") || null : editing?.goalId ?? null,
      assetId: fields.has("assetId") ? fields.get("assetId") || null : editing?.assetId ?? null,
    }, { onSuccess: () => form.reset() });
  }

  const error = entries.error ?? goals.error ?? assets.error ?? save.error ?? remove.error;
  return <section className="space-y-5">
    <h1 className="text-2xl font-semibold">Diário financeiro</h1>
    <p className="text-sm text-slate-600">Registre decisões e aprendizados. Vincular uma meta ou um ativo é opcional. Uma reflexão inédita de pelo menos 30 caracteres pode render uma conquista.</p>
    {remove.isSuccess && <p role="status">Registro removido do diário.</p>}
    {save.isSuccess && <p role="status">Registro salvo no diário.</p>}
    <form key={editing?.id ?? "new"} onSubmit={submit} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="font-semibold">{editing ? "Editar registro" : "Novo registro"}</h2>
      <label>Título<input name="title" required maxLength={120} className={field} defaultValue={editing?.title} /></label>
      <label>Reflexão, aprendizado ou decisão<textarea name="text" rows={5} required maxLength={5000} className={field} defaultValue={editing?.text} /></label>
      {(goals.isPending || assets.isPending) && <p className="text-sm">Carregando vínculos opcionais…</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Meta<select disabled={goals.isPending || goals.isError} name="goalId" className={field} defaultValue={editing?.goalId ?? ""}>
          <option value="">Sem meta</option>
          {goals.data?.map((goal) => <option key={goal.id} value={goal.id}>{goal.name}</option>)}
        </select></label>
        <label>Investimento<select disabled={assets.isPending || assets.isError} name="assetId" className={field} defaultValue={editing?.assetId ?? ""}>
          <option value="">Sem investimento</option>
          {assets.data?.map((asset) => <option key={asset.id} value={asset.id}>{asset.name}</option>)}
        </select></label>
      </div>
      <button disabled={save.isPending} className="rounded-md bg-emerald-700 px-4 py-2 text-white">Salvar registro</button>
      {editing && <button type="button" className="ml-3 underline" onClick={() => setEditing(undefined)}>Cancelar edição</button>}
    </form>
    {error && <p role="alert">{getApiErrorMessage(error, "Não foi possível concluir a operação do diário.")}</p>}
    {entries.isPending && <p role="status">Carregando registros…</p>}
    {entries.data?.length === 0 && <p>Nenhum registro nesta página.</p>}
    {entries.data?.map((entry) => <article key={entry.id} className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="font-semibold">{entry.title}</h2>
      <time dateTime={entry.createdAt} className="text-sm">{new Date(entry.createdAt).toLocaleDateString("pt-BR")}</time>
      <p className="whitespace-pre-wrap break-words">{entry.text}</p>
      <button type="button" className="mr-3 underline" onClick={() => setEditing(entry)}>Editar registro</button>
      <button type="button" disabled={remove.isPending} className="text-red-700 underline" onClick={() => {
        if (window.confirm("Excluir este registro do diário?")) remove.mutate(entry.id);
      }}>Excluir registro</button>
    </article>)}
    <div className="flex gap-4">
      {offset > 0 && <button className="underline" onClick={() => setOffset(offset - 30)}>Página anterior</button>}
      {entries.data?.length === 30 && <button className="underline" onClick={() => setOffset(offset + 30)}>Próxima página</button>}
    </div>
  </section>;
}
