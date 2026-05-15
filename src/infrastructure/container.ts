import 'server-only';

import { makeSearchPlacesByKeyword } from '@/application/use-cases/search-places-by-keyword';
import { KakaoPlaceSearchAdapter } from './kakao/kakao-place-search-adapter';

/**
 * Composition root (Lightweight Hexagonal wiring).
 *
 * - Adapter 인스턴스를 모듈 최상위에 한 번만 생성 (server-hoist-static-io)
 * - app/ 레이어는 본 모듈만 import. infrastructure 직접 import 금지.
 * - DI 컨테이너 없이 단순 factory wiring.
 */

const restKey = process.env.KAKAO_REST_API_KEY;
if (!restKey) {
  // 모듈 평가 시점에 환경 변수가 없으면 빠르게 실패
  throw new Error(
    'KAKAO_REST_API_KEY is not set. Please define it in .env.local (server-only, no NEXT_PUBLIC_ prefix).',
  );
}

const placeSearchAdapter = new KakaoPlaceSearchAdapter(restKey);

export const searchPlacesByKeyword = makeSearchPlacesByKeyword({
  placeSearch: placeSearchAdapter,
});
