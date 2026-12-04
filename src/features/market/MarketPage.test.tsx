// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { api } from "../../lib/api";
import { LanguageProvider } from "../../lib/i18n/LanguageProvider";
import { MarketPage } from "./MarketPage";
import type { Quote } from "./market-data";

vi.mock("../../lib/api", () => ({ api: { get: vi.fn(), request: vi.fn() } }));
afterEach(cleanup);

it("retains the search and period when opening and closing asset details", async () => {
  localStorage.setItem("fintrack_language", "pt-BR");
  const data: Quote = {
    source: "CoinCap", symbol: "BTC", unit: "USD", value: 56000, name: "Bitcoin", category: "crypto",
    observedAt: "2026-12-03T15:00:00Z", fetchedAt: "2026-12-03T15:00:00Z",
    volume: null, stale: false, providerUnavailable: false, change24HoursPercent: -2,
    change7DaysPercent: 4, change30DaysPercent: null,
  };
  const indicator: Quote = { ...data, source: "BCB SGS", symbol: "TEST-IPCA", name: "IPCA mensal", category: "indicator",
    unit: "PCT_AM", change24HoursPercent: null, change7DaysPercent: null, volume: null };
  vi.mocked(api.get).mockImplementation(async (path) => ({ data: path === "/market" ? [data, indicator] :
    path === "/market/series" ? { points: [], low: null, high: null, observationCount: 0 } : [] }));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<LanguageProvider><QueryClientProvider client={client}>
    <MemoryRouter initialEntries={["/market?busca=Bitcoin&periodo=7d"]}><MarketPage /></MemoryRouter>
  </QueryClientProvider></LanguageProvider>);

  await screen.findByRole("button", { name: "Ver detalhes de BTC" });
  const period = screen.getByRole<HTMLSelectElement>("combobox", { name: "Período da listagem" });
  fireEvent.change(period, { target: { value: "1y" } });
  expect(period.value).toBe("1y");
  expect(api.get).toHaveBeenCalledWith("/market", { params: { days: 365 } });
  fireEvent.change(period, { target: { value: "7d" } });
  fireEvent.click(await screen.findByRole("button", { name: "Ver detalhes de BTC" }));
  expect(await screen.findByRole("heading", { name: "Bitcoin" })).toBeTruthy();
  expect(await screen.findAllByText("Sem observações desta métrica no período.")).toHaveLength(1);
  const coverage = screen.getByRole("group", { name: "Período do gráfico" });
  expect(coverage.querySelectorAll("button")).toHaveLength(1);
  expect(screen.getByRole("button", { name: "Máximo histórico" }).getAttribute("aria-pressed")).toBe("true");
  expect(api.get).toHaveBeenCalledWith("/market/series", expect.objectContaining({ params: { source: "CoinCap", symbol: "BTC", includeWindows: true, providerId: undefined } }));
  fireEvent.click(screen.getByRole("button", { name: "Voltar às cotações" }));
  expect((await screen.findByRole<HTMLInputElement>("textbox", { name: "Pesquisar" })).value).toBe("Bitcoin");
  expect(screen.getByRole("button", { name: "7 dias" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.change(screen.getByRole("textbox", { name: "Pesquisar" }), { target: { value: "" } });
  for (const symbol of ["BTC", "TEST-IPCA"]) {
    const row = (await screen.findByRole("button", { name: `Ver detalhes de ${symbol}` })).closest("li");
    expect(row?.children).toHaveLength(4);
    expect(row?.querySelector('[aria-label="Variação em 7 dias"]')).toBeTruthy();
    expect(row?.textContent).toContain("Vol. Indisponível");
  }
});

it("keeps saved crypto visible when the provider is unavailable", async () => {
  const data: Quote = {
    source: "CoinCap", symbol: "BTC", unit: "USD", value: 56000, category: "crypto",
    observedAt: "2026-12-03T15:00:00Z", fetchedAt: "2026-12-03T15:00:00Z",
    volume: null, stale: true, providerUnavailable: true, change24HoursPercent: null,
    change7DaysPercent: null, change30DaysPercent: null,
  };
  vi.mocked(api.get).mockImplementation(async (path) => ({
    data: path === "/market" || path === "/market/public-quotes" ? [data] : [],
  }));
  const client = new QueryClient();
  render(<LanguageProvider><QueryClientProvider client={client}>
    <MemoryRouter><MarketPage /></MemoryRouter>
  </QueryClientProvider></LanguageProvider>);
  await screen.findByRole("heading", { name: "Criptomoedas em destaque" });
  expect(screen.getAllByText(/Último valor ·/)).toHaveLength(2);
});
