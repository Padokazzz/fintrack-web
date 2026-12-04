// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it } from "vitest";
import { LanguageProvider } from "../../../lib/i18n/LanguageProvider";
import { GettingStarted } from "./GettingStarted";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it("keeps the guide optional and remembers that it was hidden", () => {
  localStorage.setItem("fintrack_language", "pt-BR");
  const view = <MemoryRouter><LanguageProvider><GettingStarted eligible /></LanguageProvider></MemoryRouter>;
  const { unmount } = render(view);
  expect(screen.getByRole("link", { name: "Registrar receita" }).getAttribute("href")).toBe("/transactions?new=income");
  fireEvent.click(screen.getByRole("button", { name: "Ocultar" }));
  unmount();
  render(view);
  expect(screen.queryByRole("link", { name: "Registrar receita" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Mostrar" }));
  expect(screen.getByRole("link", { name: "Conhecer o orçamento" }).getAttribute("href")).toBe("/dashboard#budget");
});
