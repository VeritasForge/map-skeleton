import { type NextRequest, NextResponse } from 'next/server';
import {
  EmptyKeywordError,
  InvalidPageError,
  KakaoApiError,
  KakaoQuotaExceededError,
  KakaoTimeoutError,
} from '@/domain/place/errors';
import type { PlaceDto } from '@/domain/place/place';
import { searchPlacesByKeyword } from '@/infrastructure/container';

type SearchResponseBody = {
  readonly items: readonly PlaceDto[];
  readonly meta: {
    readonly totalCount: number;
    readonly pageableCount: number;
    readonly isEnd: boolean;
  };
};

type ErrorBody = { readonly error: string };

const DEFAULT_PAGE = 1;
const DEFAULT_SIZE = 15;

function parsePositiveInt(raw: string | null, fallback: number): number {
  if (raw === null) return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export async function GET(req: NextRequest): Promise<NextResponse<SearchResponseBody | ErrorBody>> {
  const q = req.nextUrl.searchParams.get('q');
  if (!q || q.trim().length === 0) {
    return NextResponse.json<ErrorBody>(
      { error: 'query parameter "q" is required' },
      { status: 400 },
    );
  }

  const page = parsePositiveInt(req.nextUrl.searchParams.get('page'), DEFAULT_PAGE);
  const size = parsePositiveInt(req.nextUrl.searchParams.get('size'), DEFAULT_SIZE);
  const rawSort = req.nextUrl.searchParams.get('sort');
  const sort = rawSort === 'distance' || rawSort === 'accuracy' ? rawSort : undefined;

  try {
    const result = await searchPlacesByKeyword({
      query: q,
      page,
      size,
      ...(sort !== undefined ? { sort } : {}),
    });

    const body: SearchResponseBody = {
      items: result.items.map((p) => p.toDto()),
      meta: result.meta,
    };
    return NextResponse.json<SearchResponseBody>(body, {
      headers: { 'Cache-Control': 's-maxage=60, stale-while-revalidate=300' },
    });
  } catch (err) {
    if (err instanceof EmptyKeywordError) {
      return NextResponse.json<ErrorBody>({ error: 'EMPTY_KEYWORD' }, { status: 400 });
    }
    if (err instanceof InvalidPageError) {
      return NextResponse.json<ErrorBody>({ error: 'INVALID_PAGE' }, { status: 400 });
    }
    if (err instanceof KakaoTimeoutError) {
      return NextResponse.json<ErrorBody>({ error: 'KAKAO_TIMEOUT' }, { status: 504 });
    }
    if (err instanceof KakaoQuotaExceededError) {
      return NextResponse.json<ErrorBody>({ error: 'KAKAO_QUOTA_EXCEEDED' }, { status: 429 });
    }
    if (err instanceof KakaoApiError) {
      return NextResponse.json<ErrorBody>({ error: 'KAKAO_API_ERROR' }, { status: 502 });
    }
    console.error('[/api/places/search] unexpected', err);
    return NextResponse.json<ErrorBody>({ error: 'INTERNAL_SERVER_ERROR' }, { status: 500 });
  }
}
