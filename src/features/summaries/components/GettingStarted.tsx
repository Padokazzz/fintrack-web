import { useState } from "react";
import { Link } from "react-router-dom";
import { getUser } from "../../../lib/auth-storage";
import { useLanguage } from "../../../lib/i18n/useLanguage";

const steps = [
  ["/transactions?new=income", "Registrar receita", "Record income"],
  ["/dashboard#budget", "Conhecer o orçamento", "Explore the budget"],
  ["/market", "Conhecer Mercado e carteira", "Explore market and portfolio"],
  ["/goals", "Criar uma meta", "Create a goal"],
] as const;

export function GettingStarted({ eligible }: { eligible: boolean }) {
  const { language } = useLanguage();
  const pt = language === "pt-BR";
  const storageKey = `fintrack:hide-getting-started:${getUser()?.userId ?? "local"}`;
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem(storageKey) === "1"; } catch { return false; }
  });
  if (!eligible) return null;

  function toggle() {
    try { localStorage.setItem(storageKey, hidden ? "0" : "1"); } catch { /* The current view still updates. */ }
    setHidden(!hidden);
  }

  return <section aria-labelledby="first-steps-title" className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="first-steps-title" className="text-base font-semibold">{pt ? "Primeiros passos" : "Getting started"}</h2>
      <button type="button" onClick={toggle} aria-expanded={!hidden} aria-controls="first-steps-links" className="min-h-10 text-sm underline">
        {hidden ? pt ? "Mostrar" : "Show" : pt ? "Ocultar" : "Hide"}
      </button>
    </div>
    <div id="first-steps-links" hidden={hidden}>
      <p className="text-sm text-slate-600">{pt ? "Escolha por onde começar. Você pode usar cada área no seu ritmo." : "Choose where to start. Explore each area at your own pace."}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {steps.map(([to, label, english]) => <li key={to}>
          <Link to={to} className="inline-flex min-h-10 items-center text-sm font-medium text-emerald-700 underline">{pt ? label : english}</Link>
        </li>)}
      </ul>
    </div>
  </section>;
}
