// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { api } from "../../lib/api";
import { Header } from "../../components/layout/Header";
import { clearSession, saveUser } from "../../lib/auth-storage";
import { LanguageProvider } from "../../lib/i18n/LanguageProvider";
import { ThemeContext } from "../../lib/theme/theme-context";
import { CommunityPage, CommunityProfilePage, EditProfilePage, MyProfilePage } from "./ProfilePages";

vi.mock("../../lib/api", () => ({ api: { get: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
afterEach(() => { cleanup(); clearSession(); vi.resetAllMocks(); });

function renderRoutes(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter([
    { path: "/profile", element: <MyProfilePage /> },
    { path: "/profile/edit", element: <EditProfilePage /> },
    { path: "/community", element: <CommunityPage /> },
    { path: "/community/:username", element: <CommunityProfilePage /> },
  ], { initialEntries: [path] });
  render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>);
  return router;
}

it("creates a separate private identity with neither visibility option selected", async () => {
  vi.mocked(api.get).mockResolvedValue({ data: null });
  vi.mocked(api.put).mockResolvedValue({});
  renderRoutes("/profile/edit");
  const username = await screen.findByLabelText(/Nome de usuário/);
  expect(screen.getByRole<HTMLInputElement>("checkbox", { name: /Aparecer na comunidade/ }).checked).toBe(false);
  expect(screen.getByRole<HTMLInputElement>("checkbox", { name: /Mostrar meus emblemas/ }).checked).toBe(false);
  fireEvent.change(username, { target: { value: "Pessoa_A" } });
  fireEvent.change(screen.getByLabelText(/Nome de exibição/), { target: { value: "Apelido" } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar perfil" }));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith("/profiles/me", {
    username: "pessoa_a", displayName: "Apelido", bio: "", visible: false, showBadges: false,
    avatarStyle: "grao", palette: "mata", cover: "horizonte", photoPixels: undefined, removePhoto: false,
    tagline: "", interests: [], pinnedBadgeId: "",
    pageColor: "", accentColor: "", coverPixels: undefined, removeCoverPhoto: false, highlights: [], contactUrl: "",
  }));
});

it("shows only shared public badges and updates the applause state", async () => {
  let applauded = false;
  vi.mocked(api.get).mockImplementation(async () => ({ data: {
    username: "pessoa_a", displayName: "Apelido", bio: "Sobre mim", photo: null, avatarStyle: "mare", palette: "marinho", cover: "atlas",
    showsBadges: true, badges: [{ title: "Meta alcançada", track: "goals" }],
    applause: Number(applauded), applauded, canApplaud: true, ownProfile: false,
  } }));
  vi.mocked(api.put).mockImplementation(async () => { applauded = true; return {}; });
  vi.mocked(api.delete).mockImplementation(async () => { applauded = false; return {}; });
  renderRoutes("/community/pessoa_a");
  await screen.findByText("Meta alcançada");
  fireEvent.click(screen.getByRole("button", { name: "Aplaudir" }));
  const retract = await screen.findByRole("button", { name: "Remover aplauso" });
  expect(retract.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(retract);
  await screen.findByRole("button", { name: "Aplaudir" });
});

it("searches by handle and navigates to a community profile", async () => {
  vi.mocked(api.get).mockResolvedValue({ data: { items: [{ username: "pessoa_a", displayName: "Apelido" }], next: null } });
  renderRoutes("/community");
  await screen.findByRole("link", { name: /Apelido/ });
  fireEvent.change(screen.getByLabelText("Nome ou @usuário"), { target: { value: "@pessoa_a" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
  await waitFor(() => expect(api.get).toHaveBeenCalledWith("/profiles/directory", { params: { query: "@pessoa_a", after: "" } }));
  expect((await screen.findByRole("link", { name: /Apelido/ })).getAttribute("href")).toBe("/community/pessoa_a");
});


it("previews the name, original avatar and cover before saving", async () => {
  vi.mocked(api.get).mockResolvedValue({ data: null });
  vi.mocked(api.put).mockResolvedValue({});
  renderRoutes("/profile/edit");
  const preview = await screen.findByRole("complementary", { name: "Prévia do perfil" });
  await screen.findByRole("radio", { name: "Capivara" });
  fireEvent.click(screen.getByRole("radio", { name: "Capivara" }));
  fireEvent.click(screen.getByRole("radio", { name: "Terracota" }));
  fireEvent.click(screen.getByRole("radio", { name: "Órbita" }));
  fireEvent.change(screen.getByLabelText(/Nome de usuário/), { target: { value: "pessoa_b" } });
  fireEvent.change(screen.getByLabelText(/Nome de exibição/), { target: { value: "Meu Canto" } });
  expect(preview.textContent).toContain("Meu Canto");
  expect(preview.textContent).toContain("@pessoa_b");
  expect(preview.querySelector('[style*="fintrack-colecao.webp"]')?.getAttribute("style")).toContain("0% 100%");
  expect(preview.querySelector('[style*="repeating-radial-gradient"]')).toBeTruthy();
  expect(api.put).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Salvar perfil" }));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith("/profiles/me", expect.objectContaining({
    avatarStyle: "capivara", palette: "terracota", cover: "orbita",
  })));
});


it("offers all six new animals and previews the red panda from the new artwork", async () => {
  vi.mocked(api.get).mockResolvedValue({ data: null });
  renderRoutes("/profile/edit");
  const preview = await screen.findByRole("complementary", { name: "Prévia do perfil" });
  for (const name of ["Panda", "Panda-vermelho", "Raposa", "Canguru", "Arara", "Lontra"])
    expect(screen.getByRole("radio", { name })).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: "Panda-vermelho" }));
  expect(preview.querySelector('[style*="fintrack-animais.webp"]')?.getAttribute("style")).toContain("50% 0%");
});


