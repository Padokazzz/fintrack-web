import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Camera, ImagePlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { formField, primaryAction } from "../../components/ui/form-styles";
import { api } from "../../lib/api";
import { getApiErrorMessage } from "../../lib/api-error";
import { avatars, covers, coverStyle, defaultAppearance, palettes, profileColors } from "./appearance-options";
import { ProfileAvatar, ProfileHero, ProfileSpace } from "./ProfileAppearance";
import { ProfileHighlights } from "./ProfileHighlights";
import { HighlightEditor, type DraftHighlight } from "./HighlightEditor";
import { previewHighlights } from "./highlight-options";
import { interestOptions, maxInterests, readAvatar, readCover, type BadgeChoice, type HighlightInput, type Profile } from "./profile-data";

type Draft = Omit<Profile, "photo" | "coverPhoto" | "highlights" | "pinnedBadgeId" | "contactUrl" | "progress"> & { pinnedBadgeId: string; contactUrl: string };
type PhotoSelection = Awaited<ReturnType<typeof readAvatar>>;
type SaveProfile = Draft & {
  photoPixels?: string; removePhoto: boolean; coverPixels?: string; removeCoverPhoto: boolean; highlights: HighlightInput[];
};

const panel = "rounded-xl border border-slate-200 bg-white p-4 sm:p-5";
const choice = "relative flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-xl border border-slate-200 p-2 text-center text-xs font-medium has-[:checked]:border-emerald-600 has-[:checked]:ring-1 has-[:checked]:ring-emerald-600 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-emerald-700";

function Selected({ active }: { active: boolean }) {
  return active ? <Check aria-hidden="true" className="absolute right-1 top-1 size-4 rounded-full bg-emerald-800 p-0.5 text-white" /> : null;
}

