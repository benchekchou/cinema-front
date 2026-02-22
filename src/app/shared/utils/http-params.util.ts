import { HttpParams } from '@angular/common/http';

export interface PaginationQuery {
  page?: number;
  size?: number;
  sort?: string[];
}

export function appendPaginationParams(
  params: HttpParams,
  query: PaginationQuery
): HttpParams {
  let next = params;

  if (query.page !== undefined) {
    next = next.set('page', String(query.page));
  }

  if (query.size !== undefined) {
    next = next.set('size', String(query.size));
  }

  if (query.sort && query.sort.length > 0) {
    query.sort.forEach((sortCriteria) => {
      next = next.append('sort', sortCriteria);
    });
  }

  return next;
}
