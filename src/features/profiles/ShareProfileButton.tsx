import { Link2 } from "lucide-react";
import { useState } from "react";
import { useHref } from "react-router-dom";
import { isDesktop } from "../../lib/platform/desktop";

export function ShareProfileButton({ username }: { username: string }) {
  const href = useHref(`/community/${encodeURIComponent(username)}`);
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  const value = isDesktop ? `@${username}` : new URL(href, window.location.href).href;
  const valueLabel = isDesktop ? "Nome de usuário" : "Link do perfil";

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  return <div className="min-w-0">
    <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--profile-border)] px-3 text-sm font-medium hover:underline"
      onClick={() => void copy()}>
      <Link2 aria-hidden="true" className="size-4" />
      {isDesktop ? "Copiar @usuário" : "Copiar link"}
    </button>
    {status === "copied" && <p className="mt-1 text-xs" role="status">{valueLabel} copiado.</p>}
    {status === "manual" && <label className="mt-1 grid gap-1 text-xs">
      {valueLabel} para copiar
      <input className="w-full max-w-xs rounded border border-[var(--profile-border)] bg-[var(--profile-page)] px-2 py-1"
        value={value} readOnly onFocus={(event) => event.currentTarget.select()} />
    </label>}
  </div>;
}
