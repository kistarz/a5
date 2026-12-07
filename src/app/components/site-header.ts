import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

/**
 * Reused on every page. On wide screens it is a top bar; under 720px the
 * links move into a thumb-friendly tab bar fixed to the bottom of the screen.
 */
@Component({
  selector: 'app-site-header',
  imports: [RouterLink, RouterLinkActive, FormsModule],
  template: `
    <header class="top">
      <a routerLink="/" class="logo" aria-label="Bingebun home">
        <span class="badge" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 10V4.5a2 2 0 0 1 4 0V10"/><path d="M12 10V3.5a2 2 0 0 1 4 0V10"/><circle cx="12" cy="15" r="6"/><circle cx="10" cy="14.5" r=".6" fill="currentColor"/><circle cx="14" cy="14.5" r=".6" fill="currentColor"/></svg>
        </span>
        <span class="word" aria-hidden="true">Binge<span class="accent">bun</span></span>
      </a>

      <nav aria-label="Main" class="desktop-nav">
        @for (l of links; track l.path) {
          <a [routerLink]="l.path" routerLinkActive="active" ariaCurrentWhenActive="page"
             [routerLinkActiveOptions]="{ exact: l.path === '/' }" [class]="'pill ' + l.color">{{ l.label }}</a>
        }
      </nav>

      <form role="search" class="search" (ngSubmit)="search()">
        <label for="site-search" class="sr-only">Search anime</label>
        <input id="site-search" class="input" type="search" name="q" placeholder="Search anime…" [(ngModel)]="q">
        <button class="btn blue" type="submit">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <span class="add-label">Find &amp; add</span>
        </button>
      </form>
    </header>

    <nav aria-label="Main" class="tabbar">
      @for (l of links; track l.path) {
        <a [routerLink]="l.path" routerLinkActive="active" ariaCurrentWhenActive="page"
           [routerLinkActiveOptions]="{ exact: l.path === '/' }" class="tab">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path [attr.d]="l.icon"/>
          </svg>
          {{ l.short }}
        </a>
      }
    </nav>
  `,
  styles: `
    .top {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
      padding: 16px 40px; background: var(--white); border-bottom: var(--line);
    }
    .logo { display: flex; align-items: center; gap: 10px; text-decoration: none; }
    .badge {
      display: flex; align-items: center; justify-content: center; width: 46px; height: 46px;
      border-radius: 16px; background: var(--pink); border: var(--line); box-shadow: var(--shadow-sm); transform: rotate(-6deg);
    }
    .word { font-family: var(--font-display); font-weight: 700; font-size: 1.75rem; letter-spacing: -.5px; }
    .desktop-nav { display: flex; flex-wrap: wrap; gap: 6px; }
    .pill {
      padding: 8px 16px; border-radius: 999px; border: 3px solid transparent;
      font-family: var(--font-display); font-weight: 600; text-decoration: none;
    }
    .pill:hover { border-color: var(--ink); }
    .pill.active { border-color: var(--ink); box-shadow: var(--shadow-sm); }
    .pill.active.pink { background: var(--pink); }
    .pill.active.blue { background: var(--blue); }
    .pill.active.pale-blue { background: var(--blue-pale); }
    .pill.active.pale-pink { background: var(--pink-pale); }
    .search { display: flex; gap: 10px; align-items: center; }
    .search .input { width: 210px; }

    .tabbar { display: none; }

    @media (max-width: 960px) {
      .top { padding: 14px 18px; }
      .desktop-nav { display: none; }
      .search { flex: 1; justify-content: flex-end; }
      .search .input { width: 100%; max-width: 280px; }
    }
    @media (max-width: 720px) {
      .add-label { position: absolute; left: -9999px; }
      /* Phones: the header button opens the full Search page instead of a cramped box */
      .search .input { display: none; }
      .tabbar {
        display: flex; gap: 4px; position: fixed; z-index: 10; left: 12px; right: 12px; bottom: 12px;
        padding: 6px; background: var(--white); border: var(--line); border-radius: 24px; box-shadow: 4px 4px 0 var(--ink);
      }
      .tab {
        flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px;
        min-height: 52px; padding: 6px 0; border-radius: 16px; text-decoration: none;
        font-family: var(--font-display); font-weight: 600; font-size: .75rem;
      }
      .tab.active { background: var(--pink); }
    }
    /* Tablet: nav hidden above, so show the tab bar too */
    @media (min-width: 721px) and (max-width: 960px) {
      .tabbar {
        display: flex; gap: 6px; justify-content: center; padding: 10px 18px;
        background: var(--white); border-bottom: var(--line);
      }
      .tab {
        display: flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 999px;
        font-family: var(--font-display); font-weight: 600; text-decoration: none; border: 3px solid transparent;
      }
      .tab.active { background: var(--pink); border-color: var(--ink); }
    }
  `,
})
export class SiteHeader {
  private router = inject(Router);
  protected q = '';

  protected readonly links = [
    { path: '/', label: 'Watching', short: 'Watching', color: 'pink', icon: 'M5 5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm5 4 5 2.5-5 2.5z' },
    { path: '/waiting', label: 'Waiting Room', short: 'Waiting', color: 'blue', icon: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm0-12v4l2.5 2' },
    { path: '/finished', label: 'Finished', short: 'Finished', color: 'pale-blue', icon: 'm5 12 4.5 4.5L19 7' },
    { path: '/tiers', label: 'Tier List', short: 'Tiers', color: 'pale-pink', icon: 'M4 6h16M4 12h11M4 18h6' },
  ];

  protected search(): void {
    this.router.navigate(['/search'], { queryParams: { q: this.q.trim() || null } });
  }
}
