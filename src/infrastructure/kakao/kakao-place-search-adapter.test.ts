import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { KakaoApiError, KakaoQuotaExceededError, KakaoTimeoutError } from '@/domain/place/errors';
import { KakaoPlaceSearchAdapter } from './kakao-place-search-adapter';
import type { KakaoKeywordSearchResponse } from './kakao-types';

const KAKAO_ENDPOINT = 'https://dapi.kakao.com/v2/local/search/keyword.json';

const sampleResponse: KakaoKeywordSearchResponse = {
  documents: [
    {
      id: '8',
      place_name: '강남역',
      category_name: '교통,수송 > 지하철역 > 수도권2호선',
      category_group_code: 'SW8',
      category_group_name: '지하철역',
      phone: '',
      address_name: '서울 강남구 역삼동 858',
      road_address_name: '서울 강남구 강남대로 396',
      x: '127.027619',
      y: '37.497952',
      place_url: 'http://place.map.kakao.com/8',
      distance: '',
    },
  ],
  meta: {
    total_count: 1,
    pageable_count: 1,
    is_end: true,
    same_name: { region: [], keyword: '강남역', selected_region: '' },
  },
};

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('KakaoPlaceSearchAdapter (integration with MSW)', () => {
  // ─────────── [Happy] ───────────
  it('[Happy] 정상 응답을 Place 도메인 객체로 변환한다', async () => {
    server.use(
      http.get(KAKAO_ENDPOINT, ({ request }) => {
        const auth = request.headers.get('Authorization');
        expect(auth).toBe('KakaoAK test-rest-key');
        return HttpResponse.json(sampleResponse);
      }),
    );

    const adapter = new KakaoPlaceSearchAdapter('test-rest-key');
    const result = await adapter.search({ query: '강남역', page: 1, size: 15 });

    expect(result.items).toHaveLength(1);
    const place = result.items[0];
    expect(place?.id).toBe('8');
    expect(place?.name).toBe('강남역');
    expect(place?.coordinates.latitude).toBeCloseTo(37.497952);
    expect(place?.coordinates.longitude).toBeCloseTo(127.027619);
    expect(result.meta.totalCount).toBe(1);
    expect(result.meta.isEnd).toBe(true);
  });

  it('[Happy] road_address_name이 없으면 address_name으로 fallback한다', async () => {
    server.use(
      http.get(KAKAO_ENDPOINT, () =>
        HttpResponse.json({
          ...sampleResponse,
          documents: [{ ...sampleResponse.documents[0], road_address_name: '' }],
        } as KakaoKeywordSearchResponse),
      ),
    );

    const adapter = new KakaoPlaceSearchAdapter('test-rest-key');
    const result = await adapter.search({ query: '강남역', page: 1, size: 15 });
    expect(result.items[0]?.address).toBe('서울 강남구 역삼동 858');
  });

  // ─────────── [Boundary] ───────────
  it('[Boundary] 빈 documents 응답은 빈 items로 변환된다', async () => {
    server.use(
      http.get(KAKAO_ENDPOINT, () =>
        HttpResponse.json({
          documents: [],
          meta: {
            total_count: 0,
            pageable_count: 0,
            is_end: true,
            same_name: { region: [], keyword: 'xxx', selected_region: '' },
          },
        } satisfies KakaoKeywordSearchResponse),
      ),
    );

    const adapter = new KakaoPlaceSearchAdapter('test-rest-key');
    const result = await adapter.search({ query: 'xxx', page: 1, size: 15 });
    expect(result.items).toEqual([]);
    expect(result.meta.totalCount).toBe(0);
  });

  it('[Boundary] page, size, sort, category 파라미터가 query string에 전달된다', async () => {
    let capturedUrl: URL | undefined;
    server.use(
      http.get(KAKAO_ENDPOINT, ({ request }) => {
        capturedUrl = new URL(request.url);
        return HttpResponse.json(sampleResponse);
      }),
    );

    const adapter = new KakaoPlaceSearchAdapter('test-rest-key');
    await adapter.search({
      query: '카페',
      page: 2,
      size: 10,
      sort: 'distance',
      category: 'CE7',
      center: { lat: 37.5, lng: 127.0 },
      radius: 1000,
    });

    expect(capturedUrl?.searchParams.get('query')).toBe('카페');
    expect(capturedUrl?.searchParams.get('page')).toBe('2');
    expect(capturedUrl?.searchParams.get('size')).toBe('10');
    expect(capturedUrl?.searchParams.get('sort')).toBe('distance');
    expect(capturedUrl?.searchParams.get('category_group_code')).toBe('CE7');
    expect(capturedUrl?.searchParams.get('x')).toBe('127');
    expect(capturedUrl?.searchParams.get('y')).toBe('37.5');
    expect(capturedUrl?.searchParams.get('radius')).toBe('1000');
  });

  // ─────────── [Error] ───────────
  it('[Error] 401 응답은 KakaoApiError', async () => {
    server.use(http.get(KAKAO_ENDPOINT, () => new HttpResponse('unauthorized', { status: 401 })));
    const adapter = new KakaoPlaceSearchAdapter('bad-key');
    await expect(adapter.search({ query: '강남역', page: 1, size: 15 })).rejects.toThrow(
      KakaoApiError,
    );
  });

  it('[Error] 429 응답은 KakaoQuotaExceededError', async () => {
    server.use(http.get(KAKAO_ENDPOINT, () => new HttpResponse('quota', { status: 429 })));
    const adapter = new KakaoPlaceSearchAdapter('test-key');
    await expect(adapter.search({ query: '강남역', page: 1, size: 15 })).rejects.toThrow(
      KakaoQuotaExceededError,
    );
  });

  it('[Error] 500 응답은 KakaoApiError', async () => {
    server.use(http.get(KAKAO_ENDPOINT, () => new HttpResponse('down', { status: 500 })));
    const adapter = new KakaoPlaceSearchAdapter('test-key');
    await expect(adapter.search({ query: '강남역', page: 1, size: 15 })).rejects.toThrow(
      KakaoApiError,
    );
  });

  it('[Error] 생성자에 빈 REST 키 전달 시 throw', () => {
    expect(() => new KakaoPlaceSearchAdapter('')).toThrow();
  });

  it('[Error] fetch가 TimeoutError throw 시 KakaoTimeoutError로 정규화', async () => {
    // MSW는 handler throw를 500 응답으로 변환하므로 globalThis.fetch를 직접 mock
    const timeoutErr = new DOMException('The operation was aborted', 'TimeoutError');
    const spy = vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(timeoutErr);
    const adapter = new KakaoPlaceSearchAdapter('test-key');
    try {
      await expect(adapter.search({ query: '카페', page: 1, size: 15 })).rejects.toThrow(
        KakaoTimeoutError,
      );
    } finally {
      spy.mockRestore();
    }
  });

  it('[Error] 네트워크 에러는 KakaoApiError(status=0)로 정규화', async () => {
    const networkErr = new TypeError('fetch failed');
    const spy = vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(networkErr);
    const adapter = new KakaoPlaceSearchAdapter('test-key');
    try {
      await expect(adapter.search({ query: '카페', page: 1, size: 15 })).rejects.toThrow(
        KakaoApiError,
      );
    } finally {
      spy.mockRestore();
    }
  });
});
