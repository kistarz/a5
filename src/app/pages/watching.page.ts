import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnimeCard } from '../components/anime-card';
import { Countdown } from '../components/countdown';
import { AniListService } from '../core/anilist.service';
import { LibraryService } from '../core/library.service';
import { LibraryEntry, Recommendation, displayTitle } from '../core/models';
import { Announcer } from '../core/ui.services';

@Component({
  selector: 'app-watching-page',
  imports: [AnimeCard, Countdown, RouterLink],
  template: `
    <div class="page">
      <section class="hero">
        <div>
          <span class="sticker">Tonight's queue</span>
          <h1 id="page-title" tabindex="-1" style="margin-top: 14px">
            What are we<br><span class="highlight pink" style="margin-top: 6px">bingeing</span> tonight?
          </h1>
          <p>Tap <b>+1 EP</b> after every episode and Bingebun remembers exactly where you left off.</p>
        </div>
        <div class="stat-grid" aria-label="Your stats">
          <div class="stat" style="background: var(--blue)"><strong>{{ lib.watching().length }}</strong><span>Watching</span></div>
          <div class="stat" style="background: var(--pink)"><strong>{{ lib.finished().length }}</strong><span>Finished</span></div>
          <div class="stat" style="background: var(--blue-pale)"><strong>{{ lib.waiting().length }}</strong><span>Waiting on sequels</span></div>
          <div class="stat" style="background: var(--pink-pale)"><strong>{{ lib.episodesLogged() }}</strong><span>Episodes logged</span></div>
        </div>
      </section>

      <section class="section" aria-labelledby="cw">
        <div class="section-head">
          <h2 id="cw">Currently watching</h2>
          @if (genres().length > 1) {
            <div class="chip-row" role="group" aria-label="Filter by genre">
              @for (g of genres(); track g) {
                <button type="button" class="btn small toggle" [attr.aria-pressed]="genre() === g" (click)="genre.set(g)">{{ g }}</button>
              }
            </div>
          }
        </div>

        @if (!lib.ready()) {
          <p class="muted">Loading your library…</p>
        } @else if (!lib.watching().length) {
          <div class="empty">
            <h3>Nothing in your queue yet</h3>
            <p>Search for a show to start tracking it@if (!lib.entries().length) {, or load a few popular ones to try things out}.</p>
            <div class="chip-row" style="justify-content: center">
              <a routerLink="/search" class="btn pink">Find a show</a>
              @if (!lib.entries().length) {
                <button type="button" class="btn blue" (click)="starter()" [disabled]="loadingStarter()">
                  {{ loadingStarter() ? 'Fetching from AniList…' : 'Try a starter shelf' }}
                </button>
              }
            </div>
            @if (starterError()) { <p class="error" role="alert">{{ starterError() }}</p> }
          </div>
        } @else {
          <div class="card-grid">
            @for (e of shown(); track e.id) {
              <app-anime-card [id]="e.id" [title]="e.title" [cover]="e.cover" [color]="e.color"
                              [tag]="e.genres[0] ?? null" [corner]="'S' + e.season">
                <div class="muted">{{ epLabel(e) }}</div>
                <div class="progress" role="progressbar" [attr.aria-label]="e.title + ' progress'"
                     aria-valuemin="0" [attr.aria-valuemax]="e.totalEpisodes ?? null" [attr.aria-valuenow]="e.episode"
                     [attr.aria-valuetext]="epLabel(e)">
                  <div [style.width.%]="pct(e)"></div>
                </div>
                @if (e.nextAiring) {
                  <div class="muted">Next ep {{ e.nextAiring.episode }} <app-countdown [target]="e.nextAiring.airingAt" /></div>
                }
                <div class="actions">
                  <button type="button" class="btn small" (click)="back(e)" [disabled]="e.episode === 0"
                          [attr.aria-label]="'Undo one episode of ' + e.title">−1</button>
                  @if (isDone(e)) {
                    <button type="button" class="btn pink" (click)="finish(e)">Finish it!</button>
                  } @else {
                    <button type="button" class="btn pale-blue" (click)="plusOne(e)"
                            [attr.aria-label]="'Mark episode ' + (e.episode + 1) + ' of ' + e.title + ' watched'">+1 EP</button>
                  }
                </div>
              </app-anime-card>
            }
          </div>
        }
      </section>

      @if (lib.planned().length) {
        <section class="section" aria-labelledby="ptw">
          <h2 id="ptw" style="margin-bottom: 18px">Plan to watch</h2>
          <ul class="plan">
            @for (p of lib.planned(); track p.id) {
              <li class="card plan-item">
                <a [routerLink]="['/anime', p.id]">{{ p.title }}</a>
                <button type="button" class="btn small pink" (click)="start(p)">Start</button>
              </li>
            }
          </ul>
        </section>
      }

      @if (lib.watching().length) {
        <section class="section" aria-labelledby="rec">
          <div class="section-head">
            <div>
              <span class="sticker" style="background: var(--blue); transform: rotate(2deg)">Picked for you</span>
              <h2 id="rec" style="margin-top: 10px">Recommended series</h2>
            </div>
            <button type="button" class="btn" (click)="shuffle()" [disabled]="recState() === 'loading'">Shuffle picks</button>
          </div>
          @if (recState() === 'loading') {
            <p class="muted" aria-live="polite">Asking AniList for ideas…</p>
          } @else if (recState() === 'error') {
            <p class="error" role="alert">Couldn't load recommendations right now. {{ recError() }}</p>
          } @else {
            <div class="card-grid">
              @for (r of visibleRecs(); track r.media.id) {
                <app-anime-card [id]="r.media.id" [title]="title(r)" [cover]="r.media.coverImage.large"
                                [color]="r.media.coverImage.color"
                                [tag]="r.media.averageScore ? '★ ' + r.media.averageScore + '% on AniList' : null">
                  <div class="muted">Because you liked <span class="accent">{{ r.because }}</span></div>
                  <div class="chip-row">
                    @for (g of r.media.genres.slice(0, 2); track g) { <span class="mini" style="background: var(--blue-pale)">{{ g }}</span> }
                    @if (r.media.episodes) { <span class="mini" style="background: var(--pink-pale)">{{ r.media.episodes }} eps</span> }
                  </div>
                  @if (lib.has(r.media.id)) {
                    <button type="button" class="btn pink" aria-pressed="true" (click)="unplan(r)">On your list ✓</button>
                  } @else {
                    <button type="button" class="btn blue" aria-pressed="false" (click)="plan(r)">+ Plan to watch</button>
                  }
                </app-anime-card>
              } @empty {
                <p class="muted">No recommendations yet. Add a few more shows!</p>
              }
            </div>
          }
        </section>
      }

      @if (lib.waiting().length) {
        <a routerLink="/waiting" class="banner section">
          <span>
            <strong>{{ lib.waiting().length }} sequel{{ lib.waiting().length === 1 ? '' : 's' }} on your radar</strong>
            Peek at the countdowns in the Waiting Room.
          </span>
          <span class="btn">Open Waiting Room →</span>
        </a>
      }
    </div>
  `,
  styles: `
    .actions { margin-top: auto; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .mini { padding: 2px 10px; border: 2px solid var(--ink); border-radius: 999px; font-weight: 800; font-size: .75rem; }
    .plan { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 14px; }
    .plan-item { display: flex; align-items: center; gap: 12px; padding: 8px 8px 8px 18px; border-radius: 999px; box-shadow: var(--shadow-sm); }
    .plan-item a { font-family: var(--font-display); font-weight: 600; text-decoration: none; }
  `,
})
export class WatchingPage {
  protected lib = inject(LibraryService);
  private api = inject(AniListService);
  private announcer = inject(Announcer);

