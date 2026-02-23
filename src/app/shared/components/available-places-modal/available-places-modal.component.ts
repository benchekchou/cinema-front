import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs/operators';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';

import { ProjectionsApiService } from '../../../api/projections-api.service';
import { AvailablePlace } from '../../../models/projections.models';

@Component({
  selector: 'app-available-places-modal',
  standalone: true,
  imports: [
    CommonModule,
    NzButtonModule,
    NzModalModule,
    NzPaginationModule,
    NzSpinModule,
    NzTableModule
  ],
  templateUrl: './available-places-modal.component.html',
  styleUrls: ['./available-places-modal.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AvailablePlacesModalComponent implements OnChanges {
  @Input() visible = false;
  @Input() projectionId: number | null = null;
  @Input() selectable = false;

  @Output() readonly visibleChange = new EventEmitter<boolean>();
  @Output() readonly placeSelected = new EventEmitter<AvailablePlace>();

  loading = false;
  pageIndex = 1;
  pageSize = 10;
  total = 0;
  places: AvailablePlace[] = [];

  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);

  constructor(private readonly projectionsApi: ProjectionsApiService) {}

  trackByPlaceId(_index: number, place: AvailablePlace): number {
    return place.placeId;
  }

  ngOnChanges(changes: SimpleChanges): void {
    const visibleChanged = changes['visible'];
    const projectionChanged = changes['projectionId'];

    if (this.visible && (visibleChanged || projectionChanged) && this.projectionId !== null) {
      this.pageIndex = 1;
      this.loadPlaces();
    }
  }

  onPageChange(pageIndex: number): void {
    this.pageIndex = pageIndex;
    this.loadPlaces();
  }

  close(): void {
    this.visibleChange.emit(false);
  }

  selectPlace(place: AvailablePlace): void {
    this.placeSelected.emit(place);
    this.visibleChange.emit(false);
  }

  private loadPlaces(): void {
    if (this.projectionId === null) {
      this.places = [];
      this.total = 0;
      return;
    }

    this.loading = true;

    this.projectionsApi
      .searchAvailablePlaces(this.projectionId, {
        page: this.pageIndex - 1,
        size: this.pageSize,
        sort: ['numero,asc']
      })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((response) => {
        this.places = response.content;
        this.total = response.totalElements;
        this.pageSize = response.size || this.pageSize;
        this.cdr.markForCheck();
      });
  }
}
