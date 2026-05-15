import 'server-only';

import type { Place } from '@/domain/place/place';
import type { PlaceCategory } from '@/domain/place/place-category';

export type PlaceSearchInput = {
  readonly query: string;
  readonly center?: { readonly lat: number; readonly lng: number };
  readonly radius?: number;
  readonly category?: PlaceCategory;
  readonly page?: number;
  readonly size?: number;
  readonly sort?: 'distance' | 'accuracy';
};

export type PlaceSearchResult = {
  readonly items: readonly Place[];
  readonly meta: {
    readonly totalCount: number;
    readonly pageableCount: number;
    readonly isEnd: boolean;
  };
};

export type PlaceSearchPort = {
  search(input: PlaceSearchInput): Promise<PlaceSearchResult>;
};
