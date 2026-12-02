import { X } from "lucide-react";
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { useLanguage } from "../../lib/i18n/useLanguage";

type FormDialogProps = {
  title: string;
  isSaving: boolean;
  onDismiss: () => void;
  children: ReactNode;
};

export function FormDialog({ title, isSaving, onDismiss, children }: FormDialogProps) {
  const { t } = useLanguage();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!isSaving) onDismiss();
      }}
      className="form-dialog fixed inset-0 m-auto w-full overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white text-slate-950 shadow-xl backdrop:bg-slate-950/60"
    >
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-5">
        <h2 id={titleId} className="min-w-0 text-base font-semibold">{title}</h2>
        <button
          type="button"
          aria-label={t.common.cancel}
          disabled={isSaving}
          onClick={onDismiss}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </header>
      <div className="p-4 sm:p-5">{children}</div>
    </dialog>
  );
}
