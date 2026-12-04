import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, ExternalLink, Hand, Search, Trophy, UserPlus, UserCheck } from "lucide-react";
import { type FormEvent, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { formField, primaryAction } from "../../components/ui/form-styles";
import { api } from "../../lib/api";
import { getApiErrorMessage } from "../../lib/api-error";
import { ProfileHighlights } from "./ProfileHighlights";
import type { CommunityProfile, DirectoryPage, PersonalProfileView, Profile } from "./profile-data";
import { ProfileEditor } from "./ProfileEditor";
import { ShareProfileButton } from "./ShareProfileButton";
import { ProfileAvatar, ProfileHero, ProfileSpace } from "./ProfileAppearance";

const profileKey = ["profiles"];
const personalKey = [...profileKey, "me"];
const panel = "rounded-xl border border-slate-200 bg-white p-4 sm:p-5";
const link = "inline-flex min-h-11 items-center font-medium text-emerald-700 underline";
const secondary = "inline-flex min-h-11 items-center rounded-lg border border-slate-200 px-3 text-sm font-medium disabled:opacity-60";

export function MyProfilePage() {
  const view = useQuery({
    queryKey: [...profileKey, "me", "view"],
    queryFn: async () => (await api.get<PersonalProfileView | null>("/profiles/me/view")).data || null,
  });
  if (view.isSuccess && view.data) {
    return <ProfilePresentation person={view.data.profile} heading privatePreview={!view.data.visible} actions={<>
      {view.data.visible && <ShareProfileButton key={view.data.profile.username} username={view.data.profile.username} />}
      <EditProfileLink />
    </>} />;
  }

  return <section className="mx-auto w-full max-w-7xl space-y-4 px-3 py-4 sm:px-6 md:py-6">
    <h1 className="text-2xl font-semibold">Meu perfil</h1>
    {view.isPending && <p role="status">Carregando perfil…</p>}
    {view.error && <p role="alert">{getApiErrorMessage(view.error, "Não foi possível carregar seu perfil.")}</p>}
    {view.isSuccess && <div className={`${panel} space-y-3`}>
      <p className="text-sm text-slate-600">Crie seu perfil para escolher um avatar e montar seu espaço na comunidade.</p>
      <Link className={link} to="/profile/edit">Criar perfil</Link>
    </div>}
  </section>;
}

export function EditProfilePage() {
  const profile = useQuery({
    queryKey: personalKey,
    queryFn: async () => (await api.get<Profile | null>("/profiles/me")).data || null,
  });
  return <section className="space-y-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold">Editar perfil</h1>
        <p className="mt-1 text-sm text-slate-600">Escolha seu avatar, sua capa e as informações que quiser compartilhar.</p>
      </div>
      <Link className={link} to="/profile">Voltar ao meu perfil</Link>
    </div>
    {profile.isPending && <p role="status">Carregando perfil…</p>}
    {profile.error && <p role="alert">{getApiErrorMessage(profile.error, "Não foi possível carregar seu perfil.")}</p>}
    {profile.isSuccess && <ProfileEditor profile={profile.data} />}
  </section>;
}

export function CommunityPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const after = params.get("after") ?? "";
  const following = params.get("following") === "true";
  const scope: Record<string, string> = following ? { following: "true" } : {};
  const directory = useQuery({
    queryKey: [...profileKey, "directory", query, after, following],
    queryFn: async () => (await api.get<DirectoryPage>("/profiles/directory", { params: { query, after, ...(following ? { following } : {}) } })).data,
    gcTime: 0,
    refetchInterval: 30_000,
  });
  const next = directory.data?.next;
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    setParams({ ...scope, ...(text ? { q: text } : {}) });
  }

  return <section className="space-y-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold">Comunidade</h1>
        <p className="mt-1 text-sm text-slate-600">Encontre pessoas pelo nome ou pelo @usuário.</p>
      </div>
      <Link className={link} to="/profile">Meu perfil</Link>
    </div>
    <nav aria-label="Lista da comunidade" className="flex flex-wrap gap-2">
      <button type="button" aria-pressed={!following} className={following ? secondary : primaryAction}
        onClick={() => setParams(query ? { q: query } : {})}>Todos os perfis</button>
      <button type="button" aria-pressed={following} className={following ? primaryAction : secondary}
        onClick={() => setParams({ ...(query ? { q: query } : {}), following: "true" })}>Seguindo</button>
    </nav>
    <form className={`${panel} flex flex-wrap items-end gap-3`} onSubmit={search}>
      <label className="grid min-w-0 basis-52 grow gap-1 text-sm font-medium">Nome ou @usuário
        <input key={query} className={formField} name="q" defaultValue={query} maxLength={64} type="search" />
      </label>
      <button type="submit" className={`inline-flex items-center ${primaryAction}`}><Search aria-hidden="true" className="mr-2 size-4" />Buscar</button>
    </form>
    {directory.isPending && <p role="status">Buscando perfis…</p>}
    {directory.error && <p role="alert">{getApiErrorMessage(directory.error, "Não foi possível carregar a comunidade.")}</p>}
    {query && <Link className={link} to={following ? "/community?following=true" : "/community"}>Limpar busca</Link>}
    {directory.isSuccess && <>
      {directory.data.items.length === 0 && <p className="text-sm text-slate-600">{following && !query ? "Você ainda não segue nenhum perfil visível." : "Nenhum perfil visível encontrado."}</p>}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {directory.data.items.map((profile) => <li key={profile.username}>
          <Link to={`/community/${profile.username}`}
            className="group flex h-full flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
            <div className="flex min-w-0 items-center gap-3">
              <ProfileAvatar styleKey={profile.avatarStyle || "initials"} name={profile.displayName} small />
              <div className="min-w-0 break-words">
                <h2 className="font-semibold text-slate-950 group-hover:underline">{profile.displayName}</h2>
                <p className="text-sm text-slate-600">@{profile.username}</p>
              </div>
            </div>
            {profile.tagline && <p className="line-clamp-2 break-words text-sm text-slate-700">{profile.tagline}</p>}
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                Ver perfil <ArrowRight className="size-4" aria-hidden="true" />
              </span>
              {profile.hasContact && <span className="text-xs text-slate-600">Contato disponível</span>}
            </div>
          </Link>
        </li>)}
      </ul>
      <div className="flex flex-wrap gap-2">
        {after && <button type="button" className={secondary} onClick={() => setParams({ ...scope, ...(query ? { q: query } : {}) })}>Voltar ao início</button>}
        {next && <button type="button" className={secondary}
          onClick={() => setParams({ ...scope, q: query, after: next })}>Próximos perfis</button>}
      </div>
    </>}
  </section>;
}

