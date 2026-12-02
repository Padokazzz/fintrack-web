import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../components/ui/Alert";
import { useLanguage } from "../../lib/i18n/useLanguage";
import { refreshRecurrenceData } from "./recurrence-cache";
import { deferOccurrence, type Scheduled } from "./recurrences-service";

export function DeferOccurrenceButton({ item }: { item: Scheduled }) {
  const { t } = useLanguage();
  const client = useQueryClient();
  const defer = useMutation({
    mutationFn: () => deferOccurrence(item),
    onSuccess: () => refreshRecurrenceData(client),
  });

  if (item.type !== 2 || item.paymentDeferred) return null;

  return (
    <div className="space-y-2">
      <button type="button" disabled={defer.isPending} onClick={() => defer.mutate()}
        className="min-h-11 rounded-md border border-slate-300 px-3 text-sm font-medium disabled:opacity-50">
        {t.recurrences.deferPayment}
      </button>
      {defer.isError && <Alert variant="error">{t.recurrences.deferError}</Alert>}
    </div>
  );
}
