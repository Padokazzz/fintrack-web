import { useMutation, useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Alert } from "../../../components/ui/Alert";
import { useLanguage } from "../../../lib/i18n/useLanguage";
import { isNativeMobile } from "../../../lib/platform/desktop";
import { downloadTransactions, getCsvExport, requestCsvExport } from "../summaries-service";

export function CsvExportButton({ month, year }: { month: number; year: number }) {
  const labels = useLanguage().t.categoryReport;
  const request = useMutation({
    mutationFn: async () => {
      const result = await requestCsvExport(month, year);
      if (result === null) await downloadTransactions(month, year);
      return result;
    },
  });
  const reportId = request.data?.reportId;
  const report = useQuery({
    queryKey: ["csv-export", reportId],
    enabled: reportId !== undefined,
    queryFn: ({ signal }) => getCsvExport(reportId!, signal),
    refetchInterval: ({ state }) => state.status !== "error" && state.data?.status === "pending" ? 1500 : false,
  });
  const download = useMutation({
    mutationFn: (id: string) => downloadTransactions(month, year, id),
  });

  if (isNativeMobile) return null;

  const pending = request.isPending || (reportId !== undefined && !report.isError
    && (report.isPending || report.data?.status === "pending"));
  const ready = report.data?.status === "ready" && !report.isError;

  return (
    <div className="space-y-1">
      <button type="button"
        onClick={() => ready && reportId ? download.mutate(reportId) : request.mutate()}
        disabled={pending || download.isPending}
        className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-300 px-3 text-sm font-medium disabled:opacity-50">
        <Download className="h-4 w-4" />
        <span aria-live="polite">{pending ? labels.exportPending : ready ? labels.exportReady : labels.export}</span>
      </button>
      {(request.isError || report.isError || report.data?.status === "failed" || download.isError)
        && <Alert variant="error">{labels.exportError}</Alert>}
    </div>
  );
}