export function ProfileEditor({ profile }: { profile: Profile | null }) {
  const client = useQueryClient();
  const [draft, setDraft] = useState<Draft>(() => ({
    username: profile?.username ?? "", displayName: profile?.displayName ?? "", bio: profile?.bio ?? "",
    visible: profile?.visible ?? false, showBadges: profile?.showBadges ?? false,
    tagline: profile?.tagline ?? "", interests: profile?.interests ?? [], pinnedBadgeId: profile?.pinnedBadgeId ?? "",
    avatarStyle: profile?.avatarStyle === "photo" && !profile.photo
      ? "initials" : profile?.avatarStyle ?? defaultAppearance.avatarStyle,
    palette: profile?.palette ?? defaultAppearance.palette, cover: profile?.cover ?? defaultAppearance.cover,
    pageColor: profile?.pageColor ?? "", accentColor: profile?.accentColor ?? "", contactUrl: profile?.contactUrl ?? "",
  }));
  const [highlights, setHighlights] = useState<DraftHighlight[]>(() =>
    (profile?.highlights ?? []).map(({ title, url }, index) => ({ title, url, key: `saved-${index}` })));
  const [pendingCover, setPendingCover] = useState<PhotoSelection>();
  const [removeCoverPhoto, setRemoveCoverPhoto] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<PhotoSelection>();
  const [removePhoto, setRemovePhoto] = useState(false);
  const [preparing, setPreparing] = useState<"avatar" | "cover" | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [coverError, setCoverError] = useState("");
  const badges = useQuery({
    queryKey: ["profiles", "earned-badges"],
    queryFn: async () => (await api.get<BadgeChoice[]>("/profiles/me/badges")).data ?? [],
  });
  const pinned = Array.isArray(badges.data) ? badges.data.find((badge) => badge.id === draft.pinnedBadgeId) : undefined;
  const photo = pendingPhoto?.photo ?? (removePhoto ? null : profile?.photo);
  const coverPhoto = pendingCover?.photo ?? (removeCoverPhoto ? null : profile?.coverPhoto);
  const colors = profileColors(draft.palette, draft.pageColor, draft.accentColor);
  const save = useMutation({
    mutationFn: (data: SaveProfile) => api.put("/profiles/me", data),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["profiles"] });
      setPendingPhoto(undefined);
      setRemovePhoto(false);
      setPendingCover(undefined);
      setRemoveCoverPhoto(false);
    },
  });

  function update<Key extends keyof Draft>(key: Key, value: Draft[Key]) {
    if (save.isSuccess) save.reset();
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const username = draft.username.trim().toLowerCase();
    setDraft((current) => ({ ...current, username }));
    save.mutate({ ...draft, username, contactUrl: draft.contactUrl.trim(), photoPixels: pendingPhoto?.pixels, removePhoto,
      coverPixels: pendingCover?.pixels, removeCoverPhoto,
      highlights: highlights.map(({ title, url }) => ({ title, url })),
    });
  }

  async function chooseImage(image: File, purpose: "avatar" | "cover") {
    const setError = purpose === "avatar" ? setPhotoError : setCoverError;
    setError("");
    setPreparing(purpose);
    try {
      if (purpose === "avatar") {
        setPendingPhoto(await readAvatar(image));
        setRemovePhoto(false);
        update("avatarStyle", "photo");
      } else {
        setPendingCover(await readCover(image));
        setRemoveCoverPhoto(false);
        update("cover", "upload");
      }
    } catch (error) {
      setError(error instanceof Error && error.message.startsWith("Escolha")
        ? error.message : "Não foi possível preparar a imagem. Tente outro arquivo.");
    } finally {
      setPreparing(null);
    }
  }


  return <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(17rem,1fr)]">
    <aside className="space-y-2 lg:sticky lg:top-4 lg:col-start-2 lg:row-start-1" aria-label="Prévia do perfil">
      <p className="text-sm font-semibold text-slate-700">Prévia do perfil</p>
      <ProfileSpace appearance={draft}>
        <ProfileHero {...draft} photo={photo} coverPhoto={coverPhoto} progress={profile?.progress} pinnedBadge={draft.showBadges ? pinned : null} privatePreview={!draft.visible} />
        <ProfileHighlights highlights={previewHighlights(highlights)} />
      </ProfileSpace>
    </aside>
    <form onSubmit={submit} className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-1">
      <section className={`${panel} space-y-5`} aria-labelledby="profile-appearance">
        <h2 id="profile-appearance" className="text-lg font-semibold">Aparência</h2>
        <fieldset className="space-y-2">
          <legend className="font-medium">Avatar</legend>
          <div className="grid grid-cols-3 gap-2 min-[390px]:grid-cols-4">
            {avatars.map((avatar) => <label key={avatar.key} className={choice}>
              <input className="sr-only" type="radio" name="avatar" checked={draft.avatarStyle === avatar.key}
                onChange={() => update("avatarStyle", avatar.key)} />
              <ProfileAvatar styleKey={avatar.key} name="" small />
              <span className="break-words">{avatar.name}</span>
              <Selected active={draft.avatarStyle === avatar.key} />
            </label>)}
            <label className={choice}>
              <input className="sr-only" type="radio" name="avatar" checked={draft.avatarStyle === "initials"}
                onChange={() => update("avatarStyle", "initials")} />
              <ProfileAvatar styleKey="initials" name={draft.displayName || "Meu Perfil"} small />
              <span>Iniciais</span>
              <Selected active={draft.avatarStyle === "initials"} />
            </label>
            {photo && <label className={choice}>
              <input className="sr-only" type="radio" name="avatar" checked={draft.avatarStyle === "photo"}
                onChange={() => update("avatarStyle", "photo")} />
              <ProfileAvatar styleKey="photo" name={draft.displayName} photo={photo} small />
              <span>Minha foto</span>
              <Selected active={draft.avatarStyle === "photo"} />
            </label>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium focus-within:outline-2">
              <Camera aria-hidden="true" className="size-4" /> {photo ? "Trocar foto" : "Enviar minha foto"}
              <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" disabled={!!preparing || save.isPending}
                onChange={(event) => {
                  const image = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (image) void chooseImage(image, "avatar");
                }} />
            </label>
            {photo && <button className="min-h-11 text-sm underline" type="button" disabled={!!preparing || save.isPending} onClick={() => {
              setPendingPhoto(undefined);
              setRemovePhoto(true);
              if (draft.avatarStyle === "photo") update("avatarStyle", "initials");
            }}>Remover minha foto</button>}
          </div>
          {preparing === "avatar" && <p role="status" className="text-sm">Preparando foto…</p>}
          {photoError && <p role="alert" className="text-sm">{photoError}</p>}
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="font-medium">Paleta</legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {palettes.map((palette) => <label key={palette.key} className={choice}>
              <input className="sr-only" type="radio" name="palette" checked={draft.palette === palette.key}
                onChange={() => update("palette", palette.key)} />
              <span aria-hidden="true" className="h-6 w-full rounded-md" style={coverStyle(palette.key, "liso")} />
              <span>{palette.name}</span>
              <Selected active={draft.palette === palette.key} />
            </label>)}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="font-medium">Cores da página</legend>
          <div className="flex flex-wrap gap-3">
            <label className="flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium">
              <input type="color" value={colors.page} onChange={(event) => update("pageColor", event.target.value)} className="size-8 cursor-pointer" />
              Fundo
            </label>
            <label className="flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium">
              <input type="color" value={colors.accent} onChange={(event) => update("accentColor", event.target.value)} className="size-8 cursor-pointer" />
              Destaque
            </label>
            {(draft.pageColor || draft.accentColor) && <button type="button" className="min-h-11 text-sm underline" onClick={() => {
              update("pageColor", "");
              update("accentColor", "");
            }}>Restaurar cores da paleta</button>}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="font-medium">Capa</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {covers.map((cover) => <label key={cover.key} className={choice}>
              <input className="sr-only" type="radio" name="cover" checked={draft.cover === cover.key}
                onChange={() => update("cover", cover.key)} />
              <span aria-hidden="true" className="h-9 w-full rounded-md" style={coverStyle(draft.palette, cover.key, draft.accentColor)} />
              <span>{cover.name}</span>
              <Selected active={draft.cover === cover.key} />
            </label>)}
            {coverPhoto && <label className={choice}>
              <input className="sr-only" type="radio" name="cover" checked={draft.cover === "upload"}
                onChange={() => update("cover", "upload")} />
              <img src={`data:image/png;base64,${coverPhoto}`} alt="" className="h-9 w-full rounded-md object-cover" />
              <span>Minha imagem</span>
              <Selected active={draft.cover === "upload"} />
            </label>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium focus-within:outline-2">
              <ImagePlus aria-hidden="true" className="size-4" /> {coverPhoto ? "Trocar imagem da capa" : "Enviar imagem de capa"}
              <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" disabled={!!preparing || save.isPending}
                onChange={(event) => {
                  const image = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (image) void chooseImage(image, "cover");
                }} />
            </label>
            {coverPhoto && <button type="button" className="min-h-11 text-sm underline" disabled={!!preparing || save.isPending} onClick={() => {
              setPendingCover(undefined);
              setRemoveCoverPhoto(true);
              if (draft.cover === "upload") update("cover", defaultAppearance.cover);
            }}>Remover imagem</button>}
          </div>
          <p className="text-xs text-slate-600">JPEG, PNG ou WebP até 8 MB, com recorte central na proporção 3:1.</p>
          {preparing === "cover" && <p role="status" className="text-sm">Preparando imagem…</p>}
          {coverError && <p role="alert" className="text-sm">{coverError}</p>}
        </fieldset>
      </section>
      <section className={`${panel} space-y-4`} aria-labelledby="profile-info">
        <h2 id="profile-info" className="text-lg font-semibold">Identidade</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium">Nome de usuário
            <input className={formField} value={draft.username} onChange={(event) => update("username", event.target.value)}
              minLength={3} maxLength={24} pattern="[a-zA-Z0-9][a-zA-Z0-9_]{2,23}" required aria-describedby="username-hint" />
            <span className="text-slate-600" id="username-hint">De 3 a 24 caracteres. Use letras, números ou sublinhado.</span>
          </label>
          <label className="grid gap-1 text-sm font-medium">Nome de exibição
            <input className={formField} value={draft.displayName} onChange={(event) => update("displayName", event.target.value)} maxLength={64} required />
            <span className="text-slate-600">Você pode usar um apelido.</span>
          </label>
        </div>
        <label className="grid gap-1 text-sm font-medium">Frase do perfil
          <input className={formField} value={draft.tagline} maxLength={72} placeholder="Um pouco sobre você em uma linha"
            onChange={(event) => update("tagline", event.target.value)} />
          <span className="text-slate-600">{draft.tagline.length}/72</span>
        </label>
        <label className="grid gap-1 text-sm font-medium">Bio
          <textarea className={formField} value={draft.bio} onChange={(event) => update("bio", event.target.value)} maxLength={280} rows={3} />
          <span className="text-slate-600">{draft.bio.length}/280</span>
        </label>
      </section>
      <section className={`${panel} space-y-5`} aria-labelledby="profile-personality">
        <h2 id="profile-personality" className="text-lg font-semibold">Seu espaço</h2>
        <fieldset className="space-y-2">
          <legend className="font-medium">Interesses</legend>
          <p className="text-sm text-slate-600" aria-live="polite">{draft.interests.length} de {maxInterests} selecionados</p>
          <div className="flex flex-wrap gap-2">
            {interestOptions.map(([id, label]) => {
              const selected = draft.interests.includes(id);
              return <label key={id}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-slate-200 px-3 text-sm has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50 has-[:disabled]:cursor-default has-[:disabled]:opacity-60 has-[:focus-visible]:outline-2">
                <input type="checkbox" className="sr-only" checked={selected} disabled={!selected && draft.interests.length >= maxInterests}
                  onChange={() => update("interests", selected
                    ? draft.interests.filter((interest) => interest !== id)
                    : [...draft.interests, id])} />
                {selected && <Check aria-hidden="true" className="size-4" />}
                {label}
              </label>;
            })}
          </div>
        </fieldset>
        <div className="space-y-2">
          <label className="grid gap-1 text-sm font-medium">Emblema em destaque
            <select className={formField} value={draft.pinnedBadgeId} disabled={badges.isPending || badges.isError}
              onChange={(event) => update("pinnedBadgeId", event.target.value)}>
              <option value="">Nenhum emblema fixado</option>
              {Array.isArray(badges.data) && badges.data.map((badge) => <option key={badge.id} value={badge.id}>{badge.title}</option>)}
            </select>
          </label>
          {badges.isPending && <p role="status" className="text-sm">Carregando seus emblemas…</p>}
          {badges.isError && <p role="alert" className="text-sm">Não foi possível carregar seus emblemas.</p>}
          {Array.isArray(badges.data) && badges.data.length === 0 && <Link className="text-sm font-medium text-emerald-700 underline" to="/gamification">Ver missões e emblemas</Link>}
          {draft.pinnedBadgeId && !draft.showBadges && <p className="text-sm text-slate-600">Ative a exibição dos emblemas em Visibilidade para mostrar o destaque.</p>}
        </div>
      </section>
      <section className={`${panel} space-y-2`} aria-labelledby="profile-contact">
        <h2 id="profile-contact" className="text-lg font-semibold">Contato</h2>
        <label className="grid gap-1 text-sm font-medium">Link de contato (opcional)
          <input className={formField} type="url" pattern="https://.+" maxLength={512} placeholder="https://"
            value={draft.contactUrl} onChange={(event) => update("contactUrl", event.target.value)}
            aria-describedby="contact-hint" />
        </label>
        <p id="contact-hint" className="text-sm text-slate-600">Pode ser um WhatsApp, rede social ou site. O botão aparece no seu perfil visível.</p>
      </section>
      <section className={panel} aria-label="Editar destaques">
        <HighlightEditor entries={highlights} onChange={(items) => {
          if (save.isSuccess) save.reset();
          setHighlights(items);
        }} />
      </section>
      <fieldset className={`${panel} space-y-2`}>
        <legend className="px-1 font-semibold">Visibilidade</legend>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" checked={draft.visible} onChange={(event) => update("visible", event.target.checked)} />
          Aparecer na comunidade do FinTrack
        </label>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" checked={draft.showBadges} onChange={(event) => update("showBadges", event.target.checked)} />
          Mostrar meus emblemas no perfil quando ele estiver visível
        </label>
        <p className="text-sm text-slate-600">Ao compartilhar emblemas, você também mostra seu nível e XP. A comunidade pode ver a identidade e a aparência que você compartilha. Seus dados financeiros ficam restritos à sua conta.</p>
      </fieldset>
      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 md:bottom-0 flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-2">
        <button className={primaryAction} type="submit" disabled={save.isPending || !!preparing}>
          {save.isPending ? "Salvando…" : "Salvar perfil"}
        </button>
        {profile?.visible && <Link className="text-sm font-medium text-emerald-700 underline" to={`/community/${profile.username}`}>Ver meu perfil na comunidade</Link>}
      </div>
      {save.isSuccess && <p role="status">Perfil salvo.</p>}
      {save.error && <p role="alert">{getApiErrorMessage(save.error, "Não foi possível salvar o perfil.")}</p>}
    </form>
  </div>;
}
