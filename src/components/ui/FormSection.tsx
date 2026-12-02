import type { ReactNode } from "react";

export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 rounded-lg border border-slate-300 bg-slate-50 px-3 pb-4 sm:px-4">
      <legend className="px-2 text-sm font-semibold text-slate-950">{title}</legend>
      <div className="grid min-w-0 gap-4 pt-2 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
