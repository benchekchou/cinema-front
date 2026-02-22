import { PageResponse } from './common.models';

export interface ProjectionSearchResponse {
  projectionId: number;
  dateProjection: string;
  prix: number;
  filmId: number;
  filmTitre: string;
  villeId: number;
  villeNom: string;
  cinemaId: number;
  cinemaNom: string;
  salleId: number;
  salleNom: string;
}

export interface AvailablePlace {
  placeId: number;
  numero: number;
  salleId: number;
  salleName: string;
}

export type PageProjectionSearchResponse = PageResponse<ProjectionSearchResponse>;
export type PageAvailablePlace = PageResponse<AvailablePlace>;

export interface ProjectionSearchQuery {
  villeId?: number;
  cinemaId?: number;
  date?: string;
  page?: number;
  size?: number;
  sort?: string[];
}

export interface AvailablePlacesQuery {
  page?: number;
  size?: number;
  sort?: string[];
}
