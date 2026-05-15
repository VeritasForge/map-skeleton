import { describe, expect, it, vi } from 'vitest';
import type { PlaceSearchPort } from '@/application/ports/place-search-port';
import { Coordinates } from '@/domain/place/coordinates';
import {
  EmptyKeywordError,
  KakaoApiError,
  KakaoQuotaExceededError,
  KakaoTimeoutError,
} from '@/domain/place/errors';
import { Place } from '@/domain/place/place';
import { makeSearchPlacesByKeyword } from './search-places-by-keyword';

const samplePlace = Place.create({
  id: '1',
  name: '강남역',
  address: '서울특별시 강남구 강남대로 396',
  coordinates: Coordinates.of(37.4979, 127.0276),
});

function makePort(impl: Partial<PlaceSearchPort> = {}): PlaceSearchPort {
  return {
    search: vi.fn().mockResolvedValue({
      items: [samplePlace],
      meta: { totalCount: 1, pageableCount: 1, isEnd: true },
    }),
    ...impl,
  } as PlaceSearchPort;
}

describe('searchPlacesByKeyword (use case)', () => {
  // ─────────── [Happy] ───────────
  it('[Happy] 정상 키워드 "강남역"으로 결과를 반환한다', async () => {
    const port = makePort();
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    const result = await useCase({ query: '강남역' });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.name).toBe('강남역');
    expect(port.search).toHaveBeenCalledWith(expect.objectContaining({ query: '강남역' }));
  });

  it('[Happy] meta가 전달된다', async () => {
    const port = makePort();
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    const result = await useCase({ query: '강남역' });
    expect(result.meta.totalCount).toBe(1);
    expect(result.meta.isEnd).toBe(true);
  });

  // ─────────── [Boundary] ───────────
  it('[Boundary] 키워드 앞뒤 공백은 trim된다', async () => {
    const port = makePort();
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    await useCase({ query: '   강남역   ' });
    expect(port.search).toHaveBeenCalledWith(expect.objectContaining({ query: '강남역' }));
  });

  it('[Boundary] page=1, size=15 기본값이 전달된다', async () => {
    const port = makePort();
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    await useCase({ query: '강남역' });
    expect(port.search).toHaveBeenCalledWith(expect.objectContaining({ page: 1, size: 15 }));
  });

  it('[Boundary] page 경계값 45는 허용된다', async () => {
    const port = makePort();
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    await useCase({ query: '강남역', page: 45 });
    expect(port.search).toHaveBeenCalledWith(expect.objectContaining({ page: 45 }));
  });

  it('[Boundary] 최대 길이(50자) 키워드도 처리한다', async () => {
    const port = makePort();
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    await useCase({ query: 'a'.repeat(50) });
    expect(port.search).toHaveBeenCalled();
  });

  // ─────────── [Error] ───────────
  it('[Error] 빈 키워드는 EmptyKeywordError', async () => {
    const port = makePort();
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    await expect(useCase({ query: '' })).rejects.toThrow(EmptyKeywordError);
    expect(port.search).not.toHaveBeenCalled();
  });

  it('[Error] whitespace-only 키워드는 EmptyKeywordError', async () => {
    const port = makePort();
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    await expect(useCase({ query: '   ' })).rejects.toThrow(EmptyKeywordError);
  });

  it('[Error] page < 1 또는 > 45는 InvalidPageError', async () => {
    const port = makePort();
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    await expect(useCase({ query: '강남역', page: 0 })).rejects.toThrow();
    await expect(useCase({ query: '강남역', page: 46 })).rejects.toThrow();
  });

  it('[Error] KakaoApiError는 그대로 전파된다', async () => {
    const port = makePort({
      search: vi.fn().mockRejectedValue(new KakaoApiError(502, 'down')),
    });
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    await expect(useCase({ query: '강남역' })).rejects.toThrow(KakaoApiError);
  });

  it('[Error] KakaoQuotaExceededError는 그대로 전파된다', async () => {
    const port = makePort({
      search: vi.fn().mockRejectedValue(new KakaoQuotaExceededError('quota')),
    });
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    await expect(useCase({ query: '강남역' })).rejects.toThrow(KakaoQuotaExceededError);
  });

  it('[Error] KakaoTimeoutError는 그대로 전파된다', async () => {
    const port = makePort({
      search: vi.fn().mockRejectedValue(new KakaoTimeoutError()),
    });
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    await expect(useCase({ query: '강남역' })).rejects.toThrow(KakaoTimeoutError);
  });
});
