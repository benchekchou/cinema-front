import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzResultModule } from 'ng-zorro-antd/result';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';

import { FilmsApiService } from '../../../api/films-api.service';
import { FilmResponse } from '../../../models/films.models';

@Component({
  selector: 'app-film-search-by-category-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    NzAlertModule,
    NzButtonModule,
    NzCardModule,
    NzEmptyModule,
    NzFormModule,
    NzIconModule,
    NzInputNumberModule,
    NzPaginationModule,
    NzResultModule,
    NzSelectModule,
    NzSpinModule,
    NzTableModule,
    NzTagModule
  ],
  templateUrl: './film-search-by-category.page.html',
  styleUrls: ['./film-search-by-category.page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FilmSearchByCategoryPageComponent {
  loading = false;

  pageIndex = 1;
  total = 0;
  pageSize = 10;

  films: FilmResponse[] = [];

  /** Set to true when backend returns 401 for this public endpoint */
  authRequired = false;

  readonly form = this.fb.group({
    categorieId: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    size: this.fb.nonNullable.control(10, [Validators.required, Validators.min(1)]),
    sortField: this.fb.nonNullable.control('titre'),
    sortDirection: this.fb.nonNullable.control<'asc' | 'desc'>('asc')
  });

  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);

  constructor(
    private readonly fb: FormBuilder,
    private readonly filmsApi: FilmsApiService
  ) {}

  search(resetPage = false): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (resetPage) {
      this.pageIndex = 1;
    }

    const rawValue = this.form.getRawValue();
    this.pageSize = Number(rawValue.size);
    this.authRequired = false;

    this.loading = true;
    this.cdr.markForCheck();

    this.filmsApi
      .searchFilmsByCategory(Number(rawValue.categorieId), {
        page: this.pageIndex - 1,
        size: this.pageSize,
        sort: [`${rawValue.sortField},${rawValue.sortDirection}`]
      })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (response) => {
          this.films = response.content;
          this.total = response.totalElements;
          this.cdr.markForCheck();
        },
        error: (err: unknown) => {
          if (err instanceof HttpErrorResponse && err.status === 401) {
            this.authRequired = true;
            this.cdr.markForCheck();
          }
        }
      });
  }

  onPageChange(pageIndex: number): void {
    this.pageIndex = pageIndex;
    this.search();
  }

  trackByFilmId(_: number, film: FilmResponse): number {
    return film.id;
  }
}
