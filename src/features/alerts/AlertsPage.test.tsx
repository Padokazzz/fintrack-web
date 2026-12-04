// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { api } from "../../lib/api";
import { AlertsPage } from "./AlertsPage";

vi.mock("../../lib/api", () => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

it("uses the quote source and submits a price drop as a signed percentage", async () => {
  vi.mocked(api.get).mockImplementation(async path => ({
    data: path === "/market/public-quotes" ? [{ source: "CoinCap", symbol: "BTC" }] : { alerts: [], history: [] },
  }));
  vi.mocked(api.post).mockResolvedValue({});
  const client = new QueryClient();
  render(<QueryClientProvider client={client}><MemoryRouter><AlertsPage /></MemoryRouter></QueryClientProvider>);

  fireEvent.change(screen.getByLabelText("Tipo de alerta"), { target: { value: "1" } });
  fireEvent.change(await screen.findByLabelText("Ativo"), { target: { value: "CoinCap/BTC" } });
  fireEvent.change(screen.getByLabelText("Condição"), { target: { value: "below" } });
  fireEvent.change(screen.getByLabelText("Percentual (%)"), { target: { value: "5" } });
  fireEvent.click(screen.getByRole("button", { name: "Criar alerta" }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith("/market/alerts", {
    source: "CoinCap", symbol: "BTC", kind: 1, above: false, threshold: -5,
  }));
});
