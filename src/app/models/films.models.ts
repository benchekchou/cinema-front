import { PageResponse } from './common.models';

export interface FilmRequest {
  titre: string;
  description?: string;
  duree: number;
  realisateur?: string;
  photo?: string;
  dateSortie?: string;
  categorieId: number;
}

export interface FilmResponse {
  id: number;
  titre: string;
  description?: string;
  duree: number;
  realisateur?: string;
  photo?: string;
  dateSortie?: string;
  categorieId: number;
}

export type PageFilmResponse = PageResponse<FilmResponse>;
