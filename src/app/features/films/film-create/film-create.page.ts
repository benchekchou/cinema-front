import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  inject
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';

import { FilmsApiService } from '../../../api/films-api.service';
import { FilmRequest, FilmResponse } from '../../../models/films.models';

@Component({
  selector: 'app-film-create-page',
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
    NzPopconfirmModule,
    NzSpinModule,
    NzTableModule
  ],
  templateUrl: './film-create.page.html',
  styleUrls: ['./film-create.page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FilmCreatePageComponent implements OnInit {
  creating = false;
  loadingFilms = false;

  films: FilmResponse[] = [];

  readonly form = this.fb.group({
    titre: this.fb.nonNullable.control('', [Validators.required]),
    description: this.fb.control<string>(''),
    duree: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.1)]),
    realisateur: this.fb.control<string>(''),
    photo: this.fb.control<string>(''),
    dateSortie: this.fb.control<Date | null>(null),
    categorieId: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)])
  });

  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);

  constructor(
    private readonly fb: FormBuilder,
    private readonly filmsApi: FilmsApiService,
    private readonly message: NzMessageService
  ) {}

  ngOnInit(): void {
    this.loadFilms();
  }

  trackByFilmId(_index: number, film: FilmResponse): number {
    return film.id;
  }

  loadFilms(): void {
    this.loadingFilms = true;

    this.filmsApi
      .getFilms()
      .pipe(
        finalize(() => {
          this.loadingFilms = false;
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((films) => {
        this.films = films;
        this.cdr.markForCheck();
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const rawValue = this.form.getRawValue();
    const payload: FilmRequest = {
      titre: rawValue.titre.trim(),
      description: rawValue.description?.trim() || undefined,
      duree: Number(rawValue.duree),
      realisateur: rawValue.realisateur?.trim() || undefined,
      photo: rawValue.photo?.trim() || undefined,
      dateSortie: rawValue.dateSortie ? rawValue.dateSortie.toISOString() : undefined,
      categorieId: Number(rawValue.categorieId)
    };

    this.creating = true;
    this.filmsApi
      .createFilm(payload)
      .pipe(
        finalize(() => {
          this.creating = false;
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.message.success('Film créé avec succès');
        this.form.reset();
        this.loadFilms();
      });
  }

  deleteFilm(id: number): void {
    this.filmsApi
      .deleteFilm(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.message.success('Film supprimé');
        this.loadFilms();
      });
  }
}
