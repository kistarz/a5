import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnimeCard } from '../components/anime-card';
import { HeartRating } from '../components/heart-rating';
import { LibraryService } from '../core/library.service';
import { LibraryEntry } from '../core/models';
import { Announcer } from '../core/ui.services';

type Sort = 'hearts' | 'recent' | 'az';

@Component({
  selector: 'app-finished-page',
  imports: [AnimeCard, HeartRating, RouterLink],
  template: `
    <div class="page">
      <section class="hero">
        <div>
          <span class="sticker" style="background: var(--pink)">The trophy shelf</span>
          <h1 id="page-title" tabindex="-1" style="margin-top: 14px">Finished &amp; <span class="highlight pale-blue">conquered</span></h1>
          <p>Every series you've seen to the end. Rate it with hearts, rank it in your tier list, or flag it if you're waiting on a sequel.</p>
        </div>
        <div class="stat-grid">
          <div class="stat" style="background: var(--blue-pale)"><strong>{{ lib.finished().length }}</strong><span>Series finished</span></div>
          <div class="stat" style="background: var(--pink-pale)"><strong>~{{ lib.hoursWatched() }}h</strong><span>Time watched</span></div>
          <div class="stat" style="background: var(--blue)"><strong>{{ avg() }}</strong><span>Avg. hearts</span></div>
        </div>
      </section>

      <div class="section section-head">
        <h2>Your shelf</h2>
        <div class="chip-row" role="group" aria-label="Sort finished series" style="align-items: center">
          <span class="muted">Sort by</span>
          @for (o of sorts; track o.key) {
            <button type="button" class="btn small toggle" [attr.aria-pressed]="sort() === o.key" (click)="sort.set(o.key)">{{ o.label }}</button>
          }
        </div>
      </div>

      <div class="card-grid">
        @for (e of shelf(); track e.id) {
          <app-anime-card [id]="e.id" [title]="e.title" [cover]="e.cover" [color]="e.color"
                          [tag]="e.tier ? e.tier + ' tier' : 'Unranked'"
                          [corner]="e.awaitingSequel ? 'Sequel coming' : null">
            <div class="muted">{{ e.totalEpisodes ?? e.episode }} eps · finished {{ when(e) }}</div>
            <app-heart-rating [value]="e.rating" [label]="e.title" (rated)="rate(e, $event)" />
            <div class="actions">
              <button type="button" class="btn small" [class.blue]="e.awaitingSequel"
                      [attr.aria-pressed]="e.awaitingSequel" (click)="toggleWait(e)">
                {{ e.awaitingSequel ? 'In Waiting Room' : 'Waiting for sequel?' }}
              </button>
              <button type="button" class="btn small" (click)="rewatch(e)" [attr.aria-label]="'Rewatch ' + e.title">Rewatch</button>
            </div>
          </app-anime-card>
        } @empty {
          <div class="empty">
            <h3>Your shelf is empty</h3>
            <p>Finish a show from your Watching list, or add one you've already seen.</p>
            <a routerLink="/search" class="btn pink">Add a show you've finished</a>
          </div>
        }
      </div>
    </div>
  `,
  styles: `.actions { margin-top: auto; display: flex; flex-wrap: wrap; gap: 8px; }`,
})
export class FinishedPage {
  protected lib = inject(LibraryService);
  private announcer = inject(Announcer);

  protected readonly sorts: { key: Sort; label: string }[] = [
    { key: 'hearts', label: 'Hearts' },
    { key: 'recent', label: 'Recent' },
    { key: 'az', label: 'A–Z' },
  ];
  protected readonly sort = signal<Sort>('hearts');

  protected readonly shelf = computed(() => {
    const list = [...this.lib.finished()];
    const recent = (a: LibraryEntry, b: LibraryEntry) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0);
    if (this.sort() === 'hearts') return list.sort((a, b) => b.rating - a.rating || recent(a, b));
    if (this.sort() === 'recent') return list.sort(recent);
    return list.sort((a, b) => a.title.localeCompare(b.title));
  });

  protected readonly avg = computed(() => {
    const rated = this.lib.finished().filter((e) => e.rating > 0);
    return rated.length ? (rated.reduce((t, e) => t + e.rating, 0) / rated.length).toFixed(1) : '–';
  });

  protected when(e: LibraryEntry): string {
    return e.finishedAt ? new Date(e.finishedAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : 'a while ago';
  }

  protected rate(e: LibraryEntry, n: number): void {
    this.lib.setRating(e.id, n);
    this.announcer.say(n ? `${e.title} rated ${n} of 5 hearts.` : `Rating cleared for ${e.title}.`);
  }

  protected toggleWait(e: LibraryEntry): void {
    this.lib.update(e.id, { awaitingSequel: !e.awaitingSequel });
    this.announcer.say(e.awaitingSequel ? `${e.title} left the Waiting Room.` : `${e.title} added to the Waiting Room.`);
  }

  protected rewatch(e: LibraryEntry): void {
    this.lib.rewatch(e.id);
    this.announcer.say(`${e.title} moved back to Currently watching.`);
  }
}
