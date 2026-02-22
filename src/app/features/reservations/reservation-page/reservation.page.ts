import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';

import { ProjectionsApiService } from '../../../api/projections-api.service';
import { ReservationsApiService } from '../../../api/reservations-api.service';
import { AvailablePlace, ProjectionSearchResponse } from '../../../models/projections.models';
import { ReservationRequest, ReservationResponse } from '../../../models/reservations.models';
import { AvailablePlacesModalComponent } from '../../../shared/components/available-places-modal/available-places-modal.component';
import { formatDateForApi } from '../../../shared/utils/date.util';

const atLeastOneFilterValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const villeId = control.get('villeId')?.value;
  const cinemaId = control.get('cinemaId')?.value;
  const date = control.get('date')?.value;

  return villeId || cinemaId || date ? null : { atLeastOneFilter: true };
};

@Component({
  selector: 'app-reservation-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzFormModule,
    NzInputModule,
    NzInputNumberModule,
    NzPaginationModule,
    NzSelectModule,
    NzSpinModule,
    NzTableModule,
    NzTagModule,
    AvailablePlacesModalComponent
  ],
  templateUrl: './reservation.page.html',
  styleUrls: ['./reservation.page.css']
})
export class ReservationPageComponent {
  searchingProjections = false;
  reserving = false;

  projectionPageIndex = 1;
  projectionPageSize = 8;
  projectionTotal = 0;
  projections: ProjectionSearchResponse[] = [];

  placesModalVisible = false;
  reservationResult: ReservationResponse | null = null;

  readonly projectionSearchForm = this.fb.group(
    {
      villeId: this.fb.control<number | null>(null),
      cinemaId: this.fb.control<number | null>(null),
      date: this.fb.control<Date | null>(null),
      size: this.fb.nonNullable.control(8, [Validators.required, Validators.min(1)]),
      sortField: this.fb.nonNullable.control('dateProjection'),
      sortDirection: this.fb.nonNullable.control<'asc' | 'desc'>('asc')
    },
    { validators: [atLeastOneFilterValidator] }
  );

  readonly reservationForm = this.fb.group({
    projectionId: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    placeId: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    nomClient: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(255)])
  });

  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private readonly fb: FormBuilder,
    private readonly projectionsApi: ProjectionsApiService,
    private readonly reservationsApi: ReservationsApiService,
    private readonly message: NzMessageService
  ) {}

  searchProjections(resetPage = false): void {
    if (this.projectionSearchForm.invalid) {
      this.projectionSearchForm.markAllAsTouched();
      return;
    }

    if (resetPage) {
      this.projectionPageIndex = 1;
    }

    const rawValue = this.projectionSearchForm.getRawValue();
    this.projectionPageSize = Number(rawValue.size);

    this.searchingProjections = true;

    this.projectionsApi
      .searchProjections({
        villeId: rawValue.villeId ?? undefined,
        cinemaId: rawValue.cinemaId ?? undefined,
        date: rawValue.date ? formatDateForApi(rawValue.date) : undefined,
        page: this.projectionPageIndex - 1,
        size: this.projectionPageSize,
        sort: [`${rawValue.sortField},${rawValue.sortDirection}`]
      })
      .pipe(
        finalize(() => {
          this.searchingProjections = false;
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((response) => {
        this.projections = response.content;
        this.projectionTotal = response.totalElements;
      });
  }

  onProjectionPageChange(pageIndex: number): void {
    this.projectionPageIndex = pageIndex;
    this.searchProjections();
  }

  chooseProjection(projection: ProjectionSearchResponse): void {
    this.reservationForm.patchValue({
      projectionId: projection.projectionId,
      placeId: null
    });
    this.message.info(`Projection ${projection.projectionId} sélectionnée.`);
  }

  openPlacesModal(): void {
    if (!this.reservationForm.value.projectionId) {
      this.message.warning('Veuillez renseigner un projectionId.');
      return;
    }

    this.placesModalVisible = true;
  }

  onPlacesModalVisibleChange(visible: boolean): void {
    this.placesModalVisible = visible;
  }

  onPlaceSelected(place: AvailablePlace): void {
    this.reservationForm.patchValue({ placeId: place.placeId });
    this.message.success(`Place ${place.numero} sélectionnée.`);
  }

  submitReservation(): void {
    if (this.reservationForm.invalid) {
      this.reservationForm.markAllAsTouched();
      return;
    }

    const rawValue = this.reservationForm.getRawValue();
    const payload: ReservationRequest = {
      nomClient: rawValue.nomClient.trim(),
      placeId: Number(rawValue.placeId),
      projectionId: Number(rawValue.projectionId)
    };

    this.reserving = true;

    this.reservationsApi
      .createReservation(payload)
      .pipe(
        finalize(() => {
          this.reserving = false;
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((response) => {
        this.reservationResult = response;
        this.message.success('Réservation créée avec succès.');
      });
  }

  copyCodePayement(): void {
    if (!this.reservationResult) {
      return;
    }

    const code = String(this.reservationResult.codePayement);
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(code);
      this.message.success('Code de paiement copié.');
      return;
    }

    this.message.info(`Code de paiement: ${code}`);
  }
}
