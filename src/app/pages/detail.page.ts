import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HeartRating } from '../components/heart-rating';
import { AniListService } from '../core/anilist.service';
import { LibraryService } from '../core/library.service';
import { Media, TIERS, Tier, WatchStatus, displayTitle } from '../core/models';
import { Announcer } from '../core/ui.services';

@Component({
  selector: 'app-detail-page',
  imports: [HeartRating, RouterLink, FormsModule],
  template: `
    <div class="page">
      <a routerLink="/" class="back">← Back to Watching</a>

      @if (state() === 'error') { <p class="error" role="alert">Couldn't load this show: {{ error() }}</p> }

      @if (media() || entry()) {
        <div class="layout">
          <div class="poster card" [style.background-color]="color() || 'var(--blue)'">
            @if (cover()) { <img [src]="cover()" [alt]="'Cover art for ' + title()"> }
            @else { <span class="initial" aria-hidden="true">{{ title().charAt(0) }}</span> }
          </div>

          <div class="info">
            @if (media()?.format) { <span class="sticker">{{ media()!.format }} @if (media()!.seasonYear) { · {{ media()!.seasonYear }} }</span> }
            <h1 id="page-title" tabindex="-1">{{ title() }}</h1>
            <div class="chip-row">
              @for (g of genres(); track g) { <span class="mini">{{ g }}</span> }
              @if (media()?.averageScore) { <span class="mini score">★ {{ media()!.averageScore }}% on AniList</span> }
            </div>
            @if (synopsis()) { <p class="synopsis">{{ synopsis() }}</p> }
            @else if (state() === 'loading') { <p class="muted">Loading details from AniList…</p> }

            @if (entry(); as e) {
              <section class="card panel" aria-labelledby="track">
                <h2 id="track">Your progress</h2>
                <div class="fields">
                  <label class="field">Status
                    <select class="input" [ngModel]="e.status" (ngModelChange)="setStatus($event)">
                      <option value="watching">Watching</option>
                      <option value="finished">Finished</option>
                      <option value="planned">Plan to watch</option>
                    </select>
                  </label>
                  <label class="field">Season
                    <input class="input num" type="number" min="1" max="99" [ngModel]="e.season" (ngModelChange)="patchNum('season', $event, 1)">
                  </label>
                  <label class="field">Episode
                    <input class="input num" type="number" min="0" [attr.max]="e.totalEpisodes" [ngModel]="e.episode" (ngModelChange)="patchNum('episode', $event, 0)">
                  </label>
                  <label class="field">Tier
                    <select class="input" [ngModel]="e.tier" (ngModelChange)="setTier($event)" [disabled]="e.status !== 'finished'">
                      <option [ngValue]="null">Unranked</option>
                      @for (t of tiers; track t) { <option [ngValue]="t">{{ t }} tier</option> }
                    </select>
                  </label>
                </div>
                <p class="muted">{{ e.totalEpisodes ? e.totalEpisodes + ' episodes in this season' : 'Episode count not announced yet' }}</p>
                <div class="row">
                  <app-heart-rating [value]="e.rating" [label]="e.title" (rated)="rate($event)" />
                  @if (e.status === 'finished') {
                    <label class="check"><input type="checkbox" [ngModel]="e.awaitingSequel" (ngModelChange)="setWaiting($event)"> Waiting for a sequel</label>
                  }
                </div>
                <button type="button" class="btn small" [class.pink]="confirming()" (click)="remove()">
                  {{ confirming() ? 'Tap again to remove ' + e.title : 'Remove from library' }}
                </button>
              </section>
            } @else if (media()) {
              <div class="chip-row add">
                <button type="button" class="btn pink" (click)="add('watching')">+ Start watching</button>
                <button type="button" class="btn pale-blue" (click)="add('finished')">I've finished it</button>
                <button type="button" class="btn" (click)="add('planned')">Plan to watch</button>
              </div>
            }
          </div>
        </div>
      } @else if (state() === 'loading') {
        <p class="muted">Loading…</p>
      }
    </div>
  `,
  styles: `
    .back { display: inline-block; margin-bottom: 24px; font-family: var(--font-display); font-weight: 600; }
    .layout { display: flex; flex-wrap: wrap; gap: 40px; align-items: flex-start; }
    .poster { flex: 0 1 300px; aspect-ratio: 2 / 3; transform: rotate(-2deg); }
    .poster { display: flex; align-items: center; justify-content: center; }
    .poster img { width: 100%; height: 100%; object-fit: cover; }
    .initial { font-family: var(--font-display); font-weight: 700; font-size: 140px; color: var(--white); -webkit-text-stroke: 4px var(--ink); }
    .info { flex: 999 1 420px; min-width: 0; display: flex; flex-direction: column; gap: 14px; }
    .info > .sticker { align-self: flex-start; }
    .mini { padding: 3px 12px; border: 2px solid var(--ink); border-radius: 999px; background: var(--blue-pale); font-weight: 800; font-size: .85rem; }
    .mini.score { background: var(--pink-pale); }
    .synopsis { margin: 0; font-size: 1.05rem; max-width: 68ch; white-space: pre-line; }
    .panel { padding: 22px 24px; display: flex; flex-direction: column; gap: 14px; align-items: flex-start; background: var(--pink-pale); }
    .fields { display: flex; flex-wrap: wrap; gap: 16px; }
    .num { width: 110px; }
    .row { display: flex; flex-wrap: wrap; gap: 20px; align-items: center; }
    .check { display: flex; gap: 8px; align-items: center; font-weight: 700; min-height: 44px; }
    .check input { width: 22px; height: 22px; accent-color: var(--hot); }
    .add { margin-top: 8px; }
  `,
})
export class DetailPage {
  /** Route param :id (router component input binding). */
  readonly id = input.required<string>();

