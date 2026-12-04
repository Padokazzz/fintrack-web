import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { InstallWebApp } from "../ui/InstallWebApp";
import { useState } from "react";
import { CalendarCheck, LogOut, Menu, Settings2, Users } from "lucide-react";
import { ProfileAvatar } from "../../features/profiles/ProfileAppearance";
import type { ProfileIdentity } from "../../features/profiles/profile-data";
import { api } from "../../lib/api";
import { useAuth } from "../../features/auth/use-auth";
import { useLanguage } from "../../lib/i18n/useLanguage";
import { LanguageSelect } from "./LanguageSelect";
import { ThemeSelect } from "./ThemeSelect";

type HeaderProps = {
  onMenuClick: () => void;
  menuOpen: boolean;
};

export function Header({ onMenuClick, menuOpen }: HeaderProps) {
  const { user, logout } = useAuth();
  const { t, language } = useLanguage();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const identity = useQuery({
    queryKey: ["profiles", "identity", user?.userId],
    queryFn: async () => (await api.get<ProfileIdentity | null>("/profiles/me/identity")).data || null,
    enabled: Boolean(user),
    staleTime: 300_000,
  });
  const profile = identity.data;

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError(false);
    try {
      await logout();
    } catch {
      setLogoutError(true);
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="min-h-14 min-w-0 shrink-0 border-b border-slate-200 bg-white px-3 py-2 sm:px-6">
      <div className="flex min-w-0 items-center gap-1.5 whitespace-nowrap sm:gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-700 transition hover:bg-slate-50 md:hidden"
            aria-label={t.nav.openMenu}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
          >
            <Menu className="h-4 w-4" />
          </button>

          <Link to="/profile" aria-label={t.nav.profile}
            className="inline-flex min-h-11 min-w-11 max-w-full items-center gap-2 rounded-lg text-slate-950 hover:underline">
            <ProfileAvatar styleKey={profile?.avatarStyle ?? "initials"} photo={profile?.photo}
              name={profile?.displayName ?? user?.name ?? ""} small />
            <span className="hidden min-w-0 md:block">
              <span className="block truncate text-sm font-semibold">{profile?.displayName || user?.name || t.user}</span>
              <span className="block truncate text-xs text-slate-600">{t.nav.profile}</span>
            </span>
          </Link>
        </div>

        <Link to="/community" aria-label={t.nav.community}
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
          <Users aria-hidden="true" className="size-4" />
          <span className="hidden md:inline">{t.nav.community}</span>
        </Link>
        <Link to="/gamification" aria-label={t.nav.gamification}
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-900 px-3 text-sm font-semibold text-white md:hidden">
          <CalendarCheck aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">{language === "pt-BR" ? "Missões" : "Missions"}</span>
        </Link>
        <details className="relative z-30 shrink-0">
          <summary className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center gap-2 rounded-lg px-2 text-sm font-medium text-slate-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
            <Settings2 aria-hidden="true" className="size-5 shrink-0" />
            <span className="sr-only md:not-sr-only">{language === "pt-BR" ? "Preferências" : "Preferences"}</span>
          </summary>
          <div className="absolute right-0 top-full mt-1 flex w-64 max-w-[calc(100vw-2rem)] flex-col items-start gap-3 whitespace-normal rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <ThemeSelect />
            <LanguageSelect />
            <InstallWebApp />
            <Link to="/my-data" onClick={(event) => { event.currentTarget.closest("details")?.removeAttribute("open"); }}
              className="inline-flex min-h-11 items-center px-2 text-sm font-medium underline">{t.nav.myData}</Link>
            <button type="button" onClick={handleLogout} disabled={loggingOut}
              className="inline-flex min-h-11 items-center gap-2 px-2 text-sm font-medium text-slate-700 hover:text-slate-950">
              <LogOut aria-hidden="true" className="size-4" />
              {t.logout}
            </button>
          </div>
        </details>
      </div>
      {logoutError && <p role="alert" className="mt-2 text-sm text-rose-700">{t.logoutError}</p>}
    </header>
  );
}
