import { ExternalLink, Link2 } from "lucide-react";
import type { ProfileHighlight } from "./profile-data";

const card = "overflow-hidden rounded-xl border border-[var(--profile-border)] bg-[var(--profile-surface)]";
const metadata = "flex flex-wrap items-center justify-between gap-x-5 gap-y-3";
const externalAction = "inline-flex min-h-11 max-w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-[var(--profile-border)] bg-[var(--profile-page)] px-3 text-sm font-medium transition hover:border-current focus-visible:outline-2 focus-visible:outline-offset-2";

export function ProfileHighlights({ highlights = [] }: { highlights?: ProfileHighlight[] }) {
  if (!highlights.length) return null;
  return <section aria-labelledby="profile-highlights-heading"
    className="space-y-4 rounded-2xl border border-[var(--profile-border)] bg-[var(--profile-surface)] p-3 sm:p-5">
    <h2 id="profile-highlights-heading" className="text-lg font-semibold tracking-tight">Destaques</h2>
    <ul className="grid gap-4">
      {highlights.map((highlight) => <li key={highlight.url} className="min-w-0">
        <HighlightCard highlight={highlight} />
      </li>)}
    </ul>
  </section>;
}

function HighlightCard({ highlight }: { highlight: ProfileHighlight }) {
  const videoId = highlight.videoId && /^[a-zA-Z0-9_-]{11}$/.test(highlight.videoId) ? highlight.videoId : null;
  const external = parseHttps(highlight.url);
  if (!external) return null;

  if (videoId) {
    return <article className={card}>
      <div className="relative aspect-video min-h-[200px] bg-black">
        <iframe className="absolute inset-0 size-full border-0"
          title={highlight.title} src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=0`}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="autoplay 'none'; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      </div>
      <div className={`${metadata} border-t border-[var(--profile-border)] px-4 py-3 sm:px-5 sm:py-4`}>
        <div className="min-w-0 basis-48 grow break-words">
          <p className="text-xs font-medium">YouTube</p>
          <h3 className="mt-0.5 text-base font-semibold leading-snug tracking-tight sm:text-lg">{highlight.title}</h3>
        </div>
        <a className={externalAction} href={external.href} target="_blank" rel="noopener noreferrer">
          Abrir no YouTube <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
        </a>
      </div>
    </article>;
  }

  return <article className={`${card} ${metadata} p-3 sm:p-4`}>
    <div className="flex min-w-0 grow items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--profile-accent)] text-[color:var(--profile-accent-ink)]">
        <Link2 aria-hidden="true" className="size-4" />
      </span>
      <div className="min-w-0 break-words">
        <h3 className="font-semibold">{highlight.title}</h3>
        <p className="text-xs">{external.hostname}</p>
      </div>
    </div>
    <a className={externalAction} href={external.href} target="_blank" rel="noopener noreferrer">
      Abrir link <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
    </a>
  </article>;
}

function parseHttps(value: string) {
  try {
    const link = new URL(value);
    return link.protocol === "https:" && !link.username && !link.password ? link : null;
  } catch {
    return null;
  }
}
