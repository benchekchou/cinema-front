import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { REQUIRES_AUTH } from '../core/interceptors/auth.interceptor';
import { ReservationRequest, ReservationResponse } from '../models/reservations.models';

@Injectable({
  providedIn: 'root'
})
export class ReservationsApiService {
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  createReservation(payload: ReservationRequest): Observable<ReservationResponse> {
    return this.http.post<ReservationResponse>(`${this.baseUrl}/api/reservations`, payload, {
      context: new HttpContext().set(REQUIRES_AUTH, true)
    });
  }
}
