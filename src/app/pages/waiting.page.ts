import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnimeCard } from '../components/anime-card';
import { Countdown } from '../components/countdown';
import { AniListService } from '../core/anilist.service';
import { LibraryService } from '../core/library.service';
import { LibraryEntry, SequelInfo } from '../core/models';
import { Announcer, Clock } from '../core/ui.services';

interface Row {
  entry: LibraryEntry;
  sequel: SequelInfo | null;
}

@Component({
  selector: 'app-waiting-page',
  imports: [AnimeCard, Countdown, RouterLink],
  template: `
    <div class="page">
      <span class="sticker" style="background: var(--blue-pale)">Live from AniList</span>
      <h1 id="page-title" tabindex="-1" style="margin-top: 14px">The <span class="highlight blue">Waiting Room</span></h1>
      <p class="lede">Finished shows with another season on the way. Countdowns appear as soon as AniList has a date.</p>

      @if (state() === 'loading') {
        <p class="muted" aria-live="polite">Checking AniList for sequels…</p>
      } @else if (state() === 'error') {
        <p class="error" role="alert">Couldn't reach AniList: {{ error() }}</p>
      }

      @if (lib.ready() && !lib.waiting().length) {
        <div class="empty">
          <h2>No one in the Waiting Room</h2>
          <p>On your Finished shelf, flip "Waiting for sequel?" on any show you want to keep an eye on.</p>
          <a routerLink="/finished" class="btn pink">Go to Finished</a>
        </div>
      }

      @if (next(); as n) {
        <article class="card next" aria-labelledby="next-title">
          <div class="next-info">
            <span class="sticker" style="background: var(--white); transform: none">Up next</span>
            <h2 id="next-title">{{ n.sequel!.title }}</h2>
            <p class="muted">{{ n.sequel!.label }} · sequel to {{ n.entry.title }}</p>
            <div class="chip-row">
              <button type="button" class="btn" (click)="stopWaiting(n.entry)">Stop waiting</button>
            </div>
          </div>
          <div class="next-clock">
            <app-countdown [target]="n.sequel!.target!" size="big" />
          </div>
        </article>
      }

      @if (others().length) {
        <h2 class="section" style="margin-bottom: 22px">{{ next() ? 'Also on your radar' : 'On your radar' }}</h2>
        <div class="card-grid">
          @for (r of others(); track r.entry.id) {
            <app-anime-card [id]="r.entry.id" [title]="r.entry.title" [cover]="r.entry.cover" [color]="r.entry.color" tag="Finished">
              @if (r.sequel) {
                <div class="muted">Next: <b>{{ r.sequel.title }}</b></div>
                @if (isOut(r)) {
                  <span class="muted">It's out now!</span>
                  <button type="button" class="btn pink" (click)="startSequel(r)" [disabled]="busy()">Start watching</button>
                } @else if (r.sequel.target) {
                  <app-countdown [target]="r.sequel.target" />
                } @else {
                  <span class="pill-label">{{ r.sequel.label }}</span>
                }
              } @else if (state() === 'ready') {
                <span class="muted">No sequel announced yet. We'll keep checking every visit.</span>
              }
              <button type="button" class="btn small" style="margin-top: auto" (click)="stopWaiting(r.entry)">Stop waiting</button>
            </app-anime-card>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .lede { margin: 10px 0 36px; font-size: 1.125rem; font-weight: 600; max-width: 560px; }
    .next { display: flex; flex-wrap: wrap; background: var(--pink); }
    .next-info { flex: 1 1 340px; padding: 32px 36px; display: flex; flex-direction: column; gap: 12px; justify-content: center; }
    .next-info > .sticker { align-self: flex-start; }
    .next-info h2 { font-size: clamp(1.8rem, 4vw, 2.5rem); }
    .next-clock { flex: 1 1 420px; padding: 32px 20px; background: var(--white); border-left: var(--line); display: flex; align-items: center; justify-content: center; }
    @media (max-width: 720px) { .next-clock { border-left: 0; border-top: var(--line); } }
    .pill-label { align-self: flex-start; padding: 5px 12px; background: var(--blue-pale); border: 2.5px solid var(--ink); border-radius: 10px; font-family: var(--font-display); font-weight: 700; }
  `,
})
export class WaitingPage {
  protected lib = inject(LibraryService);
  private api = inject(AniListService);
  private announcer = inject(Announcer);
  private clock = inject(Clock);

  protected readonly sequels = signal(new Map<number, SequelInfo | null>());
  protected readonly state = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  protected readonly error = signal('');
  protected readonly busy = signal(false);

  /** Waiting shows, soonest countdown first. */
  private readonly rows = computed<Row[]>(() =>
    this.lib
      .waiting()
      .map((entry) => ({ entry, sequel: this.sequels().get(entry.id) ?? null }))
      .sort((a, b) => (a.sequel?.target ?? Infinity) - (b.sequel?.target ?? Infinity)),
  );
  protected readonly next = computed(() =>
    this.rows().find((r) => r.sequel?.target && r.sequel.target > this.clock.now() && r.sequel.status === 'NOT_YET_RELEASED'),
  );
  protected readonly others = computed(() => this.rows().filter((r) => r !== this.next()));

  constructor() {
    effect(() => {
      if (this.lib.ready() && this.state() === 'idle' && this.lib.waiting().length) this.load();
    });
  }

  private async load(): Promise<void> {
    this.state.set('loading');
    try {
      this.sequels.set(await this.api.sequelsFor(this.lib.waiting().map((e) => e.id)));
      this.state.set('ready');
    } catch (err) {
      this.error.set((err as Error).message);
      this.state.set('error');
    }
  }

  protected isOut(r: Row): boolean {
    return r.sequel?.status === 'RELEASING' || r.sequel?.status === 'FINISHED';
  }

  protected stopWaiting(e: LibraryEntry): void {
    this.lib.update(e.id, { awaitingSequel: false });
    this.announcer.say(`${e.title} removed from the Waiting Room.`);
  }

  protected async startSequel(r: Row): Promise<void> {
    if (!r.sequel) return;
    this.busy.set(true);
    try {
      const media = await this.api.getMedia(r.sequel.id);
      if (this.lib.has(media.id)) this.lib.setStatus(media.id, 'watching');
      else this.lib.add(media, 'watching');
      this.lib.update(r.entry.id, { awaitingSequel: false });
      this.announcer.say(`${r.sequel.title} added to Currently watching.`);
    } catch (err) {
      this.error.set((err as Error).message);
      this.state.set('error');
    } finally {
      this.busy.set(false);
    }
  }
}