it("previews a tagline, interests and an earned pin with sharing enabled", async () => {
  vi.mocked(api.get).mockImplementation(async (url) => ({ data: url === "/profiles/me/badges"
    ? [{ id: "daily-trio", title: "Trio do dia", track: "daily" }] : null }));
  vi.mocked(api.put).mockResolvedValue({});
  renderRoutes("/profile/edit");
  const preview = await screen.findByRole("complementary", { name: "Prévia do perfil" });
  fireEvent.change(screen.getByLabelText(/Frase do perfil/), { target: { value: "Um café por vez" } });
  for (const name of ["Café", "Livros", "Música", "Jogos", "Natureza"])
    fireEvent.click(screen.getByRole("checkbox", { name }));
  expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Tecnologia" }).disabled).toBe(true);
  expect(preview.textContent).toContain("Um café por vez");
  expect(preview.textContent).toContain("Café");
  await screen.findByRole("option", { name: "Trio do dia" });
  fireEvent.change(screen.getByRole("combobox", { name: "Emblema em destaque" }), { target: { value: "daily-trio" } });
  expect(preview.textContent).not.toContain("Trio do dia");
  fireEvent.click(screen.getByRole("checkbox", { name: /Mostrar meus emblemas/ }));
  expect(preview.textContent).toContain("Trio do dia");
  fireEvent.change(screen.getByLabelText(/Nome de usuário/), { target: { value: "pessoa_c" } });
  fireEvent.change(screen.getByLabelText(/Nome de exibição/), { target: { value: "Meu Canto" } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar perfil" }));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith("/profiles/me", expect.objectContaining({
    tagline: "Um café por vez", interests: ["cafe", "livros", "musica", "jogos", "natureza"], pinnedBadgeId: "daily-trio",
  })));
});


it("applies page colors and previews an ordered list of links and videos", async () => {
  vi.mocked(api.get).mockResolvedValue({ data: null });
  vi.mocked(api.put).mockResolvedValue({});
  renderRoutes("/profile/edit");
  const preview = await screen.findByRole("complementary", { name: "Prévia do perfil" });
  fireEvent.change(screen.getByLabelText("Fundo"), { target: { value: "#203040" } });
  fireEvent.change(screen.getByLabelText("Destaque"), { target: { value: "#eecc99" } });
  fireEvent.click(screen.getByRole("radio", { name: "Aurora" }));
  const add = screen.getByRole("button", { name: "Fixar link ou vídeo" });
  fireEvent.click(add);
  fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Vídeo favorito" } });
  fireEvent.change(screen.getByLabelText("Endereço do link"), { target: { value: "https://youtu.be/M7lc1UVf-VE" } });
  fireEvent.click(add);
  fireEvent.change(screen.getAllByLabelText("Título")[1], { target: { value: "Minha galeria" } });
  fireEvent.change(screen.getAllByLabelText("Endereço do link")[1], { target: { value: "https://example.com/" } });
  fireEvent.click(screen.getByRole("button", { name: "Subir destaque 2" }));
  expect(preview.querySelector('[style*="--profile-page: #203040"]')).toBeTruthy();
  expect(preview.textContent?.indexOf("Minha galeria")).toBeLessThan(preview.textContent?.indexOf("Vídeo favorito") ?? -1);
  expect(preview.querySelector("iframe")?.getAttribute("src")).toContain("autoplay=0");

  fireEvent.change(screen.getByLabelText(/Nome de usuário/), { target: { value: "pessoa_d" } });
  fireEvent.change(screen.getByLabelText(/Nome de exibição/), { target: { value: "Meu Canto" } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar perfil" }));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith("/profiles/me", expect.objectContaining({
    pageColor: "#203040", accentColor: "#eecc99", cover: "aurora",
    highlights: [
      { title: "Minha galeria", url: "https://example.com/" },
      { title: "Vídeo favorito", url: "https://youtu.be/M7lc1UVf-VE" },
    ],
  })));
});

