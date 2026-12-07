import { Injectable } from '@angular/core';
import { Media, Recommendation, SequelInfo, displayTitle } from './models';

/**
 * Talks to the public AniList GraphQL API (https://graphql.anilist.co).
 * No API key is needed for public data, and the API allows CORS,
 * so the browser can call it directly.
 */
const ENDPOINT = 'https://graphql.anilist.co';

const MEDIA_FIELDS = `
  id
  title { romaji english }
  coverImage { large color }
  episodes
  genres
  status
  averageScore
  season
  seasonYear
  format
  description(asHtml: false)
  nextAiringEpisode { airingAt episode }
`;

interface RelationEdge {
  relationType: string;
  node: {
    id: number;
    type: string;
    title: Media['title'];
    coverImage: Media['coverImage'];
    status: Media['status'];
    startDate: { year: number | null; month: number | null; day: number | null };
    nextAiringEpisode: Media['nextAiringEpisode'];
  };
}

@Injectable({ providedIn: 'root' })
export class AniListService {
  private cache = new Map<string, unknown>();

  private async query<T>(query: string, variables: Record<string, unknown>): Promise<T> {
    const key = query + JSON.stringify(variables);
    if (this.cache.has(key)) return this.cache.get(key) as T;

    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.status === 429) throw new Error('AniList is busy right now (rate limit). Try again in a minute.');
    if (!res.ok || json.errors) throw new Error(json.errors?.[0]?.message ?? `AniList error ${res.status}`);

    this.cache.set(key, json.data);
    return json.data as T;
  }

  /** Search anime by name. */
  async search(term: string): Promise<Media[]> {
    const data = await this.query<{ Page: { media: Media[] } }>(
      `query ($search: String) {
        Page(perPage: 12) {
          media(search: $search, type: ANIME, sort: SEARCH_MATCH, isAdult: false) { ${MEDIA_FIELDS} }
        }
      }`,
      { search: term },
    );
    return data.Page.media;
  }

  /** One show's details. */
  async getMedia(id: number): Promise<Media> {
    const data = await this.query<{ Media: Media }>(
      `query ($id: Int) { Media(id: $id, type: ANIME) { ${MEDIA_FIELDS} } }`,
      { id },
    );
    return data.Media;
  }

  /** Fresh episode counts and airing times for several saved shows at once. */
  async getMany(ids: number[]): Promise<Media[]> {
    if (!ids.length) return [];
    const data = await this.query<{ Page: { media: Media[] } }>(
      `query ($ids: [Int]) { Page(perPage: 50) { media(id_in: $ids, type: ANIME) { ${MEDIA_FIELDS} } } }`,
      { ids },
    );
    return data.Page.media;
  }

  /** Shows similar to the ones the user is watching, highest-rated first. */
  async recommendationsFor(ids: number[], exclude: Set<number>, limit = 4): Promise<Recommendation[]> {
    if (!ids.length) return [];
    const data = await this.query<{
      Page: { media: { id: number; title: Media['title']; recommendations: { nodes: { mediaRecommendation: Media | null }[] } }[] };
    }>(
      `query ($ids: [Int]) {
        Page(perPage: 10) {
          media(id_in: $ids, type: ANIME) {
            id
            title { romaji english }
            recommendations(perPage: 5, sort: RATING_DESC) { nodes { mediaRecommendation { ${MEDIA_FIELDS} } } }
          }
        }
      }`,
      { ids: ids.slice(0, 10) },
    );

    // Take one pick from each watched show in turn so the list stays varied.
    const pools = data.Page.media.map((m) =>
      m.recommendations.nodes
        .map((n) => n.mediaRecommendation)
        .filter((r): r is Media => !!r)
        .map((media) => ({ media, because: displayTitle(m) })),
    );
    const picks: Recommendation[] = [];
    const seen = new Set(exclude);
    for (let round = 0; round < 5 && picks.length < limit; round++) {
      for (const pool of pools) {
        const next = pool.find((r) => !seen.has(r.media.id));
        if (next && picks.length < limit) {
          seen.add(next.media.id);
          picks.push(next);
        }
      }
    }
    return picks;
  }

  /** For each finished show, find its next season (if AniList knows of one). */
  async sequelsFor(ids: number[]): Promise<Map<number, SequelInfo | null>> {
    const result = new Map<number, SequelInfo | null>();
    if (!ids.length) return result;
    const data = await this.query<{ Page: { media: { id: number; relations: { edges: RelationEdge[] } }[] } }>(
      `query ($ids: [Int]) {
        Page(perPage: 50) {
          media(id_in: $ids, type: ANIME) {
            id
            relations {
              edges {
                relationType
                node {
                  id type status
                  title { romaji english }
                  coverImage { large color }
                  startDate { year month day }
                  nextAiringEpisode { airingAt episode }
                }
              }
            }
          }
        }
      }`,
      { ids },
    );

    for (const m of data.Page.media) {
      const sequels = m.relations.edges.filter((e) => e.relationType === 'SEQUEL' && e.node.type === 'ANIME');
      // Prefer one that is upcoming or airing; otherwise the first sequel at all.
      const edge =
        sequels.find((e) => e.node.status === 'NOT_YET_RELEASED' || e.node.status === 'RELEASING') ?? sequels[0];
      result.set(m.id, edge ? toSequel(edge.node) : null);
    }
    return result;
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function toSequel(n: RelationEdge['node']): SequelInfo {
  const { year, month, day } = n.startDate;
  let target: number | null = null;
  let label = 'Date TBA';

  if (n.status === 'RELEASING' && n.nextAiringEpisode) {
    target = n.nextAiringEpisode.airingAt;
    label = `Episode ${n.nextAiringEpisode.episode} airs soon`;
  } else if (n.status === 'RELEASING' || n.status === 'FINISHED') {
    label = 'Out now!';
  } else if (year && month && day) {
    target = Math.floor(new Date(year, month - 1, day).getTime() / 1000);
    label = `Premieres ${MONTHS[month - 1]} ${day}, ${year}`;
  } else if (year && month) {
    label = `${MONTHS[month - 1]} ${year}`;
  } else if (year) {
    label = `Sometime in ${year}`;
  }

  return { id: n.id, title: displayTitle(n), cover: n.coverImage.large, status: n.status, target, label };
}
