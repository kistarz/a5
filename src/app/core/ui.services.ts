import { Injectable, effect, signal } from '@angular/core';
import { idb } from './idb';

// screenreader
@Injectable({ providedIn: 'root' })
export class Announcer {
  readonly message = signal('');

  say(text: string): void {
    this.message.set('');
    setTimeout(() => this.message.set(text), 50);
  }
}

// user settings
@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly largeText = signal(false);
  readonly reduceMotion = signal(false);
  private loaded = false;

  constructor() {
    idb
      .getAll<{ key: string; value: boolean }>('settings')
      .then((rows) => {
        for (const r of rows) {
          if (r.key === 'largeText') this.largeText.set(r.value);
          if (r.key === 'reduceMotion') this.reduceMotion.set(r.value);
        }
      })
      .catch(() => {})
      .finally(() => (this.loaded = true));

    effect(() => {
      const large = this.largeText();
      const calm = this.reduceMotion();
      document.documentElement.classList.toggle('large-text', large);
      document.documentElement.classList.toggle('reduce-motion', calm);
      if (this.loaded) {
        idb.put('settings', { key: 'largeText', value: large }).catch(() => {});
        idb.put('settings', { key: 'reduceMotion', value: calm }).catch(() => {});
      }
    });
  }
}

// shared clock for countdowns
@Injectable({ providedIn: 'root' })
export class Clock {
  readonly now = signal(Math.floor(Date.now() / 1000));

  constructor() {
    setInterval(() => this.now.set(Math.floor(Date.now() / 1000)), 1000);
  }
}
