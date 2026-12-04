import { NavLink } from "react-router-dom";
import { useLanguage } from "../../lib/i18n/useLanguage";

export function InvestmentNavigation() {
  const { t } = useLanguage();
  return <nav aria-label={t.nav.investments} className="flex gap-2 border-b border-slate-200">
    {[
      { path: "/market", label: t.nav.market },
      { path: "/investments", label: t.nav.portfolio },
    ].map(({ path, label }) => <NavLink key={path} to={path} end className={({ isActive }) =>
      `border-b-2 px-3 py-2 text-sm font-semibold ${isActive ? "border-emerald-700 text-emerald-800" : "border-transparent text-slate-600"}`
    }>{label}</NavLink>)}
  </nav>;
}
