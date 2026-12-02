// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../../../lib/api";
import { LanguageProvider } from "../../../lib/i18n/LanguageProvider";
import { QuickExpense } from "./QuickExpense";

beforeEach(() => {
  // jsdom exposes the element but does not implement the native dialog methods.
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true; } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false; } },
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});

const bank = { type: 1, choice: /Nova conta bancária|New bank account/, nameLabel: /Nome do banco|Bank or account name/, save: /Criar conta bancária|Add bank account/ };
const creditCard = { type: 4, choice: /Novo cartão de crédito|New credit card/, nameLabel: /Nome do cartão|Card name/, save: /Cadastrar cartão|Add credit card/ };
const cash = { type: 3, choice: /Nova carteira em dinheiro|New cash wallet/, nameLabel: /Nome da carteira|Wallet name/, save: /Criar carteira|Add cash wallet/ };

test.each([
  { ...bank, existingAccount: false },
  { ...creditCard, existingAccount: false },
  { ...cash, existingAccount: false },
  { ...creditCard, existingAccount: true },
  { ...bank, existingAccount: true },
])("adds type $type in the expense dialog and preserves the draft (existing account: $existingAccount)", async ({ type, choice, nameLabel, save, existingAccount }) => {
  const account = { id: "7932a953-a6a3-4a46-89cd-467b882fa08f", name: "Minha conta", type };
  const category = { id: "d3ef63df-6686-4f79-a871-14b54c8465a5", name: "Mercado", type: 2 };
  let accounts: typeof account[] = existingAccount
    ? [{ id: "74b7fffe-fafe-48ed-9b51-eea04de1822a", name: "Conta existente", type: 1 }]
    : [];
  let categories: typeof category[] = [];
  vi.spyOn(api, "get").mockImplementation(async (url) => ({
    data: url === "/Accounts" ? accounts : categories,
  }));
  const post = vi.spyOn(api, "post").mockImplementation(async (url) => {
    if (url === "/Accounts") {
      accounts = [...accounts, account];
      return { data: account };
    }
    if (url === "/Categories") {
      categories = [category];
      return { data: category };
    }
    return { data: {} };
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><LanguageProvider><QuickExpense /></LanguageProvider></QueryClientProvider>);

  fireEvent.click(await screen.findByRole("button", {
    name: existingAccount ? /Registrar gasto|Record expense/ : /Registrar primeira despesa|Record your first expense/,
  }));
  const dialog = within(await screen.findByRole("dialog", { name: /Novo lançamento|New entry/ }));
  if (existingAccount) {
    fireEvent.click(await dialog.findByRole("button", { name: /Cadastrar conta, cartão ou carteira|Add an account, card, or wallet/ }));
  }
  expect(await dialog.findByRole("button", { name: bank.choice })).toBeTruthy();
  expect(await dialog.findByRole("button", { name: creditCard.choice })).toBeTruthy();
  const description = await dialog.findByRole("textbox");
  fireEvent.change(description, { target: { value: "Compra semanal" } });
  const amount = dialog.getByRole<HTMLInputElement>("spinbutton");
  expect(amount.value).toBe("");
  expect(amount.placeholder).toMatch(/125[,.]50/);
  fireEvent.change(amount, { target: { value: "45.25" } });

  fireEvent.click(dialog.getByRole("button", { name: choice }));
  fireEvent.change(dialog.getByLabelText(nameLabel), { target: { value: account.name } });
  if (type === 4) expect(dialog.queryByLabelText(/Saldo atual|Current balance/)).toBeNull();
  fireEvent.click(dialog.getByRole("button", { name: save }));
  await waitFor(() => expect(dialog.getByRole<HTMLSelectElement>("combobox", { name: /Forma de pagamento|Payment method/ }).value).toBe(account.id));
  expect(post).toHaveBeenCalledWith("/Accounts", { name: account.name, type, initialBalance: 0 });

  fireEvent.click(dialog.getByRole("button", { name: /Criar categoria|Add category/ }));
  fireEvent.change(dialog.getByLabelText(/Nome da categoria|Category name/), { target: { value: "Mercado" } });
  fireEvent.click(dialog.getByRole("button", { name: /Criar categoria|Add category/ }));
  await waitFor(() => expect((dialog.getByRole("combobox", { name: /^(Categoria|Category)$/ }) as HTMLSelectElement).value).toBe(category.id));

  fireEvent.click(dialog.getByRole("button", { name: /Salvar lançamento|Save entry/ }));
  expect(await screen.findByText(/Lançamento salvo|Entry saved/)).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(post).toHaveBeenLastCalledWith("/Transactions", expect.objectContaining({
    description: "Compra semanal", amount: 45.25, type: 2, accountId: account.id, categoryId: category.id,
  }));
});