  protected readonly genre = signal('All');
  protected readonly genres = computed(() => {
    const set = new Set(this.lib.watching().flatMap((e) => e.genres.slice(0, 2)));
    return ['All', ...[...set].slice(0, 5)];
  });
  protected readonly shown = computed(() =>
    this.genre() === 'All' ? this.lib.watching() : this.lib.watching().filter((e) => e.genres.includes(this.genre())),
  );

  protected readonly recs = signal<Recommendation[]>([]);
  protected readonly recState = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  protected readonly recError = signal('');
  private readonly recOffset = signal(0);
  protected readonly visibleRecs = computed(() => {
    const all = this.recs();
    if (all.length <= 4) return all;
    const start = this.recOffset() % all.length;
    return [...all, ...all].slice(start, start + 4);
  });

  protected readonly loadingStarter = signal(false);
  protected readonly starterError = signal('');

  constructor() {
    // Once the library loads: refresh airing data and fetch recommendations.
    effect(() => {
      if (this.lib.ready() && this.recState() === 'idle' && this.lib.watching().length) {
        this.lib.refreshAiring();
        this.loadRecs();
      }
    });
  }

  private async loadRecs(): Promise<void> {
    this.recState.set('loading');
    try {
      const ids = this.lib.watching().map((e) => e.id);
      const exclude = new Set(this.lib.entries().filter((e) => e.status !== 'planned').map((e) => e.id));
      this.recs.set(await this.api.recommendationsFor(ids, exclude, 8));
      this.recState.set('ready');
    } catch (err) {
      this.recError.set((err as Error).message);
      this.recState.set('error');
    }
  }

