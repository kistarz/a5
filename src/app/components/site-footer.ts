import { Component, inject } from '@angular/core';
import { SettingsService } from '../core/ui.services';

/** Reused on every page: comfort settings (saved to IndexedDB) and data credit. */
@Component({
  selector: 'app-site-footer',
  template: `
    <footer>
      <fieldset>
        <legend>Comfort settings</legend>
        <label class="switch">
          <input type="checkbox" role="switch" [checked]="settings.largeText()"
                 (change)="settings.largeText.set($any($event.target).checked)">
          <span class="track" aria-hidden="true"></span> Larger text
        </label>
        <label class="switch">
          <input type="checkbox" role="switch" [checked]="settings.reduceMotion()"
                 (change)="settings.reduceMotion.set($any($event.target).checked)">
          <span class="track" aria-hidden="true"></span> Reduce motion
        </label>
      </fieldset>
      <p>Show data from <a href="https://anilist.co" target="_blank" rel="noopener">AniList</a>. Your library is saved in this browser.</p>
    </footer>
  `,
  styles: `
    footer {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
      max-width: 1200px; margin: 0 auto; padding: 24px 40px 40px; font-weight: 700;
    }
    fieldset { display: flex; flex-wrap: wrap; gap: 18px; align-items: center; border: 0; padding: 0; margin: 0; }
    legend { float: left; margin-right: 6px; font-family: var(--font-display); font-weight: 600; }
    p { margin: 0; }
    .switch { position: relative; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; min-height: 44px; }
    .switch input { position: absolute; opacity: 0; width: 46px; height: 28px; margin: 0; cursor: pointer; }
    .track {
      width: 46px; height: 28px; border: var(--line); border-radius: 999px; background: var(--white); position: relative;
    }
    .track::after {
      content: ''; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px;
      border-radius: 50%; background: var(--ink); transition: left .15s;
    }
    .switch input:checked + .track { background: var(--pink); }
    .switch input:checked + .track::after { left: 21px; }
    .switch input:focus-visible + .track { outline: 4px solid var(--hot); outline-offset: 3px; }
    @media (max-width: 720px) { footer { padding: 8px 18px 110px; } }
  `,
})
export class SiteFooter {
  protected settings = inject(SettingsService);
}
