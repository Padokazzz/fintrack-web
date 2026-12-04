import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { formField as input, primaryAction } from "../../components/ui/form-styles";
import { api } from "../../lib/api";
import { getApiErrorMessage } from "../../lib/api-error";

type Scenario = {
  name: string;
  annualPercent: number;
  projectedNominal: number;
  projectedReal: number;
  totalContributed: number;
  estimatedNetGains: number;
  monthsToTarget: number | null;
  requiredContribution: number | null;
  targetGap: number;
};

type ProjectionInputs = {
  initialAmount: number;
  contribution: number;
  months: number;
  target: number;
  conservativeAnnualPercent: number;
  intermediateAnnualPercent: number;
  optimisticAnnualPercent: number;
  annualInflationPercent: number;
  annualFeePercent: number;
  gainsTaxPercent: number;
  contributionInterval: number;
  compound: boolean;
};

type GoalPrefill = { id: string; name: string; target: number; dueDate: string | null };

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const rate = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const scenarioNames: Record<string, string> = {
  Conservative: "Conservador", Intermediate: "Intermediário", Optimistic: "Otimista",
};
const defaults = { conservativeAnnualPercent: 0, intermediateAnnualPercent: 5, optimisticAnnualPercent: 10 };
const financialAssumptions = [
  { name: "annualInflationPercent", label: "Inflação (% ao ano)", max: 30 },
  { name: "annualFeePercent", label: "Taxas e custos (% ao ano)", max: 10 },
  { name: "gainsTaxPercent", label: "Imposto sobre ganhos (%)", max: 100 },
];
const scenarioAssumptions = [
  { name: "conservativeAnnualPercent", label: "Taxa conservadora (% ao ano)" },
  { name: "intermediateAnnualPercent", label: "Taxa intermediária (% ao ano)" },
  { name: "optimisticAnnualPercent", label: "Taxa otimista (% ao ano)" },
] as const;
const label = "grid gap-1 text-sm font-medium";
const disclosure = "cursor-pointer list-none [&::-webkit-details-marker]:hidden";

export function ProjectionsPage() {
  const [params] = useSearchParams();
  const goalId = params.get("goal");
  const goals = useQuery({ queryKey: ["goals"], enabled: Boolean(goalId),
    queryFn: async () => (await api.get<GoalPrefill[]>("/goals")).data });
  const goal = goals.data?.find((item) => item.id === goalId);
  return <ProjectionForm key={goal?.id ?? "standalone"} goal={goal}
    loadingGoal={Boolean(goalId && goals.isPending)} missingGoal={Boolean(goalId && !goal && !goals.isPending)} />;
}

