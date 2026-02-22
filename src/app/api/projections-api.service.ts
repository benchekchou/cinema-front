import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import {
  AvailablePlacesQuery,
  PageAvailablePlace,
  PageProjectionSearchResponse,
  ProjectionSearchQuery
} from '../models/projections.models';
import { appendPaginationParams } from '../shared/utils/http-params.util';

@Injectable({
  providedIn: 'root'
})
export class ProjectionsApiService {
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  searchProjections(query: ProjectionSearchQuery): Observable<PageProjectionSearchResponse> {
    let params = new HttpParams();

    if (query.villeId !== undefined) {
      params = params.set('villeId', String(query.villeId));
    }

    if (query.cinemaId !== undefined) {
      params = params.set('cinemaId', String(query.cinemaId));
    }

    if (query.date) {
      params = params.set('date', query.date);
    }

    params = appendPaginationParams(params, query);

    return this.http.get<PageProjectionSearchResponse>(`${this.baseUrl}/api/v1/search/projections`, {
      params
    });
  }

  searchAvailablePlaces(
    projectionId: number,
    query: AvailablePlacesQuery = {}
  ): Observable<PageAvailablePlace> {
    let params = new HttpParams();
    params = appendPaginationParams(params, query);

    return this.http.get<PageAvailablePlace>(
      `${this.baseUrl}/api/v1/search/projections/${projectionId}/available-places`,
      {
        params
      }
    );
  }
}
