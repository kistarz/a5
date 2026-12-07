// shapes

export type WatchStatus = 'watching' | 'finished' | 'planned';
export type Tier = 'S' | 'A' | 'B' | 'C' | 'D';
export const TIERS: Tier[] = ['S', 'A', 'B', 'C', 'D'];

// shwo from api
export interface Media {
  id: number;
  title: { romaji: string | null; english: string | null };
  coverImage: { large: string | null; color: string | null };
  episodes: number | null;
  genres: string[];
  status: 'FINISHED' | 'RELEASING' | 'NOT_YET_RELEASED' | 'CANCELLED' | 'HIATUS' | null;
  averageScore: number | null;
  season: string | null;
  seasonYear: number | null;
  format: string | null;
  description: string | null;
  nextAiringEpisode: { airingAt: number; episode: number } | null;
}

// one show saved
export interface LibraryEntry {
  id: number;                 // anilistmedia id
  title: string;
  cover: string | null;
  color: string | null;
  genres: string[];
  totalEpisodes: number | null;
  season: number;             // season
  episode: number;            // last episode watched
  status: WatchStatus;
  rating: number;             // 0–5 hearts
  tier: Tier | null;
  awaitingSequel: boolean;    // shows up in the Waiting Room
  nextAiring: { airingAt: number; episode: number } | null;
  addedAt: number;
  updatedAt: number;
  finishedAt: number | null;
}

// waiting room info abt next szn
export interface SequelInfo {
  id: number;
  title: string;
  cover: string | null;
  status: Media['status'];
  // seconds
  target: number | null;
  // label for countdown
  label: string;
}

export interface Recommendation {
  media: Media;
  because: string;
}

export function displayTitle(m: Pick<Media, 'title'>): string {
  return m.title.english || m.title.romaji || 'Untitled';
}

// season number approx
export function parseSeason(title: string): number {
  const a = title.match(/season\s*(\d+)/i);
  if (a) return +a[1];
  const b = title.match(/(\d+)(?:st|nd|rd|th)\s+season/i);
  if (b) return +b[1];
  return 1;
}
