import { Component, OnDestroy, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AnimeCard } from '../components/anime-card';
import { AniListService } from '../core/anilist.service';
import { LibraryService } from '../core/library.service';
import { Media, WatchStatus, displayTitle } from '../core/models';
import { Announcer } from '../core/ui.services';

@Component({
  selector: 'app-search-page',
  imports: [AnimeCard, FormsModule],
  template: `
    <div class="page">
      <h1 id="page-title" tabindex="-1">Find a <span class="highlight blue">show</span></h1>
      <p class="lede">Search every anime on AniList, then add it to the right list.</p>

      <form role="search" class="bar" (ngSubmit)="run(term())">
        <label for="big-search" class="sr-only">Anime title</label>
        <input id="big-search" class="input" type="search" name="term" placeholder="Try “Frieren” or “Haikyu”"
               [ngModel]="term()" (ngModelChange)="typed($event)" autocomplete="off">
        <button class="btn pink" type="submit">Search</button>
      </form>

      <p class="sr-only" aria-live="polite">{{ status() }}</p>
      @if (state() === 'loading') { <p class="muted">Searching AniList…</p> }
      @if (state() === 'error') { <p class="error" role="alert">{{ error() }}</p> }
      @if (state() === 'ready' && !results().length) { <div class="empty">No shows found for “{{ term() }}”. Check the spelling?</div> }

      <div class="card-grid" style="margin-top: 28px">
        @for (m of results(); track m.id) {
          <app-anime-card [id]="m.id" [title]="name(m)" [cover]="m.coverImage.large" [color]="m.coverImage.color"
                          [tag]="m.format" [corner]="m.seasonYear ? '' + m.seasonYear : null">
            <div class="muted">
              {{ m.episodes ? m.episodes + ' eps' : 'Episodes TBA' }}
              @if (m.averageScore) { · ★ {{ m.averageScore }}% }
              @if (m.genres.length) { · {{ m.genres.slice(0, 2).join(', ') }} }
            </div>
            @if (lib.get(m.id); as saved) {
              <div class="saved">On your <b>{{ listName(saved.status) }}</b> list ✓</div>
            } @else {
              <div class="actions" role="group" [attr.aria-label]="'Add ' + name(m)">
                <button type="button" class="btn small pink" (click)="add(m, 'watching')">+ Watching</button>
                <button type="button" class="btn small pale-blue" (click)="add(m, 'finished')">Finished</button>
                <button type="button" class="btn small" (click)="add(m, 'planned')">Plan</button>
              </div>
            }
          </app-anime-card>
        }
      </div>
    </div>
  `,
  styles: `
    .lede { margin: 8px 0 24px; font-size: 1.125rem; font-weight: 600; }
    .bar { display: flex; flex-wrap: wrap; gap: 12px; max-width: 640px; }
    .bar .input { flex: 1 1 260px; font-size: 1.1rem; }
    .actions { margin-top: auto; display: flex; flex-wrap: wrap; gap: 8px; }
    .saved { margin-top: auto; padding: 8px 12px; background: var(--pink-pale); border: 2.5px solid var(--ink); border-radius: 12px; font-weight: 700; }
  `,
})
export class SearchPage implements OnDestroy {
  /** Filled from the ?q= query param (router component input binding). */
  readonly q = input<string | undefined>();

  protected lib = inject(LibraryService);
  private api = inject(AniListService);
  private announcer = inject(Announcer);
  private router = inject(Router);

  protected readonly term = signal('');
  protected readonly results = signal<Media[]>([]);
  protected readonly state = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  protected readonly error = signal('');
  protected readonly status = signal('');
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    effect(() => {
      const q = this.q() ?? '';
      // Only react when the URL changes from outside (e.g. the header search box).
      untracked(() => {
        if (q && q !== this.term().trim()) {
          this.term.set(q);
          this.run(q);
        }
      });
    });
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
  }

  /** Search as you type, waiting 450ms after the last key to go easy on the API. */
  protected typed(value: string): void {
    this.term.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.run(value), 450);
  }

  protected async run(value: string): Promise<void> {
    clearTimeout(this.timer);
    const q = value.trim();
    if (q.length < 2) return;
    this.router.navigate([], { queryParams: { q }, replaceUrl: true });
    this.state.set('loading');
    try {
      const found = await this.api.search(q);
      if (q !== this.term().trim()) return; // a newer search is on its way
      this.results.set(found);
      this.state.set('ready');
      this.status.set(`${found.length} result${found.length === 1 ? '' : 's'} for ${q}`);
    } catch (err) {
      this.error.set('Search failed: ' + (err as Error).message);
      this.state.set('error');
    }
  }

  protected name(m: Media): string {
    return displayTitle(m);
  }

  protected listName(s: WatchStatus): string {
    return s === 'watching' ? 'Watching' : s === 'finished' ? 'Finished' : 'Plan to watch';
  }

  protected add(m: Media, status: WatchStatus): void {
    this.lib.add(m, status);
    this.announcer.say(`${this.name(m)} added to ${this.listName(status)}.`);
  }
}
