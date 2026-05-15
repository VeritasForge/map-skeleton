import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Coordinates } from '@/domain/place/coordinates';
import {
  EmptyKeywordError,
  InvalidPageError,
  KakaoApiError,
  KakaoQuotaExceededError,
  KakaoTimeoutError,
} from '@/domain/place/errors';
import { Place } from '@/domain/place/place';

// container 모듈을 mock — Route Handler가 use case에만 의존함을 검증
const mockSearch = vi.fn();
vi.mock('@/infrastructure/container', () => ({
  searchPlacesByKeyword: (...args: unknown[]) => mockSearch(...args),
}));

const { GET } = await import('./route');

beforeEach(() => {
  mockSearch.mockReset();
});

const samplePlace = Place.create({
  id: '1',
  name: '강남역',
  address: '서울특별시 강남구 강남대로 396',
  coordinates: Coordinates.of(37.4979, 127.0276),
});

function makeRequest(path: string): NextRequest {
  return new NextRequest(new URL(`http://localhost:3000${path}`));
}

describe('GET /api/places/search', () => {
  // ─────────── [Happy] ───────────
  it('[Happy] ?q=강남역 으로 200 + items 반환', async () => {
    mockSearch.mockResolvedValueOnce({
      items: [samplePlace],
      meta: { totalCount: 1, pageableCount: 1, isEnd: true },
    });

    const res = await GET(makeRequest('/api/places/search?q=강남역'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items).toHaveLength(1);
    expect(body.items[0].name).toBe('강남역');
    expect(body.items[0].lat).toBe(37.4979);
    expect(body.items[0].lng).toBe(127.0276);
    expect(body.meta.totalCount).toBe(1);
  });

  it('[Happy] page, size 파라미터가 use case에 전달된다', async () => {
    mockSearch.mockResolvedValueOnce({
      items: [],
      meta: { totalCount: 0, pageableCount: 0, isEnd: true },
    });
    await GET(makeRequest('/api/places/search?q=카페&page=2&size=10'));
    expect(mockSearch).toHaveBeenCalledWith(
      expect.objectContaining({ query: '카페', page: 2, size: 10 }),
    );
  });

  // ─────────── [Boundary] ───────────
  it('[Boundary] q 누락 시 400', async () => {
    const res = await GET(makeRequest('/api/places/search'));
    expect(res.status).toBe(400);
    expect(mockSearch).not.toHaveBeenCalled();
  });

  it('[Boundary] q 빈 문자열은 400', async () => {
    const res = await GET(makeRequest('/api/places/search?q='));
    expect(res.status).toBe(400);
    expect(mockSearch).not.toHaveBeenCalled();
  });

  it('[Boundary] page 비정상 값은 기본값(1) 사용', async () => {
    mockSearch.mockResolvedValueOnce({
      items: [],
      meta: { totalCount: 0, pageableCount: 0, isEnd: true },
    });
    await GET(makeRequest('/api/places/search?q=카페&page=abc'));
    expect(mockSearch).toHaveBeenCalledWith(expect.objectContaining({ page: 1 }));
  });

  // ─────────── [Error] ───────────
  it('[Error] use case가 EmptyKeywordError throw 시 400', async () => {
    mockSearch.mockRejectedValueOnce(new EmptyKeywordError());
    const res = await GET(makeRequest('/api/places/search?q=카페'));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('EMPTY_KEYWORD');
  });

  it('[Error] use case가 InvalidPageError throw 시 400', async () => {
    mockSearch.mockRejectedValueOnce(new InvalidPageError(46));
    const res = await GET(makeRequest('/api/places/search?q=카페'));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('INVALID_PAGE');
  });

  it('[Error] use case가 KakaoTimeoutError throw 시 504', async () => {
    mockSearch.mockRejectedValueOnce(new KakaoTimeoutError());
    const res = await GET(makeRequest('/api/places/search?q=카페'));
    expect(res.status).toBe(504);
    const body = await res.json();
    expect(body.error).toBe('KAKAO_TIMEOUT');
  });

  it('[Error] use case가 KakaoApiError throw 시 502', async () => {
    mockSearch.mockRejectedValueOnce(new KakaoApiError(502, 'down'));
    const res = await GET(makeRequest('/api/places/search?q=카페'));
    expect(res.status).toBe(502);
  });

  it('[Error] use case가 KakaoQuotaExceededError throw 시 429', async () => {
    mockSearch.mockRejectedValueOnce(new KakaoQuotaExceededError('quota'));
    const res = await GET(makeRequest('/api/places/search?q=카페'));
    expect(res.status).toBe(429);
  });

  it('[Error] 알 수 없는 에러는 500', async () => {
    mockSearch.mockRejectedValueOnce(new Error('unknown'));
    const res = await GET(makeRequest('/api/places/search?q=카페'));
    expect(res.status).toBe(500);
  });
});
