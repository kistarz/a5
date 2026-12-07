import { Component, computed, inject, input } from '@angular/core';
import { Clock } from '../core/ui.services';

/** Live countdown to a unix timestamp. "big" = sticker blocks, "small" = one pill. */
@Component({
  selector: 'app-countdown',
  template: `
    @if (left() > 0) {
      @if (size() === 'big') {
        <!-- role=timer is polite by default; the visible numbers tick, the label stays readable -->
        <div class="big" role="timer" [attr.aria-label]="spoken()">
          <div class="block b1"><strong>{{ parts().d }}</strong><span>days</span></div>
          <div class="block b2"><strong>{{ pad(parts().h) }}</strong><span>hours</span></div>
          <div class="block b3"><strong>{{ pad(parts().m) }}</strong><span>mins</span></div>
          <div class="block b4"><strong>{{ pad(parts().s) }}</strong><span>secs</span></div>
        </div>
      } @else {
        <span class="pill">{{ short() }}</span>
      }
    } @else {
      <span class="pill out">Out now!</span>
    }
  `,
  styles: `
    .big { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; }
    .block {
      text-align: center; min-width: 86px; padding: 14px 16px;
      border: var(--line); border-radius: 20px; box-shadow: 4px 4px 0 var(--ink);
    }
    .block strong { display: block; font-family: var(--font-display); font-size: 3.4rem; line-height: 1; }
    .block span { font-weight: 800; font-size: .85rem; }
    .b1 { background: var(--blue); transform: rotate(-3deg); }
    .b2 { background: var(--pink-pale); transform: rotate(2deg); }
    .b3 { background: var(--blue-pale); transform: rotate(-1deg); }
    .b4 { background: var(--pink); transform: rotate(2.5deg); }
    .pill {
      display: inline-block; padding: 5px 12px; background: var(--pink);
      border: 2.5px solid var(--ink); border-radius: 10px;
      font-family: var(--font-display); font-weight: 700;
    }
    .pill.out { background: var(--blue); }
  `,
})
export class Countdown {
  private clock = inject(Clock);
  readonly target = input.required<number>();
  readonly size = input<'big' | 'small'>('small');

  protected readonly left = computed(() => this.target() - this.clock.now());
  protected readonly parts = computed(() => {
    const t = Math.max(0, this.left());
    return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
  });
  protected readonly short = computed(() => {
    const { d, h, m } = this.parts();
    if (d > 0) return `in ${d} day${d === 1 ? '' : 's'}`;
    if (h > 0) return `in ${h}h ${m}m`;
    return `in ${m} min`;
  });
  /** Screen readers get a calm, minute-level sentence instead of ticking seconds. */
  protected readonly spoken = computed(() => {
    const { d, h, m } = this.parts();
    return `${d} days, ${h} hours and ${m} minutes to go`;
  });

  protected pad(n: number): string {
    return String(n).padStart(2, '0');
  }
}
