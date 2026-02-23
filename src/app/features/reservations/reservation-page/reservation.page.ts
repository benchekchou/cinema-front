import { CommonModule } from '@angular/common';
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
import { finalize } from 'rxjs/operators';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzResultModule } from 'ng-zorro-antd/result';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzStepsModule } from 'ng-zorro-antd/steps';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';

import { ProjectionsApiService } from '../../../api/projections-api.service';
import { ReservationsApiService } from '../../../api/reservations-api.service';
import { AuthService } from '../../../core/services/auth.service';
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
    NzResultModule,
    NzSelectModule,
    NzSpinModule,
    NzStepsModule,
    NzTableModule,
    NzTagModule,
    AvailablePlacesModalComponent
  ],
  templateUrl: './reservation.page.html',
  styleUrls: ['./reservation.page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReservationPageComponent {
  currentStep = 0;

  searchingProjections = false;
  reserving = false;

  projectionPageIndex = 1;
  projectionPageSize = 8;
  projectionTotal = 0;
  projections: ProjectionSearchResponse[] = [];

  selectedProjection: ProjectionSearchResponse | null = null;
  selectedPlace: AvailablePlace | null = null;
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
    nomClient: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(255)])
  });

  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private readonly fb: FormBuilder,
    private readonly projectionsApi: ProjectionsApiService,
    private readonly reservationsApi: ReservationsApiService,
    private readonly authService: AuthService,
    private readonly message: NzMessageService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  trackByProjectionId(_index: number, item: ProjectionSearchResponse): number {
    return item.projectionId;
  }

  // -- Step navigation --

  nextStep(): void {
    if (this.currentStep < 3) {
      this.currentStep++;
    }
  }

  prevStep(): void {
    if (this.currentStep > 0) {
      this.currentStep--;
    }
  }

  // -- Step 0: Search projections --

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
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((response) => {
        this.projections = response.content;
        this.projectionTotal = response.totalElements;
        this.cdr.markForCheck();
      });
  }

  onProjectionPageChange(pageIndex: number): void {
    this.projectionPageIndex = pageIndex;
    this.searchProjections();
  }

  chooseProjection(projection: ProjectionSearchResponse): void {
    this.selectedProjection = projection;
    this.selectedPlace = null;
    this.message.info(`Projection "${projection.filmTitre}" selectionnee.`);
    this.currentStep = 1;
  }

  // -- Step 1: Select place --

  openPlacesModal(): void {
    if (!this.selectedProjection) {
      this.message.warning('Selectionnez une projection d\'abord.');
      return;
    }
    this.placesModalVisible = true;
  }

  onPlacesModalVisibleChange(visible: boolean): void {
    this.placesModalVisible = visible;
    this.cdr.markForCheck();
  }

  onPlaceSelected(place: AvailablePlace): void {
    this.selectedPlace = place;
    this.message.success(`Place n${place.numero} selectionnee.`);
    this.currentStep = 2;
    this.cdr.markForCheck();
  }

  // -- Step 2: Enter client name --

  proceedToConfirm(): void {
    if (this.reservationForm.invalid) {
      this.reservationForm.markAllAsTouched();
      return;
    }

    if (!this.authService.isAuthenticated()) {
      this.message.warning('Veuillez vous connecter pour finaliser la reservation.');
      return;
    }

    this.currentStep = 3;
  }

  // -- Step 3: Confirm --

  submitReservation(): void {
    if (!this.selectedProjection || !this.selectedPlace) {
      this.message.error('Projection ou place manquante.');
      return;
    }

    const payload: ReservationRequest = {
      nomClient: this.reservationForm.getRawValue().nomClient.trim(),
      placeId: this.selectedPlace.placeId,
      projectionId: this.selectedProjection.projectionId
    };

    this.reserving = true;

    this.reservationsApi
      .createReservation(payload)
      .pipe(
        finalize(() => {
          this.reserving = false;
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((response) => {
        this.reservationResult = response;
        this.message.success('Reservation creee avec succes.');
        this.cdr.markForCheck();
      });
  }

  copyCodePayement(): void {
    if (!this.reservationResult) {
      return;
    }

    const code = String(this.reservationResult.codePayement);
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(code);
      this.message.success('Code de paiement copie.');
      return;
    }

    this.message.info(`Code de paiement: ${code}`);
  }

  resetWizard(): void {
    this.currentStep = 0;
    this.selectedProjection = null;
    this.selectedPlace = null;
    this.reservationResult = null;
    this.projections = [];
    this.projectionSearchForm.reset();
    this.reservationForm.reset();
  }
}
