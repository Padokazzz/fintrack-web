import { useSearchParams } from "react-router-dom";
import {
  Award, BookOpen, CalendarCheck, CalendarDays, Compass, Flag, Layers3, Lock, Medal, Mountain, Target, Wallet,
} from "lucide-react";
import type { Badge, BadgeTrack } from "./mission-overview";

const tracks = {
  daily: { label: "Missões completas do dia", Icon: CalendarCheck, color: "bg-indigo-800" },
  habits: { label: "Hábitos e variedade", Icon: CalendarDays, color: "bg-purple-800" },
  finances: { label: "Minha vida financeira", Icon: Wallet, color: "bg-teal-800" },
  learning: { label: "Aprenda sobre dinheiro", Icon: BookOpen, color: "bg-violet-800" },
  market: { label: "Explore o mercado", Icon: Compass, color: "bg-blue-800" },
  planning: { label: "Meus objetivos", Icon: Flag, color: "bg-cyan-800" },
  goals: { label: "Metas alcançadas", Icon: Target, color: "bg-emerald-800" },
  levels: { label: "Nível da conta", Icon: Mountain, color: "bg-rose-900" },
};

const milestoneDesigns = {
  "all-categories": { Icon: Compass, color: "bg-sky-800" },
  "three-goals": { Icon: Layers3, color: "bg-green-800" },
  "level-two": { Icon: Award, color: "bg-amber-900" },
  "level-five": { Icon: Medal, color: "bg-orange-900" },
};

const date = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" });
const number = new Intl.NumberFormat("pt-BR");

function BadgeCard({ badge }: { badge: Badge }) {
  const { Icon, color } = milestoneDesigns[badge.id as keyof typeof milestoneDesigns] ?? tracks[badge.track];
  return <li className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4">
    <div className={`flex min-w-11 shrink-0 flex-col items-center justify-center gap-0.5 self-start rounded-xl px-1.5 py-2 text-white ${badge.unlockedAt ? color : "bg-slate-600"}`}>
      <Icon aria-hidden="true" className="size-5" />
      <span aria-hidden="true" className="text-xs font-semibold tabular-nums">{number.format(badge.target)}</span>
    </div>
    <div className="min-w-0 flex-1 space-y-1.5">
      <h3 className="font-semibold">{badge.title}</h3>
      <p className="text-sm text-slate-600">{badge.criterion}</p>
      {badge.unlockedAt ? <p className="text-sm font-medium text-emerald-700">
        {badge.earnedAt
          ? <>Conquistado em <time dateTime={badge.earnedAt}>{date.format(new Date(badge.earnedAt))}</time></>
          : "Conquistado · data original indisponível"}
      </p> : <>
        <progress className="block h-2 w-full accent-emerald-700" max={badge.target} value={badge.progress}
          aria-label={`Progresso em ${badge.title}`} />
        <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <Lock aria-hidden="true" className="size-3" /> A conquistar · {number.format(badge.progress)} de {number.format(badge.target)}
        </p>
      </>}
    </div>
  </li>;
}

export function BadgeCollection({ badges }: { badges: Badge[] }) {
  const [params, setParams] = useSearchParams();
  if (!badges.length) return null;

  const presentTracks = (Object.keys(tracks) as BadgeTrack[]).filter((track) => badges.some((badge) => badge.track === track));
  const track = presentTracks.find((option) => option === params.get("trilha")) ?? presentTracks[0];
  const unlocked = badges.filter((badge) => badge.unlockedAt).length;
  return <section id="emblemas" className="scroll-mt-4 space-y-3" aria-labelledby="badge-heading">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 id="badge-heading" className="text-lg font-semibold">Emblemas</h2>
        <p className="text-sm text-slate-600">{number.format(unlocked)} {unlocked === 1 ? "conquistado" : "conquistados"}</p>
      </div>
      <label className="grid gap-1 text-sm font-medium">
        Trilha
        <select className="min-h-11 rounded-lg border border-slate-200 bg-white px-2" value={track}
          onChange={(event) => {
            const updated = new URLSearchParams(params);
            updated.set("trilha", event.target.value);
            setParams(updated, { preventScrollReset: true });
          }}>
          {presentTracks.map((id) => <option value={id} key={id}>{tracks[id].label}</option>)}
        </select>
      </label>
    </div>
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {badges.filter((badge) => badge.track === track).map((badge) => <BadgeCard key={badge.id} badge={badge} />)}
    </ul>
  </section>;
}
