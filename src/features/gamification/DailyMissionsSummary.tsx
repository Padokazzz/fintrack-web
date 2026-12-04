import { ArrowRight, CalendarCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "../../lib/i18n/useLanguage";
import { badgesEarnedToday, nextBadge, useMissionOverview } from "./mission-overview";

export function DailyMissionsSummary() {
  const { language, t } = useLanguage();
  const pt = language === "pt-BR";
  const { data } = useMissionOverview();
  const completed = data?.missions.filter((mission) => mission.completed).length;
  const total = data?.missions.length;
  const earned = badgesEarnedToday(data);
  const upcoming = nextBadge(data?.badges ?? []);
  const allDone = total === 3 && completed === total;

  return <section aria-labelledby="daily-missions-title"
    className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-emerald-900 p-4 text-white">
    <CalendarCheck aria-hidden="true" className="size-6 shrink-0" />
    <div className="min-w-0 flex-1">
      <h2 id="daily-missions-title" className="font-semibold">{t.nav.gamification}</h2>
      <p className="text-sm text-emerald-100">
        {completed !== undefined && total
          ? (pt ? `${completed} de ${total} concluídas hoje` : `${completed} of ${total} completed today`)
          : (pt ? "Três novas missões a cada dia" : "Three missions each day")}
      </p>
      {earned.length > 0 ? <p className="mt-1 text-sm text-white">
        {pt ? "Conquistado hoje" : "Earned today"} · {earned[0].title}
        {earned.length > 1 && ` +${earned.length - 1}`}
      </p> : upcoming && <p className="mt-1 text-sm text-emerald-100">
        {pt ? "Próximo emblema" : "Next badge"} · {upcoming.title} ({upcoming.progress}/{upcoming.target})
      </p>}
    </div>
    <Link to={allDone ? "/gamification#emblemas" : "/gamification"} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-100 px-3 text-sm font-semibold text-emerald-950">
      {allDone ? (pt ? "Ver emblemas" : "See badges") : (pt ? "Ver missões de hoje" : "See today’s missions")}
      <ArrowRight aria-hidden="true" className="size-4" />
    </Link>
  </section>;
}
