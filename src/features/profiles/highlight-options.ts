import type { HighlightInput, ProfileHighlight } from "./profile-data";

const youtube = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com", "youtube-nocookie.com"]);

export function previewHighlights(entries: HighlightInput[]): ProfileHighlight[] {
  const seen = new Set<string>();
  return entries.flatMap(({ title, url }) => {
    if (!title.trim()) return [];
    try {
      const link = new URL(url);
      if (link.protocol !== "https:" || link.username || link.password) return [];
      const parts = link.pathname.split("/").filter(Boolean);
      let candidate: string | null = null;
      if (!link.port && ["youtu.be", "www.youtu.be"].includes(link.hostname) && parts.length === 1)
        candidate = parts[0];
      if (!link.port && youtube.has(link.hostname)) {
        if (parts.length === 1 && parts[0] === "watch" && link.searchParams.getAll("v").length === 1)
          candidate = link.searchParams.get("v");
        if (parts.length === 2 && ["shorts", "live", "embed"].includes(parts[0]))
          candidate = parts[1];
      }
      const videoId = candidate && /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null;
      const href = videoId ? `https://www.youtube.com/watch?v=${videoId}` : link.href;
      if (seen.has(href)) return [];
      seen.add(href);
      return [{ title: title.trim(), url: href, videoId }];
    } catch {
      return [];
    }
  });
}