  protected shuffle(): void {
    this.recOffset.update((n) => n + 4);
    this.announcer.say('Showing new picks');
  }

  protected title(r: Recommendation): string {
    return displayTitle(r.media);
  }

  protected pct(e: LibraryEntry): number {
    return e.totalEpisodes ? Math.round((e.episode / e.totalEpisodes) * 100) : Math.min(100, e.episode * 4);
  }

  protected epLabel(e: LibraryEntry): string {
    return `Season ${e.season} · Ep ${e.episode}` + (e.totalEpisodes ? ` of ${e.totalEpisodes}` : ' (still airing)');
  }

  protected isDone(e: LibraryEntry): boolean {
    return !!e.totalEpisodes && e.episode >= e.totalEpisodes;
  }

  protected plusOne(e: LibraryEntry): void {
    this.lib.step(e.id, 1);
    const updated = this.lib.get(e.id)!;
    this.announcer.say(`${e.title}: episode ${updated.episode} watched.`);
  }

  protected back(e: LibraryEntry): void {
    this.lib.step(e.id, -1);
    this.announcer.say(`${e.title}: back to episode ${this.lib.get(e.id)!.episode}.`);
  }

  protected finish(e: LibraryEntry): void {
    this.lib.setStatus(e.id, 'finished');
    this.announcer.say(`${e.title} finished! Moved to your Finished shelf.`);
  }

  protected start(e: LibraryEntry): void {
    this.lib.setStatus(e.id, 'watching');
    this.announcer.say(`Started ${e.title}.`);
  }

  protected plan(r: Recommendation): void {
    this.lib.add(r.media, 'planned');
    this.announcer.say(`${this.title(r)} added to plan to watch.`);
  }

  protected unplan(r: Recommendation): void {
    const e = this.lib.get(r.media.id);
    if (e?.status === 'planned') this.lib.remove(r.media.id);
    this.announcer.say(`${this.title(r)} removed from plan to watch.`);
  }

  protected async starter(): Promise<void> {
    this.loadingStarter.set(true);
    this.starterError.set('');
    try {
      await this.lib.loadStarterShelf();
      this.announcer.say('Starter shelf added.');
    } catch (err) {
      this.starterError.set('AniList could not be reached: ' + (err as Error).message);
    } finally {
      this.loadingStarter.set(false);
    }
  }
}
