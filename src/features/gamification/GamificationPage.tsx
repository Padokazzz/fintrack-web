import axios from "axios";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BadgeCollection } from "./BadgeCollection";
import { badgesEarnedToday, nextBadge, progressKey, useMissionOverview, type Feedback, type Mission } from "./mission-overview";
import { api } from "../../lib/api";
import { getApiErrorMessage } from "../../lib/api-error";

const categories = {
  finances: "Minha vida financeira",
  learning: "Aprenda sobre dinheiro",
  market: "Explore o mercado",
  goals: "Meus objetivos",
};

const legacyLabels: Record<string, string> = {
  CheckIn: "Registro de acesso",
  CompareMonths: "Comparação mensal",
  FirstComparison: "Primeira comparação mensal",
  FirstGoal: "Primeira meta criada",
  FirstGoalAllocation: "Primeira receita vinculada a uma meta",
  FirstCompletedGoal: "Primeira meta concluída",
  FirstReflection: "Primeira reflexão financeira",
  UpdateGoal: "Receita vinculada a uma meta",
  FinancialReflection: "Reflexão financeira",
};
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const date = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" });
const panel = "rounded-xl border border-slate-200 bg-white p-4 sm:p-5";
const button = "inline-flex min-h-11 items-center rounded-lg bg-emerald-800 px-4 text-sm font-medium text-white disabled:opacity-60";

