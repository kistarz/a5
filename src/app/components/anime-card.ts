import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Reused card for a single show: used on Watching, Recommended,
 * Finished, Waiting and Search. Page-specific controls are projected
 * into the card body with <ng-content>.
 */
@Component({
  selector: 'app-anime-card',
  imports: [RouterLink],
  template: `
    <article class="card anime-card">
      <!-- The cover repeats the title link, so it is hidden from screen readers and skipped by Tab. -->
      <a class="cover" [routerLink]="['/anime', id()]" tabindex="-1" aria-hidden="true"
         [style.background-color]="color() || 'var(--blue)'">
        @if (cover()) {
          <img [src]="cover()" alt="" loading="lazy">
        } @else {
          <span class="initial">{{ title().charAt(0) }}</span>
        }
      </a>
      @if (tag()) { <span class="tag">{{ tag() }}</span> }
      @if (corner()) { <span class="corner">{{ corner() }}</span> }
      <div class="body">
        <h3><a [routerLink]="['/anime', id()]">{{ title() }}</a></h3>
        <ng-content />
      </div>
    </article>
  `,
  styles: `
    :host { display: block; }
    .anime-card { position: relative; height: 100%; display: flex; flex-direction: column; transition: transform .15s; }
    .anime-card:hover { transform: translate(-3px, -3px) rotate(-.5deg); }
    .cover {
      display: flex; align-items: center; justify-content: center;
      height: 170px; border-bottom: var(--line); overflow: hidden;
    }
    .cover img { width: 100%; height: 100%; object-fit: cover; }
    .initial {
      font-family: var(--font-display); font-weight: 700; font-size: 86px;
      color: var(--white); -webkit-text-stroke: 3px var(--ink); transform: rotate(-6deg);
    }
    .tag, .corner {
      position: absolute; font-family: var(--font-display); font-weight: 600; font-size: .85rem;
      border: 2.5px solid var(--ink); padding: 3px 11px;
    }
    .tag { top: 12px; left: 12px; background: var(--white); border-radius: 999px; box-shadow: 2px 2px 0 var(--ink); }
    .corner { top: 132px; right: 12px; background: var(--ink); color: var(--white); border-radius: 10px; transform: rotate(3deg); }
    .body { flex: 1; padding: 16px 18px 18px; display: flex; flex-direction: column; gap: 10px; }
    h3 a { text-decoration: none; }
    h3 a:hover { text-decoration: underline; text-decoration-thickness: 3px; text-decoration-color: var(--pink); }
  `,
})
export class AnimeCard {
  readonly id = input.required<number>();
  readonly title = input.required<string>();
  readonly cover = input<string | null>(null);
  readonly color = input<string | null>(null);
  readonly tag = input<string | null>(null);
  readonly corner = input<string | null>(null);
}
