import { isAxiosError } from "axios";
import { isDesktop, saveDesktopCsv } from "../../lib/platform/desktop";
import { api } from "../../lib/api";
import type { MonthlySummary, OverallBalance } from "./types";

export async function getMonthlySummary(
  month: number,
  year: number
) {
  const response = await api.get<MonthlySummary>(
    "/Summaries/monthly",
    {
      params: {
        month,
        year,
      },
    }
  );

  return response.data;
}

export async function getOverallBalance() {
  const response = await api.get<OverallBalance>(
    "/Summaries/overall-balance"
  );

  return response.data;
}

type CategoryTotal = {
  categoryId: string;
  categoryName: string;
  type: 1 | 2;
  total: number;
  count: number;
};

export async function getCategoryTotals(month: number, year: number, type: 1 | 2) {
  const { data } = await api.get<CategoryTotal[]>("/reports/categories", { params: { month, year, type } });
  return data;
}

const exportsPath = "/reports/csv-exports";

type CsvExport = { reportId: string; status: "pending" | "ready" | "failed" };

export async function requestCsvExport(month: number, year: number): Promise<CsvExport | null> {
  try {
    const response = await api.post<CsvExport>(exportsPath, { month, year });
    if (response.status !== 202 || typeof response.data.reportId !== "string") {
      throw new Error("Unexpected CSV export response");
    }
    return response.data;
  } catch (error) {
    if (isAxiosError(error) && [404, 503].includes(error.response?.status ?? 0)) return null;
    throw error;
  }
}

export async function getCsvExport(reportId: string, signal: AbortSignal) {
  const { data } = await api.get<CsvExport>(`${exportsPath}/${reportId}`, { signal });
  return data;
}

export async function downloadTransactions(month: number, year: number, reportId?: string) {
  const path = reportId ? `${exportsPath}/${reportId}/file` : "/reports/transactions.csv";
  const { data } = await api.get<Blob>(path, {
    responseType: "blob",
    ...(reportId ? {} : { params: { month, year } }),
  });
  if (isDesktop) {
    await saveDesktopCsv(data, year, month);
    return;
  }

  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `fintrack-${year}-${String(month).padStart(2, "0")}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
