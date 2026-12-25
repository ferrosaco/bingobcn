import { foldTitle } from "@/lib/anilist";
import { kvGet, kvSet } from "@/lib/server/store";

const VOLUME_TTL = 1000 * 60 * 60 * 24 * 7;

type SearchHit = {
  record?: {
    series_id?: number;
    title?: string;
    type?: string;
  };
  hit_title?: string;
};

function volumeKey(title: string) {
  return `mangaupdates-volumes:${foldTitle(title)}`;
}

function parseVolumes(status: string | null | undefined): number | null {
  const match = status?.match(/^(\d+)\s+Volumes?\b/i);
  if (!match) return null;
  const volumes = Number(match[1]);
  return Number.isInteger(volumes) && volumes > 0 ? volumes : null;
}

async function searchSeries(title: string): Promise<number | null> {
  const response = await fetch("https://api.mangaupdates.com/v1/series/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ search: title, stype: "title" }),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { results?: SearchHit[] };
  const needle = foldTitle(title);
  const match = (payload.results ?? []).find((hit) => {
    const record = hit.record;
    if (!record?.series_id || record.type !== "Manga") return false;
    return foldTitle(record.title ?? "") === needle || foldTitle(hit.hit_title ?? "") === needle;
  });
  return match?.record?.series_id ?? null;
}

export async function volumesForTitle(title: string): Promise<number | null> {
  const clean = title.trim();
  if (!clean) return null;
  const cached = await kvGet<{ volumes: number | null }>(volumeKey(clean));
  if (cached) return cached.volumes;
  try {
    const seriesId = await searchSeries(clean);
    if (!seriesId) {
      await kvSet(volumeKey(clean), { volumes: null }, Date.now() + VOLUME_TTL);
      return null;
    }
    const response = await fetch(`https://api.mangaupdates.com/v1/series/${seriesId}`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const series = (await response.json()) as { status?: string };
    const volumes = parseVolumes(series.status);
    await kvSet(volumeKey(clean), { volumes }, Date.now() + VOLUME_TTL);
    return volumes;
  } catch {
    return null;
  }
}
