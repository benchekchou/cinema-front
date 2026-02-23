import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';

import { ProjectionsApiService } from '../../../api/projections-api.service';
import { ProjectionSearchResponse } from '../../../models/projections.models';
import { formatDateForApi } from '../../../shared/utils/date.util';
import { AvailablePlacesModalComponent } from '../../../shared/components/available-places-modal/available-places-modal.component';

const atLeastOneFilterValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const villeId = control.get('villeId')?.value;
  const cinemaId = control.get('cinemaId')?.value;
  const date = control.get('date')?.value;

  return villeId || cinemaId || date ? null : { atLeastOneFilter: true };
};

@Component({
  selector: 'app-projections-search-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    NzAlertModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzFormModule,
    NzInputNumberModule,
    NzPaginationModule,
    NzSelectModule,
    NzSpinModule,
    NzTableModule,
    AvailablePlacesModalComponent
  ],
  templateUrl: './projections-search.page.html',
  styleUrls: ['./projections-search.page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectionsSearchPageComponent {
  loading = false;

  pageIndex = 1;
  pageSize = 10;
  total = 0;

  projections: ProjectionSearchResponse[] = [];

  selectedProjectionId: number | null = null;
  placesModalVisible = false;

  /** Set to true when backend returns 401 for this public endpoint */
  authRequired = false;

  readonly form = this.fb.group(
    {
      villeId: this.fb.control<number | null>(null),
      cinemaId: this.fb.control<number | null>(null),
      date: this.fb.control<Date | null>(null),
      size: this.fb.nonNullable.control(10, [Validators.required, Validators.min(1)]),
      sortField: this.fb.nonNullable.control('dateProjection'),
      sortDirection: this.fb.nonNullable.control<'asc' | 'desc'>('asc')
    },
    { validators: [atLeastOneFilterValidator] }
  );

  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private readonly fb: FormBuilder,
    private readonly projectionsApi: ProjectionsApiService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  trackByProjectionId(_index: number, item: ProjectionSearchResponse): number {
    return item.projectionId;
  }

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

    this.projectionsApi
      .searchProjections({
        villeId: rawValue.villeId ?? undefined,
        cinemaId: rawValue.cinemaId ?? undefined,
        date: rawValue.date ? formatDateForApi(rawValue.date) : undefined,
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
          this.projections = response.content;
          this.total = response.totalElements;
          this.cdr.markForCheck();
        },
        error: (err: unknown) => {
          if (err instanceof HttpErrorResponse && err.status === 401) {
            this.authRequired = true;
          }
          this.cdr.markForCheck();
        }
      });
  }

  onPageChange(pageIndex: number): void {
    this.pageIndex = pageIndex;
    this.search();
  }

  openAvailablePlaces(projection: ProjectionSearchResponse): void {
    this.selectedProjectionId = projection.projectionId;
    this.placesModalVisible = true;
  }

  onPlacesModalVisibleChange(visible: boolean): void {
    this.placesModalVisible = visible;
  }
}
