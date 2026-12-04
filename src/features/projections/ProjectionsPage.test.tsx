// @vitest-environment jsdom
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { api } from "../../lib/api";
import { ProjectionsPage } from "./ProjectionsPage";

vi.mock("../../lib/api", () => ({ api: { post: vi.fn(), get: vi.fn() } }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

it("sends explicit assumptions and displays the scenario returned by the API", async () => {
  vi.mocked(api.post).mockResolvedValue({
    data: [{
      name: "Conservative", annualPercent: 0, projectedNominal: 200, projectedReal: 200,
      totalContributed: 200, estimatedNetGains: 0, monthsToTarget: 3,
      requiredContribution: 50, targetGap: 50,
    }],
  });
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><ProjectionsPage /></MemoryRouter></QueryClientProvider>);
  const advanced = screen.getByText(/Opções avançadas/).closest("summary");
  if (!advanced) throw new Error("Opções avançadas indisponíveis");
  expect(advanced.parentElement?.hasAttribute("open")).toBe(false);
  fireEvent.click(advanced);
  expect(advanced.parentElement?.hasAttribute("open")).toBe(true);
  fireEvent.change(screen.getByLabelText("Frequência de aporte"), { target: { value: "2" } });
  fireEvent.change(screen.getByLabelText("Capitalização"), { target: { value: "simple" } });
  fireEvent.change(screen.getByLabelText("Inflação (% ao ano)"), { target: { value: "3" } });
  for (const [label, value] of [
    ["Valor inicial (R$)", "100"],
    ["Aporte por período (R$)", "50"],
    ["Prazo (meses)", "2"],
    ["Valor da meta (R$)", "250"],
    ["Taxa conservadora (% ao ano)", "0"],
    ["Taxa intermediária (% ao ano)", "5"],
    ["Taxa otimista (% ao ano)", "10"],
  ]) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }

  fireEvent.click(screen.getByRole("button", { name: "Simular" }));
  expect(await screen.findByRole("heading", { name: "Conservador" })).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Prazo (meses)"), { target: { value: "3" } });
  expect(screen.getByText(/Os cartões mostram a simulação anterior/)).toBeTruthy();
  expect(api.post).toHaveBeenCalledWith("/projections", {
    initialAmount: 100, contribution: 50, months: 2, target: 250,
    conservativeAnnualPercent: 0, intermediateAnnualPercent: 5, optimisticAnnualPercent: 10,
    annualInflationPercent: 3, annualFeePercent: 0, gainsTaxPercent: 0, contributionInterval: 2, compound: false,
  });
});


it("prefills an existing goal through the authenticated goals API", async () => {
  vi.mocked(api.get).mockResolvedValue({ data: [{ id: "goal-a", name: "Reserva", target: 1200, dueDate: null }] });
  render(<QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={["/projections?goal=goal-a"]}><ProjectionsPage /></MemoryRouter>
  </QueryClientProvider>);
  expect(await screen.findByRole("link", { name: "Reserva" })).toBeTruthy();
  expect((screen.getByLabelText("Valor da meta (R$)") as HTMLInputElement).value).toBe("1200");
});


it("runs a basic simulation without opening advanced options or requiring a goal", async () => {
  vi.mocked(api.post).mockResolvedValue({ data: [{
    name: "Intermediate", annualPercent: 5, projectedNominal: 800, projectedReal: 800,
    totalContributed: 700, estimatedNetGains: 100, monthsToTarget: 0, requiredContribution: 0, targetGap: -800,
  }] });
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><ProjectionsPage /></MemoryRouter></QueryClientProvider>);
  const details = screen.getByText(/Opções avançadas/).closest("details");
  expect(details?.open).toBe(false);
  fireEvent.change(screen.getByLabelText("Aporte mensal (R$)"), { target: { value: "200" } });
  fireEvent.click(screen.getByRole("button", { name: "Simular" }));
  expect(await screen.findByRole("heading", { name: "Resultado em 12 meses" })).toBeTruthy();
  expect(screen.queryByText("Diferença para a meta")).toBeNull();
  expect(details?.open).toBe(false);
  expect(api.post).toHaveBeenCalledWith("/projections", {
    initialAmount: 0, contribution: 200, months: 12, target: 0, contributionInterval: 1, compound: true,
    conservativeAnnualPercent: 0, intermediateAnnualPercent: 5, optimisticAnnualPercent: 10,
    annualInflationPercent: 0, annualFeePercent: 0, gainsTaxPercent: 0,
  });
});