  private lib = inject(LibraryService);
  private api = inject(AniListService);
  private announcer = inject(Announcer);
  private router = inject(Router);

  protected readonly tiers = TIERS;
  protected readonly media = signal<Media | null>(null);
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly error = signal('');
  /** Two-step remove (no browser confirm() popup). */
  protected readonly confirming = signal(false);

  protected readonly numId = computed(() => Number(this.id()));
  protected readonly entry = computed(() => this.lib.entries().find((e) => e.id === this.numId()));
  protected readonly title = computed(() => this.entry()?.title ?? (this.media() ? displayTitle(this.media()!) : ''));
  protected readonly cover = computed(() => this.media()?.coverImage.large ?? this.entry()?.cover ?? null);
  protected readonly color = computed(() => this.media()?.coverImage.color ?? this.entry()?.color ?? null);
  protected readonly genres = computed(() => this.media()?.genres ?? this.entry()?.genres ?? []);
  protected readonly synopsis = computed(() =>
    (this.media()?.description ?? '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').trim(),
  );

  constructor() {
    effect(() => {
      const id = this.numId();
      this.state.set('loading');
      this.api
        .getMedia(id)
        .then((m) => {
          this.media.set(m);
          this.state.set('ready');
        })
        .catch((err) => {
          this.error.set((err as Error).message);
          this.state.set('error');
        });
    });
  }

  protected add(status: WatchStatus): void {
    const m = this.media();
    if (!m) return;
    this.lib.add(m, status);
    this.announcer.say(`${displayTitle(m)} added to your library.`);
  }

  protected setStatus(status: WatchStatus): void {
    this.lib.setStatus(this.numId(), status);
    this.announcer.say(`Status changed to ${status === 'planned' ? 'plan to watch' : status}.`);
  }

  protected patchNum(field: 'season' | 'episode', value: number | null, min: number): void {
    const e = this.entry();
    if (!e || value === null || isNaN(value)) return;
    let v = Math.max(min, Math.floor(value));
    if (field === 'episode' && e.totalEpisodes) v = Math.min(v, e.totalEpisodes);
    this.lib.update(e.id, { [field]: v });
  }

  protected setTier(t: Tier | null): void {
    this.lib.setTier(this.numId(), t);
  }

  protected rate(n: number): void {
    this.lib.setRating(this.numId(), n);
    this.announcer.say(n ? `Rated ${n} of 5 hearts.` : 'Rating cleared.');
  }

  protected setWaiting(on: boolean): void {
    this.lib.update(this.numId(), { awaitingSequel: on });
  }

  protected remove(): void {
    const e = this.entry();
    if (!e) return;
    if (!this.confirming()) {
      this.confirming.set(true);
      this.announcer.say(`Press again to remove ${e.title}.`);
      setTimeout(() => this.confirming.set(false), 4000);
      return;
    }
    this.lib.remove(e.id);
    this.announcer.say(`${e.title} removed.`);
    this.router.navigate(['/']);
  }
}
