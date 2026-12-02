// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import { api } from "../../lib/api";
import { LanguageProvider } from "../../lib/i18n/LanguageProvider";
import { UpcomingRecurrences } from "./UpcomingRecurrences";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test("confirms the actual amount for a pending bill without leaving the dashboard", async () => {
  let pending = true;
  vi.spyOn(api, "get").mockImplementation(async () => ({
    data: {
      today: "2026-11-27", through: "2026-12-27",
      accounts: [{ id: "bank", name: "Banco" }],
      items: [...(pending ? [{
        ruleId: "internet", date: "2026-11-27", description: "Internet", accountId: "bank", type: 2,
        amount: 90, pending: true, automatic: false,
      }] : []), {
        ruleId: "internet", date: "2026-12-27", description: "Internet", accountId: "bank", type: 2,
        amount: 90, pending: false, automatic: false,
      }],
    },
  }));
  const post = vi.spyOn(api, "post").mockImplementation(async () => {
    pending = false;
    return { status: 204 };
  });
  render(<QueryClientProvider client={new QueryClient()}>
    <MemoryRouter><LanguageProvider><UpcomingRecurrences /></LanguageProvider></MemoryRouter>
  </QueryClientProvider>);

  const amount = await screen.findByRole("spinbutton");
  expect(screen.getAllByText("Internet")).toHaveLength(1);
  fireEvent.change(amount, { target: { value: "94.50" } });
  fireEvent.click(screen.getByRole("button", { name: /Confirmar lançamento|Confirm transaction/ }));
  expect(await screen.findByText(/Lançamento confirmado|Entry confirmed/)).toBeTruthy();
  expect(await screen.findByRole("button", { name: /Editar parcelas futuras|Edit future installments/ })).toBeTruthy();
  expect(screen.getAllByText("Internet")).toHaveLength(1);
  expect(post).toHaveBeenCalledWith("/recurrences/internet/occurrences/2026-11-27/confirm", { amount: 94.5 });
});

test("counts overdue installments without showing the same bill twice", async () => {
  const internet = { ruleId: "internet", description: "Internet", accountId: "bank", type: 2, amount: 90 };
  vi.spyOn(api, "get").mockResolvedValue({
    data: {
      today: "2026-12-02", through: "2027-01-01",
      accounts: [{ id: "bank", name: "Banco" }],
      items: [
        { ...internet, date: "2026-10-30", pending: true, paymentDeferred: true },
        { ...internet, date: "2026-11-30", pending: true, paymentDeferred: true },
        { ...internet, date: "2026-12-30", pending: true, paymentDeferred: true },
      ],
    },
  });
  render(<QueryClientProvider client={new QueryClient()}>
    <MemoryRouter><LanguageProvider><UpcomingRecurrences /></LanguageProvider></MemoryRouter>
  </QueryClientProvider>);

  expect(await screen.findByText(/2 parcelas em atraso|2 overdue installments/)).toBeTruthy();
  expect(screen.getAllByText("Internet")).toHaveLength(1);
  expect(screen.getByRole("button", { name: /Registrar pagamento|Record payment/ })).toBeTruthy();
});