function MissionCard({ day, mission, featured = false }: { day: string; mission: Mission; featured?: boolean }) {
  const [answer, setAnswer] = useState<number | null>(null);
  const client = useQueryClient();
  const completion = useMutation({
    mutationFn: () => api.post<{ awarded: boolean; feedback: Feedback | null }>(
      `/gamification/missions/${mission.id}/complete`, { day, answer, reviewId: mission.reviewTarget?.id, reviewVersion: mission.reviewTarget?.version },
    ),
    onSuccess: () => client.invalidateQueries({ queryKey: progressKey }),
    onError: (error) => {
      if (axios.isAxiosError(error) && [404, 409].includes(error.response?.status ?? 0))
        void client.invalidateQueries({ queryKey: progressKey });
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    completion.mutate();
  }

  const lesson = mission.lesson;
  const complete = mission.completed || completion.isSuccess;
  const incorrectFeedback = axios.isAxiosError<{ feedback?: Feedback }>(completion.error)
    ? completion.error.response?.data.feedback : undefined;
  const correctFeedback = completion.data?.data.feedback;
  return <article className={`${panel} space-y-3 ${featured ? "border-emerald-400" : ""}`}>
    <p className="text-sm text-slate-600">{categories[mission.category]} · {mission.minutes} min · <strong>{mission.points > 0 ? `+${mission.points} XP` : "Revisão"}</strong>{mission.review && mission.points > 0 && " · Revisão"}</p>
    <h3 className="text-lg font-semibold">{mission.title}</h3>
    <p className="text-sm text-slate-700">{mission.purpose}</p>
    {complete ? correctFeedback
      ? <AnswerFeedback feedback={correctFeedback} correct />
      : <p role="status" className="font-medium text-emerald-800">✓ Concluída</p>
    : <>
      <p className="text-sm text-slate-600"><strong>Como concluir. </strong>{mission.criterion}</p>
      {lesson ? <details open={featured || undefined} className="space-y-3">
        <summary className="min-h-11 cursor-pointer py-2 font-medium text-emerald-800">Ler e responder</summary>
        <p>{lesson.explanation}</p>
        <p className="rounded-lg bg-slate-50 p-3">{lesson.example}</p>
        <form className="space-y-3" onSubmit={submit}>
          <fieldset className="space-y-2" disabled={completion.isPending}>
            <legend className="mb-2 font-semibold">{lesson.question}</legend>
            {lesson.choices.map((choice, index) => <label key={choice} className="flex min-h-11 items-center gap-3 rounded-lg border border-slate-200 p-2">
              <input type="radio" name={mission.id} checked={answer === index} onChange={() => {
                setAnswer(index);
                completion.reset();
              }} />
              {choice}
            </label>)}
          </fieldset>
          <button className={button} disabled={answer === null || completion.isPending} type="submit">
            {completion.isPending ? "Conferindo…" : "Conferir resposta"}
          </button>
          {incorrectFeedback ? <AnswerFeedback feedback={incorrectFeedback} correct={false} /> :
            completion.error && <p role="alert">{getApiErrorMessage(completion.error, "Não foi possível conferir a resposta.")}</p>}
        </form>
      </details> : <div className="space-y-2">
        {mission.reviewTarget && <ReviewRecord key={mission.reviewTarget.version} target={mission.reviewTarget}
          pending={completion.isPending} confirm={() => completion.mutate()} />}
        <div className="flex flex-wrap items-center gap-3">
          {mission.route && <Link className="inline-flex min-h-11 items-center font-medium text-emerald-800 underline" to={mission.route}>
            {mission.route === "/projections" ? "Abrir simulador" : mission.route === "/goals" ? "Abrir metas" : "Ver lançamentos"}
          </Link>}

        </div>
        {completion.error && <p role="alert">{getApiErrorMessage(completion.error, "Não foi possível verificar a conclusão.")}</p>}
      </div>}
    </>}
  </article>;
}

function ReviewRecord({ target, pending, confirm }: {
  target: NonNullable<Mission["reviewTarget"]>; pending: boolean; confirm: () => void;
}) {
  const [checked, setChecked] = useState(false);
  return <div className="space-y-3 rounded-lg bg-slate-50 p-3">
    <p className="font-semibold">{target.title}</p>
    <dl className="grid gap-2 text-sm sm:grid-cols-2">
      <div><dt className="text-slate-600">Categoria</dt><dd>{target.category}</dd></div>
      <div><dt className="text-slate-600">{target.target === null ? target.type : "Valor reservado"}</dt><dd>{money.format(target.amount)}</dd></div>
      {target.date && <div><dt className="text-slate-600">Data</dt><dd>{date.format(new Date(target.date))}</dd></div>}
      {target.target !== null && <div><dt className="text-slate-600">Falta para a meta</dt><dd>{money.format(target.target - target.amount)}</dd></div>}
    </dl>
    <label className="flex min-h-11 items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} />
      Conferi os dados acima.
    </label>
    <button className={button} disabled={!checked || pending} type="button" onClick={confirm}>
      {pending ? "Confirmando…" : "Confirmar revisão"}
    </button>
  </div>;
}

function AnswerFeedback({ feedback, correct }: { feedback: Feedback; correct: boolean }) {
  return <div role={correct ? "status" : "alert"}
    className={`space-y-1 rounded-lg p-3 text-sm ${correct ? "bg-emerald-900 text-white" : "bg-red-50 text-red-900"}`}>
    <p className="font-semibold">{correct ? "✓ Resposta correta" : "✗ Resposta incorreta"}</p>
    <p><strong>Resposta certa:</strong> {feedback.correctAnswer}</p>
    <p>{feedback.explanation}</p>
    {!correct && <p>Você pode tentar novamente.</p>}
  </div>;
}

export function GamificationPage() {
  const overview = useMissionOverview();
  const data = overview.data;
  const { hash, search } = useLocation();
  useEffect(() => {
    if (hash === "#emblemas" && data?.badges?.length)
      document.getElementById("emblemas")?.scrollIntoView?.({ block: "start" });
  }, [hash, search, data?.badges?.length]);
  const earnedToday = badgesEarnedToday(data);
  const upcoming = nextBadge(data?.badges ?? []);
  const available = data?.missions.filter((mission) => !mission.completed) ?? [];
  const completed = data?.missions.filter((mission) => mission.completed) ?? [];
  const [featured, ...additional] = available;
  return <section className="space-y-6">
    <header>
      <h1 className="text-2xl font-semibold">Missões diárias</h1>
      <p className="mt-1 text-sm text-slate-600">Três missões por dia, renovadas à meia-noite no horário de Brasília.</p>
    </header>
    {overview.isPending && <p role="status">Carregando missões…</p>}
    {overview.error && <div role="alert" className={panel}>
      <p>{getApiErrorMessage(overview.error, "Não foi possível carregar as missões.")}</p>
      <button type="button" className="min-h-11 font-medium underline" onClick={() => void overview.refetch()}>Tentar novamente</button>
    </div>}
    {data && <>
      <div className={panel}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-semibold">Nível {data.level} · {data.xp} XP</p>
          <Link to="#emblemas" className="text-sm font-medium text-emerald-700 underline">Ver emblemas</Link>
        </div>
        <progress className="w-full accent-emerald-700" value={data.progressToNextLevel} max={100} aria-label="Progresso para o próximo nível" />
        <p className="text-sm text-slate-600">Faltam {100 - data.progressToNextLevel} XP para o próximo nível. Cada 100 XP sobe um nível, sem limite.</p>
      </div>
      <div aria-live="polite">
        {earnedToday.length > 0 && <div className="rounded-xl bg-emerald-900 p-4 text-white">
          <h2 className="font-semibold">{earnedToday.length === 1 ? "Novo emblema conquistado" : "Novos emblemas conquistados"}</h2>
          <p>{earnedToday.map((badge) => badge.title).join(" · ")}</p>
        </div>}
      </div>
      {upcoming && <div className={panel}>
        <p className="text-sm text-slate-600">Próximo emblema</p>
        <Link to={`?trilha=${upcoming.track}#emblemas`} className="font-semibold text-emerald-700 underline">{upcoming.title}</Link>
        <p className="mt-1 text-sm text-slate-600">{upcoming.criterion} · {upcoming.progress} de {upcoming.target}</p>
      </div>}
      <section className="space-y-3" aria-labelledby="available-missions">
        <h2 id="available-missions" className="text-lg font-semibold">Missões de hoje</h2>
        {featured ? <div className="space-y-2">
          <p className="text-sm font-medium text-emerald-800">Missão em destaque</p>
          <MissionCard key={`${data.day}/${featured.id}`} day={data.day} mission={featured} featured />
        </div> : <p className="text-sm text-slate-600">
          {completed.length > 0 ? "Você concluiu as missões de hoje. Seu progresso está no histórico." : "Nenhuma missão disponível agora. Você pode consultar suas conquistas e voltar outro dia."}
        </p>}
        {additional.length > 0 && <div className="grid items-start gap-3 lg:grid-cols-2">
          {additional.map((mission) => <MissionCard key={`${data.day}/${mission.id}`} day={data.day} mission={mission} />)}
        </div>}
      </section>
      <section className={`${panel} space-y-2`} aria-labelledby="completed-missions">
        <h2 id="completed-missions" className="text-lg font-semibold">Concluídas hoje</h2>
        <p className="text-sm text-slate-600">{completed.length} de {data.missions.length} missões concluídas</p>
        {completed.length > 0 && <ul className="space-y-3" aria-live="polite">{completed.map((mission) => <li key={mission.id} className="space-y-2">
          <p>✓ {mission.title}{mission.points > 0 && ` · +${mission.points} XP`}{mission.review && " · Revisão"}</p>
          {mission.feedback && <AnswerFeedback feedback={mission.feedback} correct />}
        </li>)}</ul>}
      </section>
      <BadgeCollection badges={data.badges ?? []} />
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <details className={panel}>
          <summary className="cursor-pointer font-semibold">Marcos da conta ({data.achievements.length})</summary>
          {data.achievements.length === 0 ? <p className="mt-2">Nenhuma conquista registrada.</p> :
            <ul className="mt-2 space-y-2">{data.achievements.map((item) => <li key={item.activity}>{legacyLabels[item.activity] ?? item.activity}</li>)}</ul>}
        </details>
        <details className={panel}>
          <summary className="cursor-pointer font-semibold">Histórico de XP</summary>
          {data.history.length === 0 ? <p className="mt-2">O XP das suas missões aparecerá aqui.</p> :
            <ul className="mt-2 max-h-72 space-y-2 overflow-auto">{data.history.map((item) => <li key={item.key}>
              <time dateTime={item.occurredAt}>{date.format(new Date(item.occurredAt))}</time> · {item.title ?? legacyLabels[item.activity] ?? item.activity} · {item.points} XP
            </li>)}</ul>}
        </details>
      </div>
    </>}
  </section>;
}
