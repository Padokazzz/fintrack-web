import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";

export type BadgeTrack = "daily" | "habits" | "finances" | "learning" | "market" | "planning" | "goals" | "levels";

export type Badge = {
  id: string;
  title: string;
  criterion: string;
  track: BadgeTrack;
  progress: number;
  target: number;
  unlockedAt: string | null;
  earnedAt: string | null;
};

export type Feedback = { correctAnswer: string; explanation: string };

export type Mission = {
  id: string;
  category: "finances" | "learning" | "market" | "goals";
  title: string;
  purpose: string;
  minutes: number;
  points: number;
  lesson: { question: string; explanation: string; example: string; choices: string[] } | null;
  route: string | null;
  criterion: string;
  completed: boolean;
  review: boolean;
  feedback: Feedback | null;
  reviewTarget: {
    id: string; title: string; category: string; amount: number; date: string | null; target: number | null;
    type: string; version: string;
  } | null;
};
type Activity = { activity: string; occurredAt: string };
type Overview = {
  day: string;
  resetsAt: string;
  xp: number;
  level: number;
  progressToNextLevel: number;
  missions: Mission[];
  achievements: Activity[];
  badges: Badge[];
  history: (Activity & { key: string; title: string | null; points: number })[];
};

export const progressKey = ["gamification"];

export function useMissionOverview() {
  const client = useQueryClient();
  const overview = useQuery({
    queryKey: progressKey,
    queryFn: async () => (await api.get<Overview>("/gamification")).data,
    refetchInterval: 60_000,
    staleTime: 20_000,
  });
  const resetsAt = overview.data?.resetsAt;
  useEffect(() => {
    if (!resetsAt) return;
    const delay = Date.parse(resetsAt) - Date.now();
    if (delay <= 0) return;
    const timer = window.setTimeout(() => void client.invalidateQueries({ queryKey: progressKey }), delay);
    return () => window.clearTimeout(timer);
  }, [client, resetsAt]);
  return overview;
}

const localDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });

export function badgesEarnedToday(data: Overview | undefined) {
  if (!data?.badges?.length) return [];
  const day = localDay.format(new Date(`${data.day}T12:00:00Z`));
  return (data.badges ?? []).filter((badge) => badge.earnedAt && localDay.format(new Date(badge.earnedAt)) === day);
}

export function nextBadge(badges: Badge[]) {
  return badges.filter((badge) => !badge.unlockedAt)
    .sort((left, right) => right.progress / right.target - left.progress / left.target)[0];
}
