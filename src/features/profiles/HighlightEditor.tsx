import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useRef } from "react";
import { formField } from "../../components/ui/form-styles";
import { maxHighlights, type HighlightInput } from "./profile-data";

export type DraftHighlight = HighlightInput & { key: string };

const action = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium disabled:opacity-40";

export function HighlightEditor({ entries, onChange }: {
  entries: DraftHighlight[];
  onChange: (entries: DraftHighlight[]) => void;
}) {
  const nextKey = useRef(0);

  function replace(key: string, update: Partial<HighlightInput>) {
    onChange(entries.map((item) => item.key === key ? { ...item, ...update } : item));
  }

  function move(index: number, direction: -1 | 1) {
    const moved = [...entries];
    const target = index + direction;
    [moved[index], moved[target]] = [moved[target], moved[index]];
    onChange(moved);
  }

  return <fieldset className="space-y-3">
    <legend className="font-medium">Links e vídeos fixados</legend>
    <p className="text-sm text-slate-600">Cole um link HTTPS. Vídeos do YouTube podem ser reproduzidos no perfil.</p>
    {entries.map((item, index) => <fieldset key={item.key} className="space-y-2 rounded-xl border border-slate-200 p-3">
      <legend className="px-1 text-sm font-medium">Destaque {index + 1}</legend>
      <label className="grid gap-1 text-sm font-medium">Título
        <input className={formField} value={item.title} onChange={(event) => replace(item.key, { title: event.target.value })}
          required maxLength={60} />
      </label>
      <label className="grid gap-1 text-sm font-medium">Endereço do link
        <input className={formField} value={item.url} onChange={(event) => replace(item.key, { url: event.target.value })}
          required type="url" pattern="https://.+" maxLength={512} placeholder="https://" />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={action} disabled={index === 0} onClick={() => move(index, -1)}
          aria-label={`Subir destaque ${index + 1}`}><ArrowUp aria-hidden="true" className="size-4" /></button>
        <button type="button" className={action} disabled={index === entries.length - 1} onClick={() => move(index, 1)}
          aria-label={`Descer destaque ${index + 1}`}><ArrowDown aria-hidden="true" className="size-4" /></button>
        <button type="button" className={action} onClick={() => onChange(entries.filter((entry) => entry.key !== item.key))}>
          <Trash2 aria-hidden="true" className="size-4" /> Remover
        </button>
      </div>
    </fieldset>)}
    <button type="button" className={action} disabled={entries.length >= maxHighlights}
      onClick={() => onChange([...entries, { key: `new-${nextKey.current++}`, title: "", url: "" }])}>
      <Plus aria-hidden="true" className="size-4" /> Fixar link ou vídeo
    </button>
    <p className="text-xs text-slate-600">{entries.length} de {maxHighlights} destaques</p>
  </fieldset>;
}
