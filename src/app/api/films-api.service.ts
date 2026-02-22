import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { REQUIRES_AUTH } from '../core/interceptors/auth.interceptor';
import { FilmRequest, FilmResponse, PageFilmResponse } from '../models/films.models';
import { appendPaginationParams, PaginationQuery } from '../shared/utils/http-params.util';

@Injectable({
  providedIn: 'root'
})
export class FilmsApiService {
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  /** Public: list all films */
  getFilms(): Observable<FilmResponse[]> {
    return this.http.get<FilmResponse[]>(`${this.baseUrl}/api/v1/films`);
  }

  /** Admin: create a film */
  createFilm(payload: FilmRequest): Observable<FilmResponse> {
    return this.http.post<FilmResponse>(`${this.baseUrl}/api/v1/films`, payload, {
      context: new HttpContext().set(REQUIRES_AUTH, true)
    });
  }

  /** Admin: delete a film */
  deleteFilm(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/v1/films/${id}`, {
      context: new HttpContext().set(REQUIRES_AUTH, true)
    });
  }

  /** Public: search films by category */
  searchFilmsByCategory(categorieId: number, query: PaginationQuery = {}): Observable<PageFilmResponse> {
    let params = new HttpParams().set('categorieId', String(categorieId));
    params = appendPaginationParams(params, query);

    return this.http.get<PageFilmResponse>(`${this.baseUrl}/api/v1/search/films`, { params });
  }
}
