// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { api } from "../../lib/api";
import { LanguageProvider } from "../../lib/i18n/LanguageProvider";
import { TransactionsPage } from "./TransactionsPage";

vi.mock("../../lib/api", () => ({ api: { get: vi.fn() } }));
afterEach(cleanup);

function Address() {
  return <output data-testid="address">{useLocation().search}</output>;
}

it("restores the selected period and restarts pagination when filters change", async () => {
  localStorage.setItem("fintrack_language", "pt-BR");
  vi.mocked(api.get).mockImplementation(async (path) => ({
    data: path === "/Transactions/page" ? { items: [], page: 1, pageSize: 20, totalCount: 0 } : [],
  }));
  render(<QueryClientProvider client={new QueryClient()}><LanguageProvider>
    <MemoryRouter initialEntries={["/transactions?month=5&year=2025&type=1&page=2"]}>
      <TransactionsPage /><Address />
    </MemoryRouter>
  </LanguageProvider></QueryClientProvider>);

  await waitFor(() => expect(api.get).toHaveBeenCalledWith("/Transactions/page",
    { params: { month: 5, year: 2025, type: 1, categoryId: undefined, page: 2, pageSize: undefined } }));
  const select = screen.getByLabelText("Mês");
  expect((select as HTMLSelectElement).value).toBe("5");
  fireEvent.change(select, { target: { value: "6" } });
  expect(screen.getByTestId("address").textContent).toContain("month=6");
  expect(screen.getByTestId("address").textContent).not.toContain("page=");
});
