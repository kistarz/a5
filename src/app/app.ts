import { Component, DestroyRef, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { SiteFooter } from './components/site-footer';
import { SiteHeader } from './components/site-header';
import { Announcer, SettingsService } from './core/ui.services';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SiteHeader, SiteFooter],
  template: `
    <a href="#main" class="skip" (click)="skip($event)">Skip to content</a>
    <app-site-header />
    <main id="main" tabindex="-1">
      <router-outlet />
    </main>
    <app-site-footer />
    <!-- Everything the app announces (episode logged, tier moved…) is read from here. -->
    <div class="sr-only" aria-live="polite" aria-atomic="true">{{ announcer.message() }}</div>
  `,
  styles: `
    .skip {
      position: absolute; left: 12px; top: -80px; z-index: 20; padding: 10px 16px;
      background: var(--ink); color: var(--white); border-radius: 12px; font-weight: 800;
    }
    .skip:focus { top: 12px; }
    main:focus { outline: none; }
  `,
})
export class App {
  protected announcer = inject(Announcer);

  constructor() {
    // for loading and applying settings 
    inject(SettingsService);
    const router = inject(Router);

    // after page change shift camera focus to main content
    let first = true;
    const sub = router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      if (first) return void (first = false);
      setTimeout(() => (document.getElementById('page-title') ?? document.getElementById('main'))?.focus(), 60);
    });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  protected skip(ev: Event): void {
    ev.preventDefault();
    (document.getElementById('page-title') ?? document.getElementById('main'))?.focus();
  }
}
