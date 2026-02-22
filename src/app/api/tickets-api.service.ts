import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { TicketDTO } from '../models/tickets.models';

@Injectable({
  providedIn: 'root'
})
export class TicketsApiService {
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  getTickets(): Observable<TicketDTO[]> {
    return this.http.get<TicketDTO[]>(`${this.baseUrl}/api/v1/tickets`);
  }

  getTicketById(id: number): Observable<TicketDTO> {
    return this.http.get<TicketDTO>(`${this.baseUrl}/api/v1/tickets/${id}`);
  }

  createTicket(payload: TicketDTO): Observable<TicketDTO> {
    return this.http.post<TicketDTO>(`${this.baseUrl}/api/v1/tickets`, payload);
  }

  updateTicket(id: number, payload: TicketDTO): Observable<TicketDTO> {
    return this.http.put<TicketDTO>(`${this.baseUrl}/api/v1/tickets/${id}`, payload);
  }

  deleteTicket(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/v1/tickets/${id}`);
  }
}