export function CommunityProfilePage() {
  const { username = "" } = useParams();
  const client = useQueryClient();
  const key = [...profileKey, "person", username];
  const lookup = useQuery({
    queryKey: key,
    queryFn: async () => (await api.get<CommunityProfile>(`/profiles/people/${encodeURIComponent(username)}`)).data,
    gcTime: 0,
    refetchInterval: 30_000,
    retry: false,
  });
  const reaction = useMutation({
    mutationFn: (active: boolean) => active
      ? api.put(`/profiles/people/${encodeURIComponent(username)}/applause`)
      : api.delete(`/profiles/people/${encodeURIComponent(username)}/applause`),
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });

  const follow = useMutation({
    mutationFn: (active: boolean) => {
      const route = `/profiles/people/${encodeURIComponent(username)}/follow`;
      return active ? api.put(route) : api.delete(route);
    },
    onSettled: () => client.invalidateQueries({ queryKey: profileKey }),
  });

  const person = lookup.isSuccess ? lookup.data : null;
  if (!person) {
    return <section className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 md:py-6">
      {lookup.isPending && <p role="status">Carregando perfil…</p>}
      {lookup.error && <p role="alert">{getApiErrorMessage(lookup.error, "Este perfil não está disponível.")}</p>}
    </section>;
  }

  return <ProfilePresentation person={person} heading actions={<>
    {person.canFollow && <button type="button" disabled={follow.isPending}
      className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold hover:underline disabled:opacity-60 ${person.followed
        ? "border border-[var(--profile-border)]"
        : "bg-[var(--profile-accent)] text-[color:var(--profile-accent-ink)]"}`}
      onClick={() => follow.mutate(!person.followed)}>
      {person.followed ? <UserCheck className="size-4" aria-hidden="true" /> : <UserPlus className="size-4" aria-hidden="true" />}
      {person.followed ? "Deixar de seguir" : "Seguir"}
    </button>}
    {person.canApplaud && <button className="inline-flex min-h-11 items-center rounded-lg border border-[var(--profile-border)] px-3 text-sm font-medium hover:underline disabled:opacity-60"
      type="button" aria-pressed={person.applauded} disabled={reaction.isPending}
      onClick={() => reaction.mutate(!person.applauded)}>
      <Hand className="mr-2 size-4" aria-hidden="true" />{person.applauded ? "Remover aplauso" : "Aplaudir"}
    </button>}
    {person.ownProfile ? <EditProfileLink /> : <ShareProfileButton key={person.username} username={person.username} />}
  </>}>
    {!person.ownProfile && !person.canApplaud && <Link to="/profile/edit" className="text-sm underline">Ativar meu perfil para seguir e aplaudir</Link>}
    {follow.error && <p role="alert">{getApiErrorMessage(follow.error, "Não foi possível atualizar quem você segue.")}</p>}
    {reaction.error && <p role="alert">{getApiErrorMessage(reaction.error, "Não foi possível atualizar o aplauso.")}</p>}
  </ProfilePresentation>;
}

function EditProfileLink() {
  return <Link to="/profile/edit"
    className="inline-flex min-h-11 items-center rounded-lg border border-[var(--profile-border)] px-3 text-sm font-semibold hover:underline">
    Editar perfil
  </Link>;
}

function ProfilePresentation({ person, heading, privatePreview, actions, children }: {
  person: CommunityProfile; heading?: boolean; privatePreview?: boolean; actions?: ReactNode; children?: ReactNode;
}) {
  const contact = secureContact(person.contactUrl);
  return <ProfileSpace appearance={person} fullPage>
    <ProfileHero {...person} heading={heading} privatePreview={privatePreview} actions={
      <div className="flex flex-wrap items-start gap-2">
        {contact && <a href={contact.href} target="_blank" rel="noopener noreferrer"
          className="inline-flex min-h-11 min-w-0 flex-wrap items-center gap-x-2 rounded-lg bg-[var(--profile-accent)] px-3 text-sm font-semibold text-[color:var(--profile-accent-ink)] hover:underline">
          Contato <span className="max-w-44 truncate text-xs font-normal">· {contact.hostname}</span>
          <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
        </a>}
        {actions}
      </div>
    }>
      <div className="flex flex-wrap items-center gap-4">
        <p role="status" className="text-sm">{person.applause} {person.applause === 1 ? "aplauso" : "aplausos"}</p>
        {typeof person.followers === "number" && typeof person.following === "number" &&
          <p role="status" className="text-sm">{person.followers} {person.followers === 1 ? "seguidor" : "seguidores"} · Seguindo {person.following}</p>}
        {children}
      </div>
    </ProfileHero>
    <ProfileHighlights highlights={person.highlights} />
    {person.showsBadges && <section aria-labelledby="public-badges" className="space-y-3 rounded-2xl border border-[var(--profile-border)] bg-[var(--profile-surface)] p-4 sm:p-5">
      <h2 id="public-badges" className="text-lg font-semibold">Emblemas conquistados</h2>
      {person.badges.length === 0 ? <p className="text-sm">Nenhum emblema conquistado ainda.</p> :
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {person.badges.map((badge) => <li key={`${badge.track}/${badge.title}`} className="flex items-center gap-2 rounded-lg border border-[var(--profile-border)] bg-[var(--profile-page)] p-3">
            <Trophy className="size-5 shrink-0" aria-hidden="true" /> {badge.title}
          </li>)}
        </ul>}
    </section>}
  </ProfileSpace>;
}

function secureContact(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}
