import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzResultModule } from 'ng-zorro-antd/result';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';

import { FilmsApiService } from '../../../api/films-api.service';
import { AuthService } from '../../../core/services/auth.service';
import { FilmResponse } from '../../../models/films.models';

@Component({
  selector: 'app-films-list-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    NzAlertModule,
    NzButtonModule,
    NzEmptyModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzPaginationModule,
    NzResultModule,
    NzSpinModule,
    NzTableModule,
    NzTagModule
  ],
  templateUrl: './films-list.page.html',
  styleUrls: ['./films-list.page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FilmsListPageComponent implements OnInit {
  loading = false;
  pageIndex = 1;
  pageSize = 8;
  total = 0;

  allFilms: FilmResponse[] = [];
  filteredFilms: FilmResponse[] = [];
  displayedFilms: FilmResponse[] = [];

  detailsVisible = false;
  selectedFilm: FilmResponse | null = null;

  /** Set to true when backend returns 401 for this public endpoint */
  authRequired = false;

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly isAdmin$ = this.authService.currentUser$.pipe(map((user) => user?.role === 'ROLE_ADMIN'));

  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);

  constructor(
    private readonly filmsApi: FilmsApiService,
    private readonly authService: AuthService
  ) {}

  ngOnInit(): void {
    this.searchControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.pageIndex = 1;
      this.applyFilterAndPaginate();
      this.cdr.markForCheck();
    });

    this.loadFilms();
  }

  loadFilms(): void {
    this.loading = true;
    this.authRequired = false;
    this.cdr.markForCheck();

    this.filmsApi
      .getFilms()
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (films) => {
          this.allFilms = films;
          this.applyFilterAndPaginate();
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

  onPageIndexChange(pageIndex: number): void {
    this.pageIndex = pageIndex;
    this.updateDisplayedFilms();
    this.cdr.markForCheck();
  }

  openDetails(film: FilmResponse): void {
    this.selectedFilm = film;
    this.detailsVisible = true;
    this.cdr.markForCheck();
  }

  closeDetails(): void {
    this.detailsVisible = false;
    this.selectedFilm = null;
    this.cdr.markForCheck();
  }

  trackByFilmId(_: number, film: FilmResponse): number {
    return film.id;
  }

  private applyFilterAndPaginate(): void {
    const keyword = this.searchControl.value.trim().toLowerCase();

    this.filteredFilms = keyword
      ? this.allFilms.filter((film) => film.titre.toLowerCase().includes(keyword))
      : [...this.allFilms];

    this.total = this.filteredFilms.length;
    this.updateDisplayedFilms();
  }

  private updateDisplayedFilms(): void {
    const start = (this.pageIndex - 1) * this.pageSize;
    this.displayedFilms = this.filteredFilms.slice(start, start + this.pageSize);
  }
}
