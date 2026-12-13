// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LanguageProvider } from "../../../lib/i18n/LanguageProvider";
import { api } from "../../../lib/api";
import { saveDesktopCsv } from "../../../lib/platform/desktop";
import { CsvExportButton } from "./CsvExportButton";

vi.mock("../../../lib/api", () => ({ api: { post: vi.fn(), get: vi.fn() } }));
vi.mock("../../../lib/platform/desktop", () => ({
  isDesktop: true,
  isNativeMobile: false,
  saveDesktopCsv: vi.fn(),
}));

function renderExport() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  localStorage.setItem("fintrack_language", "pt-BR");
  render(
    <LanguageProvider>
      <QueryClientProvider client={client}><CsvExportButton month={1} year={2025} /></QueryClientProvider>
    </LanguageProvider>,
  );
}

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

it("polls a pending export and downloads the ready report", async () => {
  const reportId = "report-1";
  const file = new Blob(["date,description"]);
  vi.mocked(api.post).mockResolvedValue({ status: 202, data: { reportId, status: "pending" } });
  vi.mocked(api.get)
    .mockResolvedValueOnce({ data: { reportId, status: "pending" } })
    .mockResolvedValueOnce({ data: { reportId, status: "ready" } })
    .mockResolvedValueOnce({ data: file });
  renderExport();

  fireEvent.click(screen.getByRole("button", { name: "Exportar mês em CSV" }));
  expect(await screen.findByRole("button", { name: "Preparando CSV…" })).toHaveProperty("disabled", true);
  fireEvent.click(await screen.findByRole("button", { name: "Baixar CSV" }, { timeout: 4000 }));

  await waitFor(() => expect(saveDesktopCsv).toHaveBeenCalledWith(file, 2025, 1));
  expect(api.post).toHaveBeenCalledWith("/reports/csv-exports", { month: 1, year: 2025 });
  expect(api.get).toHaveBeenLastCalledWith("/reports/csv-exports/report-1/file", { responseType: "blob" });
});

it("uses the synchronous export when the API does not offer asynchronous exports", async () => {
  const file = new Blob(["date,description"]);
  vi.mocked(api.post).mockRejectedValue({ isAxiosError: true, response: { status: 404 } });
  vi.mocked(api.get).mockResolvedValue({ data: file });
  renderExport();

  fireEvent.click(screen.getByRole("button", { name: "Exportar mês em CSV" }));
  await waitFor(() => expect(saveDesktopCsv).toHaveBeenCalledWith(file, 2025, 1));
  expect(api.get).toHaveBeenCalledWith("/reports/transactions.csv", {
    params: { month: 1, year: 2025 }, responseType: "blob",
  });
});
