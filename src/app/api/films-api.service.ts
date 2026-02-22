import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { FilmRequest, FilmResponse, PageFilmResponse } from '../models/films.models';
import { appendPaginationParams, PaginationQuery } from '../shared/utils/http-params.util';

@Injectable({
  providedIn: 'root'
})
export class FilmsApiService {
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  getFilms(): Observable<FilmResponse[]> {
    return this.http.get<FilmResponse[]>(`${this.baseUrl}/api/v1/films`);
  }

  createFilm(payload: FilmRequest): Observable<FilmResponse> {
    return this.http.post<FilmResponse>(`${this.baseUrl}/api/v1/films`, payload);
  }

  deleteFilm(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/v1/films/${id}`);
  }

  searchFilmsByCategory(categorieId: number, query: PaginationQuery = {}): Observable<PageFilmResponse> {
    let params = new HttpParams().set('categorieId', String(categorieId));
    params = appendPaginationParams(params, query);

    return this.http.get<PageFilmResponse>(`${this.baseUrl}/api/v1/search/films`, { params });
  }
}