function ProjectionForm({ goal, loadingGoal, missingGoal }: {
  goal?: GoalPrefill; loadingGoal: boolean; missingGoal: boolean;
}) {
  const client = useQueryClient();
  const [changed, setChanged] = useState(false);
  const [interval, setInterval] = useState(1);
  const advanced = useRef<HTMLDetailsElement>(null);
  const today = new Date();
  const due = goal?.dueDate ? new Date(`${goal.dueDate}T00:00:00`) : null;
  const remainingMonths = due && due > today
    ? (due.getFullYear() - today.getFullYear()) * 12 + due.getMonth() - today.getMonth() + Number(due.getDate() > today.getDate())
    : 0;
  const projection = useMutation({
    mutationFn: async (settings: ProjectionInputs) => ({
      settings,
      scenarios: (await api.post<Scenario[]>("/projections", settings)).data,
    }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["gamification"] }),
  });

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const number = (key: string, fallback = 0) => {
      const value = fields.get(key);
      return value === "" || value === null ? fallback : Number(value);
    };
    setChanged(false);
    projection.mutate({
      initialAmount: number("initialAmount"),
      contribution: number("contribution"),
      months: number("months"),
      target: number("target"),
      conservativeAnnualPercent: number("conservativeAnnualPercent", defaults.conservativeAnnualPercent),
      intermediateAnnualPercent: number("intermediateAnnualPercent", defaults.intermediateAnnualPercent),
      optimisticAnnualPercent: number("optimisticAnnualPercent", defaults.optimisticAnnualPercent),
      annualInflationPercent: number("annualInflationPercent"),
      annualFeePercent: number("annualFeePercent"),
      gainsTaxPercent: number("gainsTaxPercent"),
      contributionInterval: number("contributionInterval", 1),
      compound: fields.get("interest") !== "simple",
    });
  }

  const result = projection.data;
  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">Simulador financeiro</h1>
        <p className="mt-1 text-sm text-slate-600">Veja quanto você pode acumular ao longo do tempo.</p>
      </header>
      {loadingGoal && <p role="status">Carregando dados da meta…</p>}
      {missingGoal && <p role="status">Meta indisponível. Você pode informar os valores manualmente.</p>}
      {goal && <p className="text-sm">Simulando <Link className="underline" to="/goals">{goal.name}</Link> · Meta de {money.format(goal.target)}</p>}

      <form onChange={() => setChanged(true)} onSubmit={calculate} onInvalidCapture={(event) => {
        if (advanced.current?.contains(event.target as Node)) advanced.current.open = true;
      }} className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className={label}>Valor inicial (R$)
            <input className={input} name="initialAmount" type="number" inputMode="decimal" min={0} max={1e9} step=".01" defaultValue={0} />
          </label>
          <label className={label}>{interval === 1 ? "Aporte mensal (R$)" : "Aporte por período (R$)"}
            <input className={input} name="contribution" type="number" inputMode="decimal" min={0} max={1e9} step=".01" defaultValue={0} />
          </label>
          <label className={label}>Prazo (meses)
            <input className={input} name="months" type="number" inputMode="numeric" min={1} max={600} step="1"
              defaultValue={remainingMonths > 0 ? Math.min(600, remainingMonths) : 12} required />
          </label>
        </div>
        <p className="text-sm text-slate-600">Cenários iniciais ilustrativos de {Object.values(defaults).join("%, ")}% ao ano. Você pode alterar as taxas nas opções avançadas.</p>

        <details ref={advanced} className="group rounded-lg border border-slate-200">
          <summary className={`${disclosure} flex min-h-11 items-center justify-between gap-3 px-3 font-medium`}>
            <span>Opções avançadas <span className="text-sm font-normal text-slate-600">(opcional)</span></span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 group-open:rotate-180" />
          </summary>
          <div className="space-y-4 border-t border-slate-200 p-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className={label}>Valor da meta (R$)
                <input className={input} name="target" type="number" inputMode="decimal" min={0} max={1e9} step=".01"
                  defaultValue={goal?.target} placeholder="Opcional" />
              </label>
              <label className={label}>Frequência de aporte
                <select className={input} name="contributionInterval" value={interval} onChange={(event) => setInterval(Number(event.target.value))}>
                  {[1, 2, 3, 6, 12].map((months) => <option key={months} value={months}>
                    {months === 1 ? "Mensal" : `A cada ${months} meses`}
                  </option>)}
                </select>
              </label>
              <label className={label}>Capitalização
                <select className={input} name="interest">
                  <option value="compound">Juros compostos</option><option value="simple">Juros simples</option>
                </select>
              </label>
            </div>
            <fieldset className="grid gap-3 sm:grid-cols-3">
              <legend className="mb-2 text-sm font-semibold">Taxas dos cenários</legend>
              {scenarioAssumptions.map(({ name, label: nameLabel }) => <label className={label} key={name}>{nameLabel}
                <input className={input} name={name} type="number" inputMode="decimal" min={-24} max={60}
                  step=".01" defaultValue={defaults[name]} />
              </label>)}
            </fieldset>
            <fieldset className="grid gap-3 sm:grid-cols-3">
              <legend className="mb-2 text-sm font-semibold">Inflação, custos e imposto</legend>
              {financialAssumptions.map(({ name, label: nameLabel, max }) => <label className={label} key={name}>{nameLabel}
                <input className={input} name={name} type="number" inputMode="decimal" min={0} max={max}
                  step=".01" defaultValue={0} />
              </label>)}
            </fieldset>
          </div>
        </details>

        <button className={primaryAction} disabled={projection.isPending || loadingGoal} type="submit">
          {projection.isPending ? "Calculando…" : "Simular"}
        </button>
      </form>

      {projection.error && <p role="alert">{getApiErrorMessage(projection.error, "Não foi possível calcular os cenários.")}</p>}
      {result && (changed || projection.isPending || projection.isError) && <p role="status">Os cartões mostram a simulação anterior. Calcule novamente para aplicar os valores atuais.</p>}
      {result && <section aria-labelledby="projection-results" className="space-y-3">
        <h2 id="projection-results" className="text-lg font-semibold">Resultado em {result.settings.months} {result.settings.months === 1 ? "mês" : "meses"}</h2>
        <div className="grid gap-3 lg:grid-cols-3">
          {result.scenarios.map((scenario) => <ScenarioCard key={scenario.name} scenario={scenario}
            hasTarget={result.settings.target > 0} hasInflation={result.settings.annualInflationPercent > 0} />)}
        </div>
      </section>}
    </section>
  );
}

function ScenarioCard({ scenario, hasTarget, hasInflation }: { scenario: Scenario; hasTarget: boolean; hasInflation: boolean }) {
  return <article className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
    <div>
      <h3 className="font-semibold">{scenarioNames[scenario.name]}</h3>
      <p className="text-sm text-slate-600">{rate.format(scenario.annualPercent)}% ao ano</p>
    </div>
    <div>
      <p className="text-sm text-slate-600">Valor final estimado</p>
      <p className="break-words text-2xl font-semibold tabular-nums">{money.format(scenario.projectedNominal)}</p>
    </div>
    <dl className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 text-sm">
      <div><dt className="text-slate-600">Total aportado</dt><dd className="font-semibold">{money.format(scenario.totalContributed)}</dd></div>
      <div><dt className="text-slate-600">Rendimento líquido</dt><dd className="font-semibold">{money.format(scenario.estimatedNetGains)}</dd></div>
    </dl>
    {(hasTarget || hasInflation) && <details className="group text-sm">
      <summary className={`${disclosure} flex min-h-11 items-center gap-1 font-medium`}>
        <ChevronDown aria-hidden="true" className="size-4 group-open:rotate-180" /> Detalhes da projeção
      </summary>
      <dl className="space-y-2">
        {hasInflation && <div><dt>Poder de compra em valores de hoje</dt><dd className="font-semibold">{money.format(scenario.projectedReal)}</dd></div>}
        {hasTarget && <>
          <div><dt>Diferença para a meta</dt><dd className="font-semibold">{money.format(scenario.targetGap)}</dd></div>
          <div><dt>Prazo estimado para a meta</dt><dd className="font-semibold">
            {scenario.monthsToTarget === null ? "Fora do horizonte de 600 meses" : scenario.monthsToTarget === 0 ? "Meta já atingida" : `${scenario.monthsToTarget} meses`}
          </dd></div>
          <div><dt>Aporte necessário por período</dt><dd className="font-semibold">
            {scenario.requiredContribution === null ? "Sem aporte calculável no prazo" : money.format(scenario.requiredContribution)}
          </dd></div>
        </>}
      </dl>
    </details>}
  </article>;
}
