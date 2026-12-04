import type { ReactNode } from "react";
import { CircleUserRound, LockKeyhole, Trophy } from "lucide-react";
import { interestOptions, type Appearance, type BadgeChoice, type ProfileProgress } from "./profile-data";

import { avatars, coverStyle, profileThemeStyle } from "./appearance-options";

export function ProfileAvatar({ styleKey, photo, name, small = false }: {
  styleKey: string; photo?: string | null; name: string; small?: boolean;
}) {
  const preset = avatars.find((item) => item.key === styleKey);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join("").toLocaleUpperCase("pt-BR");
  const size = small ? "size-10 text-sm" : "size-24 text-2xl sm:size-28";
  return <div aria-hidden="true" className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-900 font-semibold text-white`}
    style={preset ? {
      backgroundColor: preset.color,
      backgroundImage: `url("${import.meta.env.BASE_URL}avatars/${preset.sprite}.webp")`,
      backgroundSize: "300% 200%",
      backgroundPosition: preset.position,
    } : undefined}>
    {styleKey === "photo" && photo ? <img className="size-full object-cover" alt="" src={`data:image/png;base64,${photo}`} /> :
      !preset && (initials || <CircleUserRound className="size-1/2" />)}
  </div>;
}

export function ProfileSpace({ appearance, fullPage = false, children }: {
  appearance: Appearance; fullPage?: boolean; children: ReactNode;
}) {
  const layout = fullPage ? "flex-1" : "space-y-4 rounded-2xl border border-[var(--profile-border)] p-3 sm:p-4";
  return <div className={`bg-[var(--profile-page)] text-[color:var(--profile-ink)] ${layout}`}
    style={profileThemeStyle(appearance)}>
    {fullPage ? <div className="mx-auto max-w-7xl space-y-4 px-3 pt-4 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-6 md:py-6">
      {children}
    </div> : children}
  </div>;
}

const profileNumber = new Intl.NumberFormat("pt-BR");

export function ProfileHero({ displayName, username, bio, tagline, interests, pinnedBadge, avatarStyle, palette, cover, accentColor, coverPhoto, photo, privatePreview, heading, progress, actions, children }: Appearance & {
  coverPhoto?: string | null; displayName: string; username: string; bio: string; tagline?: string; interests?: string[]; pinnedBadge?: Omit<BadgeChoice, "id"> | null; photo?: string | null; privatePreview?: boolean; heading?: boolean; progress?: ProfileProgress | null; actions?: ReactNode; children?: ReactNode;
}) {
  return <div className="isolate overflow-hidden rounded-2xl border border-[var(--profile-border)] bg-[var(--profile-surface)]">
    <div className={`relative w-full overflow-hidden ${heading ? "h-[clamp(7rem,24vw,20rem)]" : "aspect-[3/1] min-h-28 max-h-80"}`}
      style={coverStyle(palette, cover, accentColor)} aria-hidden="true">
      {cover === "upload" && coverPhoto && <img src={`data:image/png;base64,${coverPhoto}`} alt="" className="absolute inset-0 size-full object-cover" />}
    </div>
    <div className="space-y-4 px-4 pb-5 sm:px-6">
      <div className="relative z-10 -mt-12 flex flex-wrap items-end justify-between gap-x-2 gap-y-1 sm:-mt-14">
        <div className="rounded-full bg-[var(--profile-surface)] p-1.5">
          <ProfileAvatar styleKey={avatarStyle} photo={photo} name={displayName} />
        </div>
        {privatePreview && <span className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-[var(--profile-page)] px-3 py-1 text-xs font-medium">
          <LockKeyhole aria-hidden="true" className="size-3" /> Privado
        </span>}
      </div>
      <div className="min-w-0 break-words">
        {heading ? <h1 className="text-2xl font-semibold tracking-tight">{displayName}</h1> :
          <p className="text-2xl font-semibold tracking-tight">{displayName || "Seu nome de exibição"}</p>}
        <p className="text-sm">@{username || "seu_usuario"}</p>
      </div>
      {progress && <div role="group" aria-label="Progresso na gamificação"
        className="inline-flex flex-wrap items-center gap-x-2 rounded-full border border-[var(--profile-border)] bg-[var(--profile-page)] px-3 py-1 text-sm tabular-nums">
        <strong>Nível {profileNumber.format(progress.level)}</strong>
        <span aria-hidden="true">·</span>
        <span>{profileNumber.format(progress.xp)} XP</span>
      </div>}
      {actions}
      {tagline && <p className="break-words text-base font-medium">{tagline}</p>}
      {bio && <p className="whitespace-pre-wrap break-words text-sm">{bio}</p>}
      {!!interests?.length && <ul aria-label="Interesses" className="flex flex-wrap gap-2">
        {interests.map((key) => {
          const tag = interestOptions.find(([id]) => id === key);
          return tag && <li key={key} className="rounded-full border border-[var(--profile-border)] bg-[var(--profile-page)] px-3 py-1 text-sm">{tag[1]}</li>;
        })}
      </ul>}
      {pinnedBadge && <div className="flex items-center gap-3 rounded-xl border border-[var(--profile-border)] bg-[var(--profile-page)] p-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--profile-accent)] text-[color:var(--profile-accent-ink)]">
          <Trophy aria-hidden="true" className="size-5" />
        </div>
        <div className="min-w-0 break-words">
          <p className="text-xs font-medium">Emblema em destaque</p>
          <p className="font-semibold">{pinnedBadge.title}</p>
        </div>
      </div>}
      {children}
    </div>
  </div>;
}
