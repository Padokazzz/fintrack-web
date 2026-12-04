// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../lib/api";
import { InvestmentsPage } from "./InvestmentsPage";

vi.mock("../../lib/api", () => ({ api: { get: vi.fn(), post: vi.fn() } }));

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><InvestmentsPage /></QueryClientProvider>);
}

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

describe("InvestmentsPage", () => {
  it("shows loading followed by the empty state", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] });
    renderPage();
    expect(screen.getByRole("status").textContent).toMatch(/Carregando/);
    expect(await screen.findByText("Nenhum ativo cadastrado.")).toBeTruthy();
  });

  it("submits the form and refreshes the portfolio", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] });
    vi.mocked(api.post).mockResolvedValue({ data: {} });
    renderPage();
    await screen.findByText("Nenhum ativo cadastrado.");
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Fundo testado" } });
    fireEvent.change(screen.getByLabelText("Símbolo"), { target: { value: "TEST" } });
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar ativo" }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/investments", {
      name: "Fundo testado", symbol: "TEST", currency: "BRL", class: 1,
    }));
    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(2));
  });

  it("shows a request failure", async () => {
    vi.mocked(api.get).mockRejectedValue(new Error("network"));
    renderPage();
    expect((await screen.findByRole("alert")).textContent).toMatch(/Não foi possível/);
  });
});
