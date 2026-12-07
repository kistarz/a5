import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LibraryService } from '../core/library.service';
import { LibraryEntry, TIERS, Tier } from '../core/models';
import { Announcer } from '../core/ui.services';

/** Rows top to bottom; null = the "Unranked" tray. */
const ROWS: (Tier | null)[] = [...TIERS, null];
const ROW_COLORS: Record<string, string> = {
  S: 'var(--pink)', A: 'var(--blue)', B: 'var(--blue-pale)', C: 'var(--pink-pale)', D: 'var(--white)',
};

@Component({
  selector: 'app-tiers-page',
  imports: [RouterLink],
  template: `
    <div class="page">
      <div class="section-head">
        <div>
          <h1 id="page-title" tabindex="-1">My <span class="highlight pale-pink">Tier List</span></h1>
          <p class="lede">Drag a finished show into a tier, or use the keyboard.</p>
        </div>
      </div>

      <div class="layout">
        <div class="card board">
          @for (t of tiers; track t) {
            <div class="row" [class.over]="overRow() === t"
                 (dragover)="allowDrop($event, t)" (dragleave)="overRow.set(undefined)" (drop)="drop($event, t)">
              <div class="label" [style.background]="color(t)" aria-hidden="true">{{ t }}</div>
              <ul class="items" [attr.aria-label]="t + ' tier'">
                @for (e of byTier()[t]; track e.id) {
                  <li>
                    <button type="button" class="chip" [id]="'chip-' + e.id" draggable="true"
                            [attr.aria-label]="e.title + ', ' + t + ' tier. Arrow up or down to move.'"
                            (dragstart)="dragStart($event, e)" (dragend)="overRow.set(undefined)" (keydown)="key($event, e)">
                      <span class="thumb" [style.background-image]="e.cover ? 'url(' + e.cover + ')' : null"></span>
                      {{ e.title }}
                    </button>
                  </li>
                } @empty {
                  <li class="hint">Drop a show here</li>
                }
              </ul>
            </div>
          }
        </div>

        <div class="side">
          <section class="tray" [class.over]="overRow() === null"
                   (dragover)="allowDrop($event, null)" (dragleave)="overRow.set(undefined)" (drop)="drop($event, null)"
                   aria-labelledby="unranked">
            <h2 id="unranked">Unranked</h2>
            <ul class="items">
              @for (e of byTier()['none']; track e.id) {
                <li>
                  <button type="button" class="chip" [id]="'chip-' + e.id" draggable="true"
                          [attr.aria-label]="e.title + ', unranked. Arrow up to place it in a tier.'"
                          (dragstart)="dragStart($event, e)" (dragend)="overRow.set(undefined)" (keydown)="key($event, e)">
                    <span class="thumb" [style.background-image]="e.cover ? 'url(' + e.cover + ')' : null"></span>
                    {{ e.title }}
                  </button>
                </li>
              } @empty {
                <li class="hint">
                  @if (lib.finished().length) { Everything's ranked. Nice! }
                  @else { Only finished shows can be ranked. <a routerLink="/finished">See Finished</a> }
                </li>
              }
            </ul>
          </section>

          <aside class="card help" aria-labelledby="kb">
            <h2 id="kb">No mouse? No problem.</h2>
            <p><kbd>Tab</kbd> to a show, then press <kbd>↑</kbd> or <kbd>↓</kbd> to move it up or down a tier.
              <kbd>Home</kbd> sends it straight to S. A screen reader announces every move.</p>
          </aside>
        </div>
      </div>
    </div>
  `,
  styles: `
    .lede { margin: 8px 0 0; font-size: 1.125rem; font-weight: 600; }
    .layout { display: flex; flex-wrap: wrap; gap: 28px; align-items: flex-start; }
    .board { flex: 999 1 560px; min-width: 0; }
    .side { flex: 1 1 300px; display: flex; flex-direction: column; gap: 24px; }
    .row { display: flex; min-height: 88px; border-bottom: var(--line); }
    .row:last-child { border-bottom: 0; }
    .row.over, .tray.over { background: var(--blue-pale); }
    .label {
      flex: none; width: 88px; display: flex; align-items: center; justify-content: center;
      border-right: var(--line); font-family: var(--font-display); font-weight: 700; font-size: 2.6rem;
    }
    .items { flex: 1; list-style: none; margin: 0; padding: 14px 16px; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
    .hint { font-weight: 700; font-size: .9rem; opacity: .8; }
    .chip {
      display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 5px 14px 5px 5px;
      background: var(--white); border: 2.5px solid var(--ink); border-radius: 14px; box-shadow: var(--shadow-sm);
      font-family: var(--font-display); font-weight: 600; font-size: .95rem; color: var(--ink); cursor: grab;
      max-width: 260px; text-align: left;
    }
    .chip:active { cursor: grabbing; }
    .thumb {
      flex: none; width: 32px; height: 42px; border-radius: 8px; border: 2px solid var(--ink);
      background: var(--blue) center / cover no-repeat;
    }
    .tray { padding: 20px 6px 10px; background: var(--pink-pale); border: 3px dashed var(--ink); border-radius: var(--radius); }
    .tray h2 { font-size: 1.35rem; padding: 0 16px; }
    .help { padding: 20px 22px; background: var(--blue); }
    .help h2 { font-size: 1.35rem; }
    .help p { margin: 10px 0 0; font-weight: 700; }
    kbd { padding: 1px 7px; background: var(--white); border: 2px solid var(--ink); border-radius: 6px; font-family: var(--font-body); }
    @media (max-width: 720px) { .label { width: 60px; font-size: 2rem; } }
  `,
})
export class TiersPage {
  protected lib = inject(LibraryService);
  private announcer = inject(Announcer);

  protected readonly tiers = TIERS;
  protected readonly overRow = signal<Tier | null | undefined>(undefined);
  private dragging: LibraryEntry | null = null;

  protected readonly byTier = computed(() => {
    const groups: Record<string, LibraryEntry[]> = { S: [], A: [], B: [], C: [], D: [], none: [] };
    for (const e of this.lib.finished()) groups[e.tier ?? 'none'].push(e);
    return groups;
  });

  protected color(t: Tier): string {
    return ROW_COLORS[t];
  }

  protected dragStart(ev: DragEvent, e: LibraryEntry): void {
    this.dragging = e;
    ev.dataTransfer?.setData('text/plain', String(e.id));
  }

  protected allowDrop(ev: DragEvent, t: Tier | null): void {
    ev.preventDefault();
    this.overRow.set(t);
  }

  protected drop(ev: DragEvent, t: Tier | null): void {
    ev.preventDefault();
    this.overRow.set(undefined);
    if (this.dragging) this.move(this.dragging, t, false);
    this.dragging = null;
  }

  /** Arrow keys move a show between rows; focus follows the show. */
  protected key(ev: KeyboardEvent, e: LibraryEntry): void {
    const i = ROWS.indexOf(e.tier);
    let target: number | null = null;
    if (ev.key === 'ArrowUp') target = Math.max(0, i - 1);
    if (ev.key === 'ArrowDown') target = Math.min(ROWS.length - 1, i + 1);
    if (ev.key === 'Home') target = 0;
    if (target === null) return;
    ev.preventDefault();
    if (target !== i) this.move(e, ROWS[target], true);
  }

  private move(e: LibraryEntry, t: Tier | null, refocus: boolean): void {
    this.lib.setTier(e.id, t);
    this.announcer.say(t ? `${e.title} moved to ${t} tier.` : `${e.title} moved to unranked.`);
    if (refocus) setTimeout(() => document.getElementById('chip-' + e.id)?.focus());
  }
}
