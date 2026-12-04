import { FinTrackLogo } from "../ui/FinTrackLogo";
import {
  ArrowLeftRight,
  Bell, BookOpen, Calculator, CircleGauge, Flag, Trophy, TrendingUp,
  ChartNoAxesCombined,
  CalendarDays,
  LayoutDashboard,
  Repeat2,
  X,
  Tags,
  Shield,
  Wallet, UserRound, Users,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useLanguage } from "../../lib/i18n/useLanguage";

const sections = [
  { pt: "Visão geral", en: "Overview", items: [["dashboard", "/dashboard", LayoutDashboard], ["gamification", "/gamification", Trophy]] },
  { pt: "Comunidade", en: "Community", items: [
    ["profile", "/profile", UserRound], ["community", "/community", Users],
  ] },
  { pt: "Finanças do dia a dia", en: "Everyday finances", items: [
    ["transactions", "/transactions", ArrowLeftRight], ["accounts", "/accounts", Wallet],
    ["transfers", "/transfers", Repeat2], ["recurrences", "/recurrences", CalendarDays],
    ["categories", "/categories", Tags], ["budget", "/dashboard#budget", CircleGauge],
    ["reports", "/reports/monthly-summary", ChartNoAxesCombined],
  ] },
  { pt: "Investimentos", en: "Investments", items: [
    ["market", "/market", TrendingUp], ["portfolio", "/investments", Wallet], ["alerts", "/alerts", Bell],
  ] },
  { pt: "Planejamento", en: "Planning", items: [
    ["goals", "/goals", Flag], ["projections", "/projections", Calculator], ["insights", "/insights", ChartNoAxesCombined],
  ] },
  { pt: "Rotina financeira", en: "Financial routine", items: [
    ["journal", "/journal", BookOpen],
  ] },
  { pt: "Conta", en: "Account", items: [["myData", "/my-data", Shield]] },
] as const;

type SidebarProps = {
  isMobileOpen: boolean;
  onMobileClose: () => void;
};

function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { t, language } = useLanguage();
  const { hash } = useLocation();
  const pt = language === "pt-BR";

  return <nav translate="no" aria-label={pt ? "Navegação principal" : "Main navigation"} className="space-y-4">
    {sections.map(({ pt: label, en, items }) => <div key={label} role="group" aria-label={pt ? label : en}>
      <p className="px-3 pb-1 text-xs font-semibold text-slate-600">{pt ? label : en}</p>
      {items.map(([key, to, Icon]) => <NavLink key={to} to={to} onClick={onNavigate}
        aria-current={key === "budget" ? hash === "#budget" && "location" : key === "dashboard" && hash ? false : "page"}
        className={({ isActive }) => `flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium ${
          isActive && (key === "budget" ? hash === "#budget" : key !== "dashboard" || !hash)
            ? "bg-emerald-50 text-emerald-700" : "text-slate-700 hover:bg-slate-100"}`}>
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        {key === "budget" ? pt ? "Orçamento" : "Budget" : t.nav[key]}
      </NavLink>)}
    </div>)}
  </nav>;
}

export function Sidebar({ isMobileOpen, onMobileClose }: SidebarProps) {
  const { t } = useLanguage();
  const drawer = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = drawer.current;
    if (!dialog) return;

    if (isMobileOpen && !dialog.open) dialog.showModal();
    if (!isMobileOpen && dialog.open) dialog.close();

    const desktop = window.matchMedia("(min-width: 768px)");
    function closeOnDesktop() {
      if (desktop.matches && dialog?.open) dialog.close();
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [isMobileOpen]);

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white px-4 py-5 md:block">
        <div className="mb-8 px-2">
          <FinTrackLogo />
          <p className="mt-1 text-sm text-slate-500">{t.personalFinance}</p>
        </div>

        <NavigationLinks />
      </aside>

      <dialog
        ref={drawer}
        id="mobile-navigation"
        aria-label={t.nav.openMenu}
        onClose={onMobileClose}
        className="fixed inset-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] overflow-y-auto overscroll-contain border-r border-slate-200 bg-white p-5 text-slate-950 shadow-xl backdrop:bg-slate-950/40 md:hidden"
      >
            <div className="mb-8 flex items-start justify-between gap-4 px-2">
              <div>
                <FinTrackLogo />
                <p className="mt-1 text-sm text-slate-500">
                  {t.personalFinance}
                </p>
              </div>

              <button
                type="button"
                onClick={onMobileClose}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-700 transition hover:bg-slate-50"
                aria-label={t.nav.closeMenu}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <NavigationLinks onNavigate={onMobileClose} />
      </dialog>
    </>
  );
}
