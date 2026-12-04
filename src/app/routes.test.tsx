// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, expect, test } from "vitest";
import { LanguageProvider } from "../lib/i18n/LanguageProvider";
import { routes } from "./routes";
import { RouteErrorPage } from "./RouteErrorPage";

afterEach(cleanup);

test("unknown paths show the FinTrack 404 and a link home", async () => {
  const router = createMemoryRouter(routes, { initialEntries: ["/uma/pagina/inexistente"] });
  render(<LanguageProvider><RouterProvider router={router} /></LanguageProvider>);
  expect(await screen.findByRole("heading", { name: /Página não encontrada|Page not found/ })).toBeTruthy();
  expect(screen.getByRole("link", { name: /Voltar ao início|Back to home/ }).getAttribute("href")).toBe("/");
});

test("a missing lazy module shows a recovery action without exposing the error URL", async () => {
  localStorage.setItem("fintrack_language", "pt-BR");
  const router = createMemoryRouter([{
    path: "/journal",
    loader: () => { throw new TypeError("Failed to fetch dynamically imported module: /assets/JournalPage-old.js"); },
    errorElement: <RouteErrorPage />,
    HydrateFallback: () => null,
  }], { initialEntries: ["/journal"] });
  render(<LanguageProvider><RouterProvider router={router} /></LanguageProvider>);
  expect(await screen.findByRole("button", { name: "Recarregar página" })).toBeTruthy();
  expect(screen.queryByText(/JournalPage-old/)).toBeNull();
});
