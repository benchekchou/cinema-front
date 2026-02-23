import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSwitchModule } from 'ng-zorro-antd/switch';

import { TicketDTO } from '../../../models/tickets.models';

@Component({
  selector: 'app-ticket-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    NzButtonModule,
    NzFormModule,
    NzInputModule,
    NzInputNumberModule,
    NzSwitchModule
  ],
  templateUrl: './ticket-form.component.html',
  styleUrls: ['./ticket-form.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TicketFormComponent implements OnChanges {
  @Input() mode: 'create' | 'edit' = 'create';
  @Input() ticket: TicketDTO | null = null;
  @Input() loading = false;

  @Output() readonly saveTicket = new EventEmitter<TicketDTO>();
  @Output() readonly cancelForm = new EventEmitter<void>();

  readonly form = this.fb.group({
    nomClient: this.fb.control<string>(''),
    prix: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
    codePayement: this.fb.control<number | null>(null, [Validators.required]),
    reservee: this.fb.nonNullable.control(false),
    placeId: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    projectionId: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)])
  });

  constructor(private readonly fb: FormBuilder) {}

  ngOnChanges(): void {
    if (this.ticket) {
      this.form.patchValue({
        nomClient: this.ticket.nomClient ?? '',
        prix: this.ticket.prix,
        codePayement: this.ticket.codePayement,
        reservee: this.ticket.reservee,
        placeId: this.ticket.placeId,
        projectionId: this.ticket.projectionId
      });
    } else {
      this.form.reset({
        nomClient: '',
        prix: null,
        codePayement: null,
        reservee: false,
        placeId: null,
        projectionId: null
      });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const rawValue = this.form.getRawValue();

    this.saveTicket.emit({
      id: this.ticket?.id,
      nomClient: rawValue.nomClient?.trim() || undefined,
      prix: Number(rawValue.prix),
      codePayement: Number(rawValue.codePayement),
      reservee: rawValue.reservee,
      placeId: Number(rawValue.placeId),
      projectionId: Number(rawValue.projectionId)
    });
  }
}
