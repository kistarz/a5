import { Component, computed, input, output } from '@angular/core';

/** 5-heart rating. Each heart is a real button, so it works by keyboard and screen reader. */
@Component({
  selector: 'app-heart-rating',
  template: `
    <div role="group" [attr.aria-label]="'Rate ' + label() + ', currently ' + value() + ' of 5 hearts'" class="hearts">
      @for (n of steps; track n) {
        <button type="button" class="heart" [attr.aria-pressed]="n <= value()"
                [attr.aria-label]="n + (n === 1 ? ' heart' : ' hearts')"
                (click)="rated.emit(n === value() ? 0 : n)">
          <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"
               [attr.fill]="n <= value() ? 'var(--pink)' : 'var(--white)'" stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round">
            <path d="M12 20s-7.5-4.6-9-9.3C2 7.5 4 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.2 0 5.2 3 4.2 6.2C19.5 15.4 12 20 12 20z"/>
          </svg>
        </button>
      }
      <span class="sr-only">{{ summary() }}</span>
    </div>
  `,
  styles: `
    .hearts { display: flex; gap: 2px; }
    .heart { background: none; border: 0; padding: 4px; cursor: pointer; line-height: 0; border-radius: 8px; min-width: 34px; min-height: 34px; }
    .heart:hover svg { transform: scale(1.2); }
    svg { transition: transform .12s; }
  `,
})
export class HeartRating {
  readonly value = input(0);
  readonly label = input('this show');
  readonly rated = output<number>();
  protected readonly steps = [1, 2, 3, 4, 5];
  protected readonly summary = computed(() => (this.value() ? `${this.value()} of 5` : 'Not rated'));
}
