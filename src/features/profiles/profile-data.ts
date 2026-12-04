export type Appearance = {
  avatarStyle: string; palette: string; cover: string; pageColor?: string | null; accentColor?: string | null;
};
export type HighlightInput = { title: string; url: string };
export type ProfileHighlight = HighlightInput & { videoId: string | null };
export const maxHighlights = 3;

export type ProfileProgress = { level: number; xp: number };

export type BadgeChoice = { id: string; title: string; track: string };

export const interestOptions = [
  ["cafe", "Café"], ["livros", "Livros"], ["musica", "Música"], ["jogos", "Jogos"],
  ["natureza", "Natureza"], ["tecnologia", "Tecnologia"], ["viagens", "Viagens"], ["arte", "Arte"],
  ["pets", "Pets"], ["esportes", "Esportes"], ["cozinha", "Cozinha"], ["cinema", "Cinema"],
  ["aprendizado", "Aprendizado"], ["planejamento", "Planejamento"],
] as const;
export const maxInterests = 5;

export type Profile = Appearance & {
  username: string;
  displayName: string;
  bio: string;
  tagline: string;
  interests: string[];
  pinnedBadgeId: string | null;
  visible: boolean;
  progress?: ProfileProgress;
  showBadges: boolean;
  photo: string | null;
  coverPhoto: string | null;
  highlights: ProfileHighlight[];
  contactUrl: string | null;
};

export type ProfileIdentity = Pick<Profile, "displayName" | "avatarStyle" | "photo">;
export type PersonalProfileView = { profile: CommunityProfile; visible: boolean };

export type ProfileCard = Pick<Profile, "username" | "displayName" | "avatarStyle" | "tagline"> & { hasContact: boolean };
export type DirectoryPage = { items: ProfileCard[]; next: string | null };
export type CommunityProfile = Pick<Profile, "username" | "displayName" | "bio" | "tagline" | "interests" | "photo" | "coverPhoto" | "highlights" | "contactUrl" | keyof Appearance> & {
  showsBadges: boolean;
  progress?: ProfileProgress | null;
  badges: Omit<BadgeChoice, "id">[];
  pinnedBadge: Omit<BadgeChoice, "id"> | null;
  applause: number;
  applauded: boolean;
  canApplaud: boolean;
  ownProfile: boolean;
  followers: number;
  following: number;
  followed: boolean;
  canFollow: boolean;
};

export const readAvatar = (image: File) => readProfileImage(image, 192, 192);
export const readCover = (image: File) => readProfileImage(image, 600, 200);

async function readProfileImage(image: File, width: number, height: number) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(image.type) || image.size > 8 * 1024 * 1024)
    throw new Error("Escolha uma imagem JPEG, PNG ou WebP de até 8 MB.");

  const bitmap = await createImageBitmap(image);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("O navegador não conseguiu preparar a foto.");
    const fit = Math.min(bitmap.width / width, bitmap.height / height);
    const cropWidth = width * fit;
    const cropHeight = height * fit;
    context.drawImage(bitmap, (bitmap.width - cropWidth) / 2, (bitmap.height - cropHeight) / 2,
      cropWidth, cropHeight, 0, 0, width, height);
    const pixels = context.getImageData(0, 0, width, height).data;
    let binary = "";
    for (let start = 0; start < pixels.length; start += 8192)
      binary += String.fromCharCode(...pixels.subarray(start, start + 8192));
    return { pixels: btoa(binary), photo: canvas.toDataURL("image/png").split(",", 2)[1] };
  } finally {
    bitmap.close();
  }
}
