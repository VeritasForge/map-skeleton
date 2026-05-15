import 'server-only';

import type {
  PlaceSearchInput,
  PlaceSearchPort,
  PlaceSearchResult,
} from '@/application/ports/place-search-port';
import { Coordinates } from '@/domain/place/coordinates';
import { KakaoApiError, KakaoQuotaExceededError, KakaoTimeoutError } from '@/domain/place/errors';
import { Place } from '@/domain/place/place';
import type { PlaceCategory } from '@/domain/place/place-category';
import type { KakaoDocument, KakaoKeywordSearchResponse } from './kakao-types';

const ENDPOINT = 'https://dapi.kakao.com/v2/local/search/keyword.json';
const REQUEST_TIMEOUT_MS = 5_000;

export class KakaoPlaceSearchAdapter implements PlaceSearchPort {
  constructor(private readonly restKey: string) {
    if (restKey.length === 0) {
      throw new Error('KAKAO_REST_API_KEY is required (server-only).');
    }
  }

  async search(input: PlaceSearchInput): Promise<PlaceSearchResult> {
    const url = new URL(ENDPOINT);
    url.searchParams.set('query', input.query);
    if (input.center) {
      url.searchParams.set('x', String(input.center.lng));
      url.searchParams.set('y', String(input.center.lat));
    }
    if (input.radius !== undefined) {
      url.searchParams.set('radius', String(input.radius));
    }
    if (input.category) {
      url.searchParams.set('category_group_code', input.category);
    }
    if (input.page !== undefined) {
      url.searchParams.set('page', String(input.page));
    }
    if (input.size !== undefined) {
      url.searchParams.set('size', String(input.size));
    }
    if (input.sort) {
      url.searchParams.set('sort', input.sort);
    }

    let res: Response;
    try {
      res = await fetch(url.toString(), {
        headers: { Authorization: `KakaoAK ${this.restKey}` },
        // Next.js fetch 옵션: 같은 쿼리 60초 캐시
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      // AbortSignal.timeout()은 TimeoutError(name)을 가진 DOMException을 throw.
      // 런타임(node native vs jsdom)별 prototype이 달라 instanceof 대신 name으로 식별.
      if (err instanceof Error && err.name === 'TimeoutError') {
        throw new KakaoTimeoutError();
      }
      // 네트워크 에러 등은 KakaoApiError로 정규화 (status 0 = network)
      throw new KakaoApiError(0, err instanceof Error ? err.message : String(err));
    }

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      if (res.status === 429) {
        throw new KakaoQuotaExceededError(body);
      }
      throw new KakaoApiError(res.status, body);
    }

    const data = (await res.json()) as KakaoKeywordSearchResponse;
    return {
      items: data.documents.map((d) => documentToPlace(d)),
      meta: {
        totalCount: data.meta.total_count,
        pageableCount: data.meta.pageable_count,
        isEnd: data.meta.is_end,
      },
    };
  }
}

function documentToPlace(d: KakaoDocument): Place {
  const lat = Number(d.y);
  const lng = Number(d.x);
  const distance = d.distance.length > 0 ? Number(d.distance) : undefined;
  const category =
    d.category_group_code.length > 0 ? (d.category_group_code as PlaceCategory) : undefined;

  return Place.create({
    id: d.id,
    name: d.place_name,
    address: d.road_address_name.length > 0 ? d.road_address_name : d.address_name,
    coordinates: Coordinates.of(lat, lng),
    ...(category !== undefined ? { category } : {}),
    ...(d.phone.length > 0 ? { phone: d.phone } : {}),
    ...(distance !== undefined ? { distanceMeters: distance } : {}),
    ...(d.place_url.length > 0 ? { placeUrl: d.place_url } : {}),
  });
}
