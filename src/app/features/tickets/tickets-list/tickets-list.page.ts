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
import { finalize } from 'rxjs/operators';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';

import { TicketsApiService } from '../../../api/tickets-api.service';
import { TicketDTO } from '../../../models/tickets.models';
import { TicketFormComponent } from '../ticket-form/ticket-form.component';

@Component({
  selector: 'app-tickets-list-page',
  standalone: true,
  imports: [
    CommonModule,
    NzButtonModule,
    NzDrawerModule,
    NzModalModule,
    NzPopconfirmModule,
    NzSpinModule,
    NzTableModule,
    NzTagModule,
    TicketFormComponent
  ],
  templateUrl: './tickets-list.page.html',
  styleUrls: ['./tickets-list.page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TicketsListPageComponent implements OnInit {
  loading = false;
  formLoading = false;

  tickets: TicketDTO[] = [];

  drawerVisible = false;
  selectedTicket: TicketDTO | null = null;

  formVisible = false;
  formMode: 'create' | 'edit' = 'create';

  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);

  constructor(
    private readonly ticketsApi: TicketsApiService,
    private readonly message: NzMessageService
  ) {}

  ngOnInit(): void {
    this.loadTickets();
  }

  trackByTicketId(_index: number, ticket: TicketDTO): number | undefined {
    return ticket.id;
  }

  loadTickets(): void {
    this.loading = true;

    this.ticketsApi
      .getTickets()
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((tickets) => {
        this.tickets = tickets;
        this.cdr.markForCheck();
      });
  }

  openCreateForm(): void {
    this.formMode = 'create';
    this.selectedTicket = null;
    this.formVisible = true;
  }

  openEditForm(ticket: TicketDTO): void {
    this.formMode = 'edit';

    if (!ticket.id) {
      this.message.warning('Ticket sans ID, impossible de modifier.');
      return;
    }

    this.ticketsApi
      .getTicketById(ticket.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ticketDetails) => {
        this.selectedTicket = ticketDetails;
        this.formVisible = true;
        this.cdr.markForCheck();
      });
  }

  openDetails(ticket: TicketDTO): void {
    if (!ticket.id) {
      this.selectedTicket = ticket;
      this.drawerVisible = true;
      return;
    }

    this.ticketsApi
      .getTicketById(ticket.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ticketDetails) => {
        this.selectedTicket = ticketDetails;
        this.drawerVisible = true;
        this.cdr.markForCheck();
      });
  }

  closeDrawer(): void {
    this.drawerVisible = false;
  }

  closeForm(): void {
    this.formVisible = false;
  }

  submitTicket(ticket: TicketDTO): void {
    if (this.formMode === 'edit' && !this.selectedTicket?.id) {
      this.message.warning('Ticket invalide pour la mise à jour.');
      return;
    }

    this.formLoading = true;

    const request$ = this.formMode === 'create'
      ? this.ticketsApi.createTicket(ticket)
      : this.ticketsApi.updateTicket(Number(this.selectedTicket?.id), ticket);

    request$
      .pipe(
        finalize(() => {
          this.formLoading = false;
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.formVisible = false;
        this.message.success(this.formMode === 'create' ? 'Ticket créé.' : 'Ticket mis à jour.');
        this.loadTickets();
      });
  }

  deleteTicket(ticket: TicketDTO): void {
    if (!ticket.id) {
      this.message.warning('Ticket sans ID, suppression impossible.');
      return;
    }

    this.ticketsApi
      .deleteTicket(ticket.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.message.success('Ticket supprimé.');
        this.loadTickets();
      });
  }
}
