import { DailyMissionsSummary } from "../gamification/DailyMissionsSummary";
import { GettingStarted } from "./components/GettingStarted";
import { Link, useLocation } from "react-router-dom";
import { QuickExpense } from "../transactions/components/QuickExpense";
import { SpendingInsights } from "./components/SpendingInsights";
import { UpcomingRecurrences } from "../recurrences/UpcomingRecurrences";
import { CategoryReport } from "./components/CategoryReport";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Alert } from "../../components/ui/Alert";
import { ChevronDown, Plus } from "lucide-react";
import { PerformanceValue } from "../../components/ui/PerformanceValue";
import { formatCurrency } from "../../lib/formatters";
import { useLanguage } from "../../lib/i18n/useLanguage";
import { getTransactions } from "../transactions/transactions-service";
import { MonthYearSelector } from "./components/MonthYearSelector";
import { MonthlyOverviewChart } from "./components/MonthlyOverviewChart";
import { RecentTransactions } from "./components/RecentTransactions";
import { getMonthlySummary, getOverallBalance } from "./summaries-service";

function getCurrentPeriod() {
  const currentDate = new Date();

  return {
    month: currentDate.getMonth() + 1,
    year: currentDate.getFullYear(),
  };
}

export function DashboardPage() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash !== "#budget") return;
    const section = document.getElementById("budget");
    section?.focus({ preventScroll: true });
    section?.scrollIntoView?.({ block: "start" });
  }, [hash]);

  const currentPeriod = getCurrentPeriod();
  const { currency, locale, t, language } = useLanguage();

  const pt = language === "pt-BR";
  const unavailable = pt ? "Indisponível" : "Unavailable";

  const [month, setMonth] = useState(currentPeriod.month);
  const [year, setYear] = useState(currentPeriod.year);

  const summaryQuery = useQuery({
    queryKey: ["monthly-summary", month, year],
    queryFn: () => getMonthlySummary(month, year),
  });

  const transactionsQuery = useQuery({
    queryKey: ["transactions", { month, year }, 1, 5],
    queryFn: () => getTransactions({ month, year }, 1, 5),
  });

  const entryHistoryQuery = useQuery({
    queryKey: ["transactions", {}, 1, 1],
    queryFn: () => getTransactions({}, 1, 1),
  });

  const overallBalanceQuery = useQuery({
    queryKey: ["overall-balance"],
    queryFn: getOverallBalance,
    refetchInterval: 15000,
  });

  const [showDetails, setShowDetails] = useState(false);
  const summary = summaryQuery.data;
  const overallBalance = overallBalanceQuery.data?.totalBalance ?? 0;

  const totalIncome = summary?.totalIncome ?? 0;
  const totalExpense = summary?.totalExpense ?? 0;
  const finalBalance = summary?.finalBalance ?? 0;
  const transactions = transactionsQuery.data?.items ?? [];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">{t.summaries.dashboardTitle}</h1>
      </header>

      <DailyMissionsSummary />

      <div className="grid gap-3 rounded-xl border border-slate-300 bg-white p-4 sm:grid-cols-2 sm:items-center">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <QuickExpense />
          <Link to="/transactions?new=income" className="inline-flex min-h-11 items-center text-sm font-medium text-emerald-700 underline">
            {pt ? "Registrar receita" : "Record income"}
          </Link>
        </div>
        <div className="border-t border-slate-300 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <Link to="/recurrences?new=1" aria-describedby="schedule-hint"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-emerald-700">
            <Plus aria-hidden="true" className="size-4 shrink-0" />
            {t.recurrences.newRule}
          </Link>
          <p id="schedule-hint" className="text-sm text-slate-500">{t.recurrences.scheduleHint}</p>
        </div>
      </div>

      <GettingStarted eligible={entryHistoryQuery.data?.totalCount === 0} />

      {summaryQuery.isError && (
        <Alert variant="error">{t.summaries.loadSummaryError}</Alert>
      )}

      {transactionsQuery.isError && (
        <Alert variant="error">{t.summaries.loadTransactionsError}</Alert>
      )}

      {overallBalanceQuery.isError && (
        <Alert variant="error">{t.summaries.loadAccountsError}</Alert>
      )}

      <section aria-labelledby="balance-overview-heading" className="min-w-0 space-y-4 border-t border-slate-300 pt-5">
        <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-end sm:justify-between">
          <h2 id="balance-overview-heading" className="text-lg font-semibold text-slate-950">{pt ? "Saldo e resultado do mês" : "Balance and monthly result"}</h2>
          <MonthYearSelector month={month} year={year} onMonthChange={setMonth} onYearChange={setYear} />
        </div>
        <dl className="rounded-xl border border-slate-300 bg-white p-4 sm:p-5">
          <div className="pb-3">
            <dt className="text-sm font-medium text-slate-600">{pt ? "Saldo líquido das contas" : "Net account balance"}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-slate-950 sm:text-3xl">
              {overallBalanceQuery.isError ? unavailable : overallBalanceQuery.isLoading ? t.common.loading : formatCurrency(overallBalance, locale, currency)}
            </dd>
            <dd className="mt-1 text-xs text-slate-500">{pt ? "Inclui as dívidas dos cartões" : "Includes card debt"}</dd>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-3 border-t border-slate-200 pt-3 sm:grid-cols-3">
            {[
              { label: t.common.income, value: totalIncome },
              { label: t.common.expenses, value: totalExpense },
              { label: pt ? "Resultado do mês" : "Monthly result", value: finalBalance, performance: true },
            ].map(({ label, value, performance }) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-slate-600">{label}</dt>
                <dd className="mt-1 text-sm font-semibold tabular-nums text-slate-950 sm:text-base">
                  {summaryQuery.isError ? unavailable : summaryQuery.isLoading ? t.common.loading : performance ? <PerformanceValue value={value} currency={currency} /> : formatCurrency(value, locale, currency)}
                </dd>
              </div>
            ))}
          </div>
        </dl>
      </section>

      <section aria-labelledby="financial-planning-heading" className="space-y-4 border-t border-slate-300 pt-5">
        <h2 id="financial-planning-heading" className="text-lg font-semibold text-slate-950">{pt ? "Planejamento" : "Planning"}</h2>
        <UpcomingRecurrences />
        <section id="budget" aria-label={pt ? "Orçamento" : "Budget"} tabIndex={-1} className="scroll-mt-4">
          <SpendingInsights />
        </section>
      </section>
      <section aria-labelledby="monthly-activity-heading" className="space-y-4 border-t border-slate-300 pt-5">
        <h2 id="monthly-activity-heading" className="text-lg font-semibold text-slate-950">{pt ? "Atividade do mês" : "Monthly activity"}</h2>
        {!transactionsQuery.isError && <RecentTransactions transactions={transactions} isLoading={transactionsQuery.isLoading} />}
        <details className="group min-w-0 rounded-xl border border-slate-200 bg-white" onToggle={(event) => setShowDetails(event.currentTarget.open)}>
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-semibold text-slate-950 [&::-webkit-details-marker]:hidden">
            {pt ? "Gráfico e gastos por categoria" : "Chart and spending by category"}
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 group-open:rotate-180" />
          </summary>
          {showDetails && <div className="grid min-w-0 gap-3 border-t border-slate-200 p-2 sm:p-3 lg:grid-cols-2">
            {summaryQuery.isSuccess && <MonthlyOverviewChart totalIncome={totalIncome} totalExpense={totalExpense} finalBalance={finalBalance} />}
            <CategoryReport month={month} year={year} />
          </div>}
        </details>
      </section>
    </div>
  );
}
