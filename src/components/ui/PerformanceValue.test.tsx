// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { LanguageProvider } from "../../lib/i18n/LanguageProvider";
import { PerformanceValue } from "./PerformanceValue";

it("communicates signed changes and missing observations in Brazilian Portuguese", () => {
  localStorage.setItem("fintrack_language", "pt-BR");
  render(<LanguageProvider>
    <PerformanceValue value={4.25} />
    <PerformanceValue value={-2.18} />
    <PerformanceValue value={0} />
    <PerformanceValue value={null} />
  </LanguageProvider>);
  expect(screen.getByText("Positivo")).toBeTruthy();
  expect(screen.getByText("+4,25%")).toBeTruthy();
  expect(screen.getByText("Negativo")).toBeTruthy();
  expect(screen.getByText("-2,18%")).toBeTruthy();
  expect(screen.getByText("0,00%")).toBeTruthy();
  expect(screen.getByText("Indisponível")).toBeTruthy();
});
