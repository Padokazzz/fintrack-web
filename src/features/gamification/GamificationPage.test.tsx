// @vitest-environment jsdom
import axios from "axios";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { api } from "../../lib/api";
import { LanguageProvider } from "../../lib/i18n/LanguageProvider";
import { DailyMissionsSummary } from "./DailyMissionsSummary";
import { GamificationPage } from "./GamificationPage";

vi.mock("../../lib/api", () => ({ api: { get: vi.fn(), post: vi.fn() } }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.useRealTimers();
});

const mission = {
  id: "inflation", category: "learning", title: "Entenda a inflação", purpose: "Conheça o poder de compra.",
  minutes: 2, points: 10, route: null, criterion: "Responder corretamente.",
  lesson: { explanation: "Os preços sobem.", example: "R$ 100 compram menos.", question: "O poder de compra muda?", choices: ["Aumenta", "Diminui"] },
};

function showPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter><GamificationPage /></MemoryRouter></QueryClientProvider>);
}

it("supports an incorrect attempt followed by a valid answer and refreshes XP", async () => {
  let completed = false;
  const feedback = { correctAnswer: "Diminui", explanation: "Com a mesma renda, é possível comprar menos." };
  const error = new axios.AxiosError("Resposta incorreta", undefined, undefined, undefined, {
    data: { feedback }, status: 422, statusText: "Unprocessable Entity", headers: {}, config: { headers: new axios.AxiosHeaders() },
  });
  vi.mocked(api.get).mockImplementation(async () => ({ data: {
    day: "2026-12-04", xp: completed ? 10 : 0, level: 1, progressToNextLevel: completed ? 10 : 0,
    missions: [{ ...mission, completed, feedback: completed ? feedback : null }], achievements: [],
    badges: completed ? [{
      id: "daily-trio", track: "daily", title: "Trio do dia", criterion: "Conclua as três missões.",
      progress: 3, target: 3, unlockedAt: "2026-12-04T12:00:00Z", earnedAt: "2026-12-04T12:00:00Z",
    }] : [],
    history: completed ? [
      { key: "mission:done:inflation", activity: "inflation", title: mission.title, points: 10, occurredAt: "2026-12-04T12:00:00Z" },
    ] : [],
  } }));
  vi.mocked(api.post).mockRejectedValueOnce(error).mockImplementationOnce(async () => {
    completed = true;
    return { data: { awarded: true, feedback } };
  });

  showPage();
  await screen.findByText("Missão em destaque");
  const submit = screen.getByRole<HTMLButtonElement>("button", { name: "Conferir resposta" });
  expect(submit.disabled).toBe(true);
  fireEvent.click(screen.getByRole("radio", { name: "Aumenta" }));
  fireEvent.click(submit);
  const incorrect = await screen.findByRole("alert");
  expect(incorrect.textContent).toContain("Resposta incorreta");
  expect(incorrect.textContent).toContain(feedback.correctAnswer);
  expect(incorrect.textContent).toContain(feedback.explanation);
  fireEvent.click(screen.getByRole("radio", { name: "Diminui" }));
  fireEvent.click(submit);

  await screen.findByText("Nível 1 · 10 XP");
  expect(api.post).toHaveBeenLastCalledWith("/gamification/missions/inflation/complete", { answer: 1, day: "2026-12-04", reviewId: undefined, reviewVersion: undefined });
  const done = within(screen.getByRole("region", { name: "Concluídas hoje" }));
  expect(done.getByText("1 de 1 missões concluídas")).toBeTruthy();
  expect(done.getByRole("status").textContent).toContain("Resposta correta");
  expect(done.getByRole("status").textContent).toContain(feedback.explanation);
  expect(screen.getByRole("heading", { name: "Novo emblema conquistado" })).toBeTruthy();
});

it("keeps existing XP visible when no mission is currently available", async () => {
  vi.mocked(api.get).mockResolvedValue({ data: {
    day: "2026-12-04", xp: 115, level: 2, progressToNextLevel: 15, missions: [], achievements: [], history: [],
  } });
  showPage();
  await screen.findByText("Nível 2 · 115 XP");
  expect(screen.getByText(/Nenhuma missão disponível/)).toBeTruthy();
  expect(screen.queryByText(/Registrar acesso/)).toBeNull();
});


