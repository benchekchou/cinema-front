import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { REQUIRES_AUTH } from '../core/interceptors/auth.interceptor';
import { TicketDTO } from '../models/tickets.models';

const ADMIN_CONTEXT = { context: new HttpContext().set(REQUIRES_AUTH, true) };

@Injectable({
  providedIn: 'root'
})
export class TicketsApiService {
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  getTickets(): Observable<TicketDTO[]> {
    return this.http.get<TicketDTO[]>(`${this.baseUrl}/api/v1/tickets`, ADMIN_CONTEXT);
  }

  getTicketById(id: number): Observable<TicketDTO> {
    return this.http.get<TicketDTO>(`${this.baseUrl}/api/v1/tickets/${id}`, ADMIN_CONTEXT);
  }

  createTicket(payload: TicketDTO): Observable<TicketDTO> {
    return this.http.post<TicketDTO>(`${this.baseUrl}/api/v1/tickets`, payload, ADMIN_CONTEXT);
  }

  updateTicket(id: number, payload: TicketDTO): Observable<TicketDTO> {
    return this.http.put<TicketDTO>(`${this.baseUrl}/api/v1/tickets/${id}`, payload, ADMIN_CONTEXT);
  }

  deleteTicket(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/v1/tickets/${id}`, ADMIN_CONTEXT);
  }
}
