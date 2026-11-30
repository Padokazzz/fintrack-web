// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { LanguageProvider } from "../../../lib/i18n/LanguageProvider";
import { AccountForm } from "./AccountForm";

afterEach(cleanup);

test("starts with an empty optional balance and accepts creating an account without entering it", async () => {
  const submit = vi.fn();
  render(
    <LanguageProvider>
      <AccountForm submitLabel="Salvar conta" isSubmitting={false} onSubmit={submit} />
    </LanguageProvider>,
  );

  const balance = screen.getByRole<HTMLInputElement>("spinbutton");
  expect(balance.value).toBe("");
  expect(balance.placeholder).toMatch(/0[,.]00/);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Banco Exemplo" } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar conta" }));
  await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
  expect(submit.mock.calls[0][0]).toMatchObject({ name: "Banco Exemplo", initialBalance: undefined });
});