it("shows unlocked badges and the requirements for badges still in progress", async () => {
  vi.mocked(api.get).mockResolvedValue({ data: {
    day: "2026-12-04", xp: 125, level: 2, progressToNextLevel: 25, missions: [], achievements: [], history: [],
    badges: [
      { id: "level-two", track: "levels", title: "Nível 2", criterion: "Acumule 100 XP.", progress: 2, target: 2, unlockedAt: "2026-12-04T12:00:00Z", earnedAt: "2026-12-04T12:00:00Z" },
      { id: "market-explorer", track: "market", title: "Radar do mercado", criterion: "Conclua três missões diferentes.", progress: 1, target: 3, unlockedAt: null },
    ],
  } });
  showPage();
  const badges = within(await screen.findByRole("region", { name: "Emblemas" }));
  expect(badges.getByText("1 conquistado")).toBeTruthy();
  fireEvent.change(badges.getByRole("combobox", { name: "Trilha" }), { target: { value: "levels" } });
  expect(badges.getByText(/Conquistado em/)).toBeTruthy();
  fireEvent.change(badges.getByRole("combobox", { name: "Trilha" }), { target: { value: "market" } });
  expect(badges.getByRole("progressbar", { name: "Progresso em Radar do mercado" }).getAttribute("value")).toBe("1");
});

it("gives dashboard users direct access to today’s missions and their current progress", async () => {
  localStorage.setItem("fintrack_language", "pt-BR");
  vi.mocked(api.get).mockResolvedValue({ data: {
    missions: [{ completed: true }, { completed: false }, { completed: false }],
  } });
  const client = new QueryClient();
  render(<QueryClientProvider client={client}><LanguageProvider><MemoryRouter>
    <DailyMissionsSummary />
  </MemoryRouter></LanguageProvider></QueryClientProvider>);
  await screen.findByText("1 de 3 concluídas hoje");
  expect(screen.getByRole("link", { name: "Ver missões de hoje" }).getAttribute("href")).toBe("/gamification");
});


it("requires explicit confirmation for the financial record shown by the mission", async () => {
  vi.mocked(api.get).mockResolvedValue({ data: {
    day: "2026-12-04", xp: 0, level: 1, progressToNextLevel: 0, achievements: [], history: [],
    missions: [{ ...mission, id: "review-transaction", route: "/transactions", lesson: null,
      reviewTarget: { id: "record-id", version: "record-version", title: "Feira", category: "Alimentação", type: "Despesa", amount: 55, target: null } }],
  } });
  vi.mocked(api.post).mockResolvedValue({ data: { awarded: true } });
  showPage();
  await screen.findByText("Feira");
  const button = screen.getByRole<HTMLButtonElement>("button", { name: "Confirmar revisão" });
  expect(button.disabled).toBe(true);
  fireEvent.click(screen.getByRole("checkbox", { name: "Conferi os dados acima." }));
  fireEvent.click(button);
  await waitFor(() => expect(api.post).toHaveBeenCalledWith("/gamification/missions/review-transaction/complete", {
    answer: null, reviewId: "record-id", reviewVersion: "record-version", day: "2026-12-04",
  }));
});

it("refreshes an open missions page when the server's daily period ends", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-05T02:59:59Z"));
  const common = { xp: 35, level: 1, progressToNextLevel: 35, achievements: [], history: [] };
  vi.mocked(api.get).mockResolvedValueOnce({ data: {
    ...common, day: "2026-12-04", resetsAt: "2026-12-05T03:00:00Z",
    missions: [{ ...mission, title: "Missão de ontem", completed: false }],
  } }).mockResolvedValue({ data: {
    ...common, day: "2026-12-05", resetsAt: "2026-12-06T03:00:00Z",
    missions: [{ ...mission, title: "Missão do novo dia", completed: false }],
  } });
  showPage();
  await act(async () => { await vi.advanceTimersByTimeAsync(10); });
  expect(screen.getByText("Missão de ontem")).toBeTruthy();
  await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  expect(screen.queryByText("Missão de ontem")).toBeNull();
  expect(screen.getByText("Missão do novo dia")).toBeTruthy();
  expect(screen.getByText("Nível 1 · 35 XP")).toBeTruthy();
});
