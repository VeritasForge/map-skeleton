import type { PlaceDto } from '@/domain/place/place';

export type PlacesSearchResponse = {
  readonly items: readonly PlaceDto[];
  readonly meta: {
    readonly totalCount: number;
    readonly pageableCount: number;
    readonly isEnd: boolean;
  };
};

export type ApiErrorBody = {
  readonly error: string;
};

export type ApiResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly status: number; readonly error: string };
