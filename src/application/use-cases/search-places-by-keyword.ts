import 'server-only';

import type {
  PlaceSearchInput,
  PlaceSearchPort,
  PlaceSearchResult,
} from '@/application/ports/place-search-port';
import { EmptyKeywordError, InvalidPageError } from '@/domain/place/errors';

export type SearchPlacesByKeywordInput = {
  readonly query: string;
  readonly center?: PlaceSearchInput['center'];
  readonly radius?: number;
  readonly category?: PlaceSearchInput['category'];
  readonly page?: number;
  readonly size?: number;
  readonly sort?: PlaceSearchInput['sort'];
};

export type SearchPlacesByKeyword = (
  input: SearchPlacesByKeywordInput,
) => Promise<PlaceSearchResult>;

export type SearchPlacesByKeywordDeps = {
  readonly placeSearch: PlaceSearchPort;
};

const DEFAULT_PAGE = 1;
const DEFAULT_SIZE = 15;
const MAX_PAGE = 45;
const MIN_PAGE = 1;

export function makeSearchPlacesByKeyword(deps: SearchPlacesByKeywordDeps): SearchPlacesByKeyword {
  return async (input) => {
    const query = input.query.trim();
    if (query.length === 0) {
      throw new EmptyKeywordError();
    }

    const page = input.page ?? DEFAULT_PAGE;
    if (page < MIN_PAGE || page > MAX_PAGE) {
      throw new InvalidPageError(page);
    }

    const size = input.size ?? DEFAULT_SIZE;

    const normalized: PlaceSearchInput = {
      query,
      page,
      size,
      ...(input.center !== undefined ? { center: input.center } : {}),
      ...(input.radius !== undefined ? { radius: input.radius } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.sort !== undefined ? { sort: input.sort } : {}),
    };

    return deps.placeSearch.search(normalized);
  };
}