it("renders the YouTube player on profile load with autoplay disabled", async () => {
  vi.mocked(api.get).mockResolvedValue({ data: {
    username: "pessoa_a", displayName: "Apelido", bio: "", avatarStyle: "grao", palette: "mata", cover: "aurora",
    coverPhoto: null, pageColor: "#203040", accentColor: "#eecc99",
    highlights: [{ title: "Meu vídeo", url: "https://www.youtube.com/watch?v=M7lc1UVf-VE", videoId: "M7lc1UVf-VE" }],
    showsBadges: false, badges: [], applause: 0, applauded: false, canApplaud: false, ownProfile: false,
  } });
  renderRoutes("/community/pessoa_a");
  const player = await screen.findByTitle("Meu vídeo");
  expect(screen.queryByRole("button", { name: "Reproduzir vídeo" })).toBeNull();
  const externalLink = screen.getByRole("link", { name: "Abrir no YouTube" });
  const title = screen.getByRole("heading", { name: "Meu vídeo" });
  expect(externalLink.getAttribute("rel")).toContain("noopener");
  expect(player.closest("article")).toBe(externalLink.closest("article"));
  expect(player.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(player.getAttribute("src")).toBe("https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?autoplay=0");
  expect(player.getAttribute("allow")).toContain("autoplay 'none'");
  expect(player.getAttribute("referrerpolicy")).toBe("strict-origin-when-cross-origin");
});


it("lets a visitor find a profile, reach its contact, and return to the same search", async () => {
  vi.mocked(api.get).mockImplementation(async (url) => ({ data: url === "/profiles/directory" ? {
    items: [{ username: "pessoa_b", displayName: "Ana", avatarStyle: "panda", tagline: "O meu espaço", hasContact: true }],
    next: null,
  } : {
    username: "pessoa_b", displayName: "Ana", tagline: "O meu espaço", avatarStyle: "panda", palette: "mata",
    cover: "atlas", highlights: [], interests: [], badges: [], applause: 0, canApplaud: false, ownProfile: false,
    contactUrl: "https://example.com/contato",
  } }));
  const router = renderRoutes("/community?q=%40pessoa_b");
  const profileLink = await screen.findByRole("link", { name: /Ana/ });
  expect(profileLink.textContent).toContain("Contato disponível");
  expect(profileLink.querySelector('[style*="fintrack-animais.webp"]')).toBeTruthy();
  fireEvent.click(profileLink);
  const contact = await screen.findByRole("link", { name: /Contato.*example.com/ });
  expect(contact.getAttribute("href")).toBe("https://example.com/contato");
  expect(contact.getAttribute("target")).toBe("_blank");
  expect(screen.getByRole("button", { name: "Copiar link" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Voltar à comunidade" })).toBeNull();
  expect(contact.closest('[style*="--profile-page"]')?.classList.contains("flex-1")).toBe(true);
  await act(async () => { await router.navigate(-1); });
  expect((await screen.findByLabelText("Nome ou @usuário") as HTMLInputElement).value).toBe("@pessoa_b");
});


it("opens the owner's profile in community view and shows the editor only after editing", async () => {
  const profile = { username: "padoka", displayName: "Padoka", bio: "Meu espaço", avatarStyle: "canguru",
    palette: "mata", cover: "horizonte", showsBadges: false, highlights: [], applause: 0, ownProfile: true,
    progress: { level: 3, xp: 245 } };
  vi.mocked(api.get).mockImplementation(async (url) => ({ data: url === "/profiles/me/view"
    ? { profile, visible: false } : url === "/profiles/me" ? { ...profile, visible: false } : [] }));

  renderRoutes("/profile");
  const name = await screen.findByRole("heading", { name: "Padoka" });
  const page = name.closest('[style*="--profile-page"]');
  expect(page?.classList.contains("flex-1")).toBe(true);
  expect(page?.querySelector('[style*="background-image"]')?.classList.contains("w-full")).toBe(true);
  expect(page?.querySelector('[style*="fintrack-animais.webp"]')?.closest(".relative.z-10")).toBeTruthy();
  expect(screen.getByRole("group", { name: "Progresso na gamificação" }).textContent).toContain("Nível 3");
  expect(screen.getByText("245 XP")).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Explorar comunidade" })).toBeNull();
  expect(screen.getByText("Privado")).toBeTruthy();
  expect(screen.queryByText("Prévia do perfil")).toBeNull();
  expect(screen.queryByRole("button", { name: "Salvar perfil" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Copiar link" })).toBeNull();
  expect(api.get).not.toHaveBeenCalledWith("/profiles/me");

  fireEvent.click(screen.getByRole("link", { name: "Editar perfil" }));
  expect(await screen.findByText("Prévia do perfil")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Salvar perfil" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Voltar ao meu perfil" }).getAttribute("href")).toBe("/profile");
});

it("uses the saved profile avatar in the header", async () => {
  saveUser({ userId: "user-1", name: "Conta", email: "example@example.com", token: "test" });
  vi.mocked(api.get).mockResolvedValue({ data: { displayName: "Padoka", avatarStyle: "canguru", photo: null } });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  render(<QueryClientProvider client={client}><MemoryRouter><LanguageProvider>
    <ThemeContext.Provider value={{ theme: "dark", resolvedTheme: "dark", setTheme: vi.fn() }}>
      <Header onMenuClick={() => {}} menuOpen={false} />
    </ThemeContext.Provider>
  </LanguageProvider></MemoryRouter></QueryClientProvider>);

  const shortcut = screen.getByRole("link", { name: /Meu perfil|My profile/ });
  await waitFor(() => expect(shortcut.querySelector('[style*="fintrack-animais.webp"]')).toBeTruthy());
  expect(shortcut.getAttribute("href")).toBe("/profile");
  expect(api.get).toHaveBeenCalledWith("/profiles/me/identity");
});

it("follows a profile, displays its follower count, and lets the user unfollow", async () => {
  let followed = false;
  vi.mocked(api.get).mockImplementation(async () => ({ data: {
    username: "pessoa_a", displayName: "Apelido", avatarStyle: "mare", interests: [], highlights: [],
    applause: 0, followers: Number(followed), following: 2, followed, canFollow: true,
  } }));
  vi.mocked(api.put).mockImplementation(async () => { followed = true; return {}; });
  vi.mocked(api.delete).mockImplementation(async () => { followed = false; return {}; });
  renderRoutes("/community/pessoa_a");
  fireEvent.click(await screen.findByRole("button", { name: "Seguir" }));
  const unfollow = await screen.findByRole("button", { name: "Deixar de seguir" });
  expect(api.put).toHaveBeenCalledWith("/profiles/people/pessoa_a/follow");
  expect(screen.getByText("1 seguidor · Seguindo 2")).toBeTruthy();
  fireEvent.click(unfollow);
  await screen.findByRole("button", { name: "Seguir" });
  expect(api.delete).toHaveBeenCalledWith("/profiles/people/pessoa_a/follow");
});

it("keeps searches scoped to the Seguindo list", async () => {
  vi.mocked(api.get).mockResolvedValue({ data: { items: [], next: null } });
  renderRoutes("/community");
  fireEvent.click(screen.getByRole("button", { name: "Seguindo" }));
  await screen.findByText("Você ainda não segue nenhum perfil visível.");
  fireEvent.change(screen.getByLabelText("Nome ou @usuário"), { target: { value: "@pessoa_a" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
  await waitFor(() => expect(api.get).toHaveBeenCalledWith("/profiles/directory", {
    params: { query: "@pessoa_a", after: "", following: true },
  }));
  expect(screen.getByRole("button", { name: "Seguindo" }).getAttribute("aria-pressed")).toBe("true");
});
