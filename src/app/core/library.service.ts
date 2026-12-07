import { Injectable, computed, inject, signal } from '@angular/core';
import { idb } from './idb';
import { AniListService } from './anilist.service';
import { LibraryEntry, Media, Tier, WatchStatus, displayTitle, parseSeason } from './models';

// users library of shows
@Injectable({ providedIn: 'root' })
export class LibraryService {
  private api = inject(AniListService);

  readonly entries = signal<LibraryEntry[]>([]);
  readonly ready = signal(false);

  readonly watching = computed(() =>
    this.entries().filter((e) => e.status === 'watching').sort((a, b) => b.updatedAt - a.updatedAt),
  );
  readonly finished = computed(() => this.entries().filter((e) => e.status === 'finished'));
  readonly planned = computed(() => this.entries().filter((e) => e.status === 'planned'));
  readonly waiting = computed(() => this.finished().filter((e) => e.awaitingSequel));

  readonly episodesLogged = computed(() =>
    this.entries().reduce((t, e) => t + (e.status === 'finished' ? e.totalEpisodes ?? e.episode : e.episode), 0),
  );
  // 24 min per ep
  readonly hoursWatched = computed(() => Math.round((this.episodesLogged() * 24) / 60));

  private refreshed = false;

  constructor() {
    idb
      .getAll<LibraryEntry>('library')
      .then((rows) => this.entries.set(rows))
      .catch((err) => console.error('Could not read IndexedDB', err))
      .finally(() => this.ready.set(true));
  }

  get(id: number): LibraryEntry | undefined {
    return this.entries().find((e) => e.id === id);
  }

  has(id: number): boolean {
    return this.entries().some((e) => e.id === id);
  }

  add(media: Media, status: WatchStatus): LibraryEntry {
    const now = Date.now();
    const title = displayTitle(media);
    const entry: LibraryEntry = {
      id: media.id,
      title,
      cover: media.coverImage.large,
      color: media.coverImage.color,
      genres: media.genres ?? [],
      totalEpisodes: media.episodes,
      season: parseSeason(title),
      episode: status === 'finished' ? media.episodes ?? 0 : 0,
      status,
      rating: 0,
      tier: null,
      awaitingSequel: false,
      nextAiring: media.nextAiringEpisode,
      addedAt: now,
      updatedAt: now,
      finishedAt: status === 'finished' ? now : null,
    };
    this.save(entry);
    return entry;
  }

  update(id: number, patch: Partial<LibraryEntry>): void {
    const current = this.get(id);
    if (!current) return;
    this.save({ ...current, ...patch, updatedAt: Date.now() });
  }

  remove(id: number): void {
    this.entries.update((list) => list.filter((e) => e.id !== id));
    idb.delete('library', id).catch((err) => console.error(err));
  }

  // +1 or -1 episode count
  step(id: number, delta: number): void {
    const e = this.get(id);
    if (!e) return;
    const max = e.totalEpisodes ?? Infinity;
    this.update(id, { episode: Math.max(0, Math.min(max, e.episode + delta)) });
  }

  setStatus(id: number, status: WatchStatus): void {
    const e = this.get(id);
    if (!e) return;
    const patch: Partial<LibraryEntry> = { status };
    if (status === 'finished') {
      patch.finishedAt = Date.now();
      if (e.totalEpisodes) patch.episode = e.totalEpisodes;
    } else {
      patch.awaitingSequel = false;
    }
    this.update(id, patch);
  }

  rewatch(id: number): void {
    this.update(id, { status: 'watching', episode: 0, awaitingSequel: false });
  }

  setRating(id: number, rating: number): void {
    this.update(id, { rating });
  }

  setTier(id: number, tier: Tier | null): void {
    this.update(id, { tier });
  }

  // episode totals are accurate
  async refreshAiring(): Promise<void> {
    if (this.refreshed) return;
    const ids = this.watching().map((e) => e.id);
    if (!ids.length) return;
    this.refreshed = true;
    try {
      const fresh = await this.api.getMany(ids);
      for (const m of fresh) {
        const e = this.get(m.id);
        if (!e) continue;
        const changed = e.totalEpisodes !== m.episodes || e.nextAiring?.airingAt !== m.nextAiringEpisode?.airingAt;
        if (changed) this.save({ ...e, totalEpisodes: m.episodes, nextAiring: m.nextAiringEpisode });
      }
    } catch (err) {
      this.refreshed = false;
      console.warn('Could not refresh airing info', err);
    }
  }

  // fill empty library with a few shows 
  async loadStarterShelf(): Promise<void> {
    const plan: { q: string; status: WatchStatus; episode?: number; rating?: number; tier?: Tier; waiting?: boolean }[] = [
      { q: "Frieren: Beyond Journey's End", status: 'watching', episode: 7 },
      { q: 'Spy x Family', status: 'watching', episode: 4 },
      { q: 'Dandadan', status: 'watching', episode: 11 },
      { q: 'Mob Psycho 100', status: 'finished', rating: 5, tier: 'S' },
      { q: 'Bocchi the Rock!', status: 'finished', rating: 5, tier: 'A', waiting: true },
      { q: 'Jujutsu Kaisen', status: 'finished', rating: 4, tier: 'B', waiting: true },
    ];
    // keep to one req at a time so anilist doesnt limit lol....
    for (const p of plan) {
      const [media] = await this.api.search(p.q);
      if (!media || this.has(media.id)) continue;
      const entry = this.add(media, p.status);
      const max = entry.totalEpisodes ?? 99;
      this.update(entry.id, {
        episode: p.status === 'watching' ? Math.min(p.episode ?? 1, max) : entry.episode,
        rating: p.rating ?? 0,
        tier: p.tier ?? null,
        awaitingSequel: !!p.waiting,
      });
    }
  }

  private save(entry: LibraryEntry): void {
    this.entries.update((list) => {
      const i = list.findIndex((e) => e.id === entry.id);
      if (i === -1) return [...list, entry];
      const copy = [...list];
      copy[i] = entry;
      return copy;
    });
    idb.put('library', entry).catch((err) => console.error('Could not save to IndexedDB', err));
  }
}
